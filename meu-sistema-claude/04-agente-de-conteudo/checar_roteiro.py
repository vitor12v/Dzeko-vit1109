"""Verificador automático de roteiro/ideias contra as regras de produção.
Confere só o que dá para conferir por texto; o resto é com a Revisão/QA.
Saída: 0 = passou · 1 = tem ERRO · 2 = sem erro, mas com BLOQUEIO (fato a conferir)."""
import os
import re
import unicodedata

import comum

PROIBIDO_VISUAL = {
    "preto": "P4 foto preta", "preta": "P4 foto preta", "fundo vazio": "P4 card em fundo vazio",
    "fundo liso": "P4 card em fundo vazio", "fundo solido": "P4 card em fundo vazio",
    "transicao": "P6 transição", "fade": "P6 transição", "dissolve": "P6 transição", "xfade": "P6 transição",
    "musica": "P5 música", "trilha": "P5 música", "selo": "P8 selo do canal", "logo do canal": "P8 selo do canal",
    "barra verde": "P9 barra verde", "legenda queimada": "P7 legenda queimada",
}
GIROS = {"GANCHO", "LOOP", "CONTRADICAO", "LISTA", "VIRADA", "CTA", "PROXIMO"}
CANAIS_SC = {"scteexplica", "tiktok-scteexplica"}


def sem_acento(t):
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn").lower()


def num(t):
    return float(t.replace(",", "."))


def palavras(t):
    t = re.sub(r"\[[^\]]*\]", " ", t)  # tira [1], [F01]
    return len(re.findall(r"[\wÀ-ÿ]+", t))


def secao(corpo, titulo):
    m = re.search(rf"^## {titulo}\s*$(.*?)(?=^## |\Z)", corpo, re.M | re.S)
    return m.group(1) if m else None


class Relatorio:
    def __init__(self, nome):
        self.nome, self.erros, self.avisos, self.bloqueios, self.ok = nome, [], [], [], []

    def texto(self):
        linhas = [f"== {self.nome} =="]
        linhas += [f"  ERRO     {e}" for e in self.erros]
        linhas += [f"  BLOQUEIO {b}" for b in self.bloqueios]
        linhas += [f"  AVISO    {a}" for a in self.avisos]
        linhas += [f"  ok       {o}" for o in self.ok]
        return "\n".join(linhas)


# ------------------------------------------------------------------ roteiro.md

def checar_roteiro(caminho, pps):
    r = Relatorio(comum.rel(caminho))
    with open(caminho, encoding="utf-8") as f:
        meta, corpo = comum.ler_front_matter(f.read())
    canal, escala = meta.get("canal", ""), meta.get("escala", "")

    if canal == "oladodomapa-short" and comum.hoje() <= comum.para_data("2026-12-31"):
        r.erros.append("Short do O Lado do Mapa é só do Raul até 31/12/2026 — Claude só sugere tema, não produz.")
    if canal in CANAIS_SC and escala != "sc":
        r.erros.append(f"Escala errada: canal {canal} é Santa Catarina (escala: sc), veio '{escala}'.")
    if canal.startswith("oladodomapa") and escala not in ("brasil", "mundo"):
        r.erros.append(f"Escala errada: O Lado do Mapa é Brasil/mundo (SC só como exemplo), veio '{escala}'.")
    if not canal:
        r.erros.append("Cabeçalho sem 'canal:'.")

    cab = re.compile(r"^### C(\d+)\s*·\s*([\d.,]+)\s*[–-]\s*([\d.,]+)\s*s\s*(?:·\s*(.*))?$", re.M)
    achados = list(cab.finditer(corpo))
    if not achados:
        r.erros.append("Nenhuma cena no formato '### C01 · 0,0–4,0 s · MARCAS'.")
        return r, meta, []
    cenas = []
    for i, m in enumerate(achados):
        if i + 1 < len(achados):
            fim_bloco = achados[i + 1].start()
        else:
            prox = corpo.find("\n## ", m.end())
            fim_bloco = prox if prox != -1 else len(corpo)
        bloco = corpo[m.end():fim_bloco]
        campo = lambda n: (re.search(rf"^- {n}:\s*(.*)$", bloco, re.M) or [None, ""])[1].strip()
        cenas.append({
            "id": f"C{m.group(1)}", "ini": num(m.group(2)), "fim": num(m.group(3)),
            "marcas": sem_acento(m.group(4) or "").upper(), "tela": campo("Tela"),
            "narr": campo("Narração"), "visual": campo("Visual"),
        })

    # duração e ritmo visual
    total = cenas[-1]["fim"]
    if canal in CANAIS_SC:
        (r.ok if total >= 60 else r.erros).append(f"P1 duração {total:.1f} s (mínimo 60 s).")
    if cenas[0]["ini"] != 0:
        r.erros.append("A primeira cena precisa começar em 0 s.")
    usos = {}
    for a, c in enumerate(cenas):
        d = c["fim"] - c["ini"]
        if not 2.95 <= d <= 6.05:
            r.erros.append(f"P3 {c['id']} dura {d:.1f} s (troca visual a cada 3–6 s).")
        if a and abs(c["ini"] - cenas[a - 1]["fim"]) > 0.05:
            r.erros.append(f"{c['id']} não emenda na cena anterior ({cenas[a - 1]['fim']} → {c['ini']}).")
        v = c["visual"]
        ids = re.findall(r"\[([FVM]\d+)\]", v)
        if not v or not ids:
            r.erros.append(f"P4 {c['id']} sem visual real identificado ([F01] foto, [V01] vídeo, [M01] mapa).")
        if v and "fonte:" not in v.lower():
            r.erros.append(f"P4 {c['id']} visual sem 'fonte:'.")
        for i_ in ids:
            usos.setdefault(i_, []).append(c["id"])
            if i_.startswith("M") and not ("satelite" in sem_acento(v) and "credito" in sem_acento(v)):
                r.erros.append(f"P11 {c['id']} mapa {i_} precisa dizer 'satélite' e 'crédito'.")
        for palavra, regra in PROIBIDO_VISUAL.items():
            if re.search(rf"\b{palavra}\b", sem_acento(v + " " + c["tela"])):
                r.erros.append(f"{regra}: '{palavra}' em {c['id']}.")
        if not c["narr"]:
            r.avisos.append(f"{c['id']} sem narração (tudo bem se for pausa intencional).")
        elif palavras(c["narr"]) / pps * 1.10 > d + 0.05:
            r.avisos.append(f"D3 {c['id']}: fala de ~{palavras(c['narr']) / pps:.1f} s numa cena de {d:.1f} s — sem os 10% de folga.")
    for i_, onde in usos.items():
        if len(onde) > 2:
            r.erros.append(f"P10 visual {i_} usado {len(onde)} vezes ({', '.join(onde)}); máximo 2.")
    if not any(e.startswith(("P3", "P4", "P10", "P11")) for e in r.erros):
        r.ok.append(f"P3/P4/P10/P11 {len(cenas)} cenas de 3–6 s, todas com visual real e fonte, sem repetição acima de 2.")

    # estrutura de retenção
    def tem(marca, ate=None):
        return [c for c in cenas if marca in c["marcas"] and (ate is None or c["ini"] < ate)]
    (r.ok if tem("LOOP", 3) else r.erros).append("R1 loop aberto nos primeiros 3 s.")
    (r.ok if tem("CONTRADICAO", 10) else r.erros).append("R2 contradição primeiro (até 10 s).")
    (r.ok if tem("LISTA") else r.erros).append("R3 lista numerada (marca LISTA n/N).")
    (r.ok if any(re.search(r"\b\d+\s*/\s*\d+\b", c["tela"]) for c in cenas) else r.erros).append(
        "R4 progresso visível na tela (ex.: 1/3).")
    giros = [0.0] + [c["ini"] for c in cenas if GIROS & set(re.findall(r"[A-Z]+", c["marcas"]))] + [total]
    giros = sorted(set(giros))
    maior = max(b - a for a, b in zip(giros, giros[1:]))
    (r.ok if maior <= 10.05 else r.erros).append(f"R5 virada a cada 7–10 s (maior intervalo sem virada: {maior:.1f} s).")
    cta = tem("CTA")
    binario = [c for c in cta if re.search(r"\bou\b", c["narr"] + " " + c["tela"]) and "?" in (c["narr"] + c["tela"])]
    (r.ok if binario else r.erros).append("R6 CTA binário de identidade (cena CTA com pergunta 'X ou Y?').")
    (r.ok if "PROXIMO" in cenas[-1]["marcas"] else r.erros).append("R7 final abre o próximo vídeo (última cena com marca PRÓXIMO).")

    # fontes
    fontes_txt = secao(corpo, "Fontes")
    fontes = dict(re.findall(r"^(\d+)\.\s*(.+)$", fontes_txt or "", re.M))
    if not fontes:
        r.erros.append("A2 seção '## Fontes' vazia ou ausente.")
    refs = set(re.findall(r"\[(\d+)\]", " ".join(c["narr"] + " " + c["tela"] for c in cenas)))
    for n in sorted(refs, key=int):
        if n not in fontes:
            r.erros.append(f"A2 referência [{n}] sem fonte na seção Fontes.")
        elif "http" not in fontes[n]:
            r.erros.append(f"A2 fonte {n} sem link.")
        elif re.search(r"aberta nesta sess[aã]o:\s*n[aã]o", fontes[n], re.I):
            r.bloqueios.append(f"Fonte {n} citada mas não aberta nesta sessão — conferir antes de gravar.")
    fatos_sem_ref = [c["id"] for c in cenas if re.search(r"\d", c["narr"]) and not re.search(r"\[\d+\]", c["narr"])]
    if fatos_sem_ref:
        r.avisos.append(f"A2 narração com número sem [n] de fonte em: {', '.join(fatos_sem_ref)}.")
    if refs and not r.erros:
        r.ok.append(f"A2 {len(refs)} referências de fonte, todas com link.")
    n_conf = corpo.count("[CONFERIR]")
    if n_conf:
        r.bloqueios.append(f"{n_conf} trecho(s) marcados [CONFERIR] — não grava antes de conferir.")

    # legenda
    leg = secao(corpo, "Legenda")
    primeira = next((l.strip() for l in (leg or "").splitlines() if l.strip()), "")
    letras = [ch for ch in primeira if ch.isalpha()]
    if not letras:
        r.erros.append("R8 seção '## Legenda' ausente ou vazia.")
    elif sum(ch.isupper() for ch in letras) / len(letras) < 0.8:
        r.erros.append("R8 a primeira linha da legenda (gancho) precisa estar em CAIXA ALTA.")
    else:
        r.ok.append("R8 legenda com gancho em caixa alta.")
    return r, meta, cenas


# ------------------------------------------------------------ roteiro-dublagem

def checar_dublagem(caminho, cenas, pps):
    r = Relatorio(comum.rel(caminho))
    texto = open(caminho, encoding="utf-8").read()
    blocos = re.split(r"^(?=\[T\d+\])", texto, flags=re.M)
    por_id = {c["id"]: c for c in cenas}
    trechos = 0
    cobertas = []
    for b in blocos:
        m = re.match(r"\[(T\d+)\]\s*(C\d+)(?:\s*[–-]\s*(C\d+))?\s*·\s*janela\s*([\d.,]+)\s*s", b)
        if not m:
            continue
        trechos += 1
        tid, c1, c2, janela = m.group(1), m.group(2), m.group(3) or m.group(2), num(m.group(4))
        fala = " ".join(re.findall(r"^Fala:\s*(.+)$", b, re.M))
        if not fala:
            r.erros.append(f"{tid} sem linha 'Fala:'.")
            continue
        if re.search(r"\d", fala):
            r.erros.append(f"D2 {tid} tem algarismo na fala — escrever número por extenso.")
        if c1 in por_id and c2 in por_id:
            ids = list(por_id)
            faixa = ids[ids.index(c1): ids.index(c2) + 1]
            cobertas += faixa
            soma = sum(por_id[i]["fim"] - por_id[i]["ini"] for i in faixa)
            if abs(soma - janela) > 0.06:
                r.erros.append(f"{tid} janela {janela:.1f} s, mas as cenas {c1}–{c2} somam {soma:.1f} s.")
        else:
            r.erros.append(f"{tid} aponta para cena inexistente ({c1}–{c2}).")
        est = palavras(fala) / pps
        folga = 1 - est / janela
        if folga < 0:
            r.erros.append(f"D3 {tid} não cabe: fala ~{est:.1f} s numa janela de {janela:.1f} s.")
        elif folga < 0.07:
            r.avisos.append(f"D3 {tid} folga de {folga:.0%} (alvo ~10%).")
        elif folga > 0.40:
            r.avisos.append(f"D3 {tid} folga de {folga:.0%} — muito silêncio? (alvo ~10%).")
    if not trechos:
        r.erros.append("Nenhum trecho no formato '[T01] C01–C02 · janela 7,0 s'.")
    else:
        r.ok.append(f"D2/D3 {trechos} trechos conferidos (números por extenso, folga).")
    faltando = [c["id"] for c in cenas if c["narr"] and c["id"] not in cobertas]
    if faltando:
        r.erros.append(f"Cenas com narração sem trecho de dublagem: {', '.join(faltando)}.")
    if not re.search(r"fon[eé]tica", texto, re.I):
        r.avisos.append("D2 nenhuma linha 'Fonética:' — confirme se não há nome difícil.")
    return r


# ---------------------------------------------------------------------- ideias

def checar_ideias(caminho):
    r = Relatorio(comum.rel(caminho))
    with open(caminho, encoding="utf-8") as f:
        _meta, corpo = comum.ler_front_matter(f.read())
    ideias = re.split(r"^## Ideia ", corpo, flags=re.M)[1:]
    (r.ok if len(ideias) == 3 else r.erros).append(f"{len(ideias)} ideias (pedido: 3 priorizadas).")
    for i, bloco in enumerate(ideias, 1):
        b = sem_acento(bloco)
        for campo, rotulo in [("gancho", "gancho dos 3 primeiros segundos"), ("por que pode performar", "por que pode performar"),
                              ("fatos", "fatos com fonte"), ("risco", "risco de estar errado"), ("canal", "canal")]:
            if f"**{campo}" not in b:
                r.erros.append(f"Ideia {i} sem '{rotulo}'.")
        if "http" not in bloco and "[CONFERIR]" not in bloco:
            r.erros.append(f"Ideia {i} sem link de fonte.")
        if "[CONFERIR]" in bloco or re.search(r"aberta nesta sess[aã]o:\s*n[aã]o", bloco, re.I):
            r.bloqueios.append(f"Ideia {i} tem fato a conferir.")
        if "oladodomapa-short" in b and "sugest" not in b:
            r.erros.append(f"Ideia {i} é Short do O Lado do Mapa: marcar como só sugestão (Raul produz até 31/12/2026).")
    if "o que faltou" not in sem_acento(corpo):
        r.avisos.append("Falta a seção 'O que faltou na pesquisa' (dizer honestamente o que não deu para ver).")
    return r


# ------------------------------------------------------------------------ main

def main(alvo):
    dados = comum.carregar_dados()
    pps = float(dados.get("config", {}).get("palavras_por_segundo") or 2.6)
    alvo = os.path.abspath(alvo)
    relatorios = []
    if os.path.isdir(alvo):
        rot = os.path.join(alvo, "roteiro.md")
        if not os.path.exists(rot):
            print(f"Não achei roteiro.md em {alvo}")
            return 1
        r, meta, cenas = checar_roteiro(rot, pps)
        relatorios.append(r)
        dub = os.path.join(alvo, "roteiro-dublagem.txt")
        if os.path.exists(dub):
            relatorios.append(checar_dublagem(dub, cenas, pps))
        elif meta.get("canal") in CANAIS_SC:
            r.erros.append("D2 falta roteiro-dublagem.txt para o Raul.")
        if not os.path.exists(os.path.join(alvo, "legenda.txt")):
            r.avisos.append("Falta legenda.txt (texto puro para colar).")
    else:
        with open(alvo, encoding="utf-8") as f:
            meta, _ = comum.ler_front_matter(f.read())
        if meta.get("tipo") == "ideias":
            relatorios.append(checar_ideias(alvo))
        else:
            relatorios.append(checar_roteiro(alvo, pps)[0])
    print("\n".join(r.texto() for r in relatorios))
    erros = sum(len(r.erros) for r in relatorios)
    bloq = sum(len(r.bloqueios) for r in relatorios)
    avis = sum(len(r.avisos) for r in relatorios)
    print(f"\nResultado: {erros} erro(s), {bloq} bloqueio(s), {avis} aviso(s).", end=" ")
    if erros:
        print("REPROVADO — corrigir os erros.")
        return 1
    if bloq:
        print("SEM ERRO DE FORMATO, mas BLOQUEADO até conferir os fatos marcados.")
        return 2
    print("PASSOU no verificador automático (a Revisão/QA ainda confere o resto).")
    return 0
