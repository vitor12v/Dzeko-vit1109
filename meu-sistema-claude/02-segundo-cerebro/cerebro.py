"""Confere o segundo cérebro: índice, campos vazios e divergências com o painel.
Não corrige nada sozinho: só avisa (quem decide é o SC)."""
import os
import re

import comum


def _ler(nome):
    with open(os.path.join(comum.CEREBRO, nome), encoding="utf-8") as f:
        return f.read()


def checar():
    """Devolve (avisos, contradicoes, vazios) — listas de textos."""
    avisos, contradicoes, vazios = [], [], []
    arquivos = sorted(n for n in os.listdir(comum.CEREBRO) if n.endswith(".md"))
    indice = _ler("indice.md")

    # 1. índice aponta para todos os arquivos e não tem link morto
    linkados = set(re.findall(r"\]\(([^)]+\.md)\)", indice))
    for nome in arquivos:
        if nome != "indice.md" and nome not in linkados:
            avisos.append(f"`{nome}` não está no índice.")
    for nome in linkados:
        if nome not in arquivos:
            avisos.append(f"índice aponta para `{nome}`, que não existe.")

    # 2. campos [PREENCHER]
    for nome in arquivos:
        if nome == "indice.md":
            continue
        secao = ""
        for i, linha in enumerate(_ler(nome).splitlines(), 1):
            if linha.startswith("#"):
                secao = linha.lstrip("# ").strip()
            if "[PREENCHER]" in linha:
                trecho = re.sub(r"\s+", " ", linha.replace("[PREENCHER]", "…")).strip(" |-")
                if len(trecho.replace("…", "").strip(" |")) < 3:
                    trecho = f"tabela '{secao}'"
                vazios.append(f"`{nome}` linha {i} ({secao}): {trecho[:80]}")

    # 3. grade fixa: cérebro x painel
    dados = comum.carregar_dados()
    m = re.search(r"grade_fixa_scteexplica:\s*([0-9:, ]+)", _ler("grades-e-pendencias.md"))
    grade_md = [h.strip() for h in m.group(1).split(",")] if m else []
    grade_json = dados.get("config", {}).get("grade_fixa", {}).get("scteexplica", [])
    if grade_md != grade_json:
        contradicoes.append(
            f"Grade do @scteexplica diverge: cérebro diz {grade_md}, painel diz {grade_json}. Qual vale?")

    # 4. metas: perfil.md x painel.json
    perfil = _ler("perfil.md")
    ms = dados["metas"]["scteexplica"]
    mo = dados["metas"]["oladodomapa"]
    conferir = [
        (comum.num_br(ms["meta_seguidores"]), "meta de seguidores"),
        (comum.para_data(ms["prazo"]).strftime("%d/%m/%Y") if ms.get("prazo") else "[PREENCHER]", "prazo dos seguidores"),
        (comum.num_br(mo["meta_inscritos"]) + " inscritos", "meta de inscritos"),
        (comum.num_br(mo["meta_horas"]) + " horas", "meta de horas"),
        (comum.para_data(mo["prazo"]).strftime("%d/%m/%Y"), "prazo da monetização"),
    ]
    for texto, rotulo in conferir:
        if texto not in perfil:
            contradicoes.append(f"{rotulo.capitalize()}: o painel usa '{texto}', mas `perfil.md` não diz isso. Qual vale?")
    if not mo.get("requisito_conferido"):
        avisos.append("Requisito de monetização (1.000 inscritos / 4.000 h) ainda não conferido na página oficial do YouTube.")

    # 5. decisões em ordem de data
    datas = re.findall(r"^\| (\d{4}-\d{2}-\d{2}) \|", _ler("decisoes.md"), re.M)
    if datas != sorted(datas):
        avisos.append("`decisoes.md` tem datas fora de ordem.")

    # 6. correções sem link
    for linha in _ler("fatos-e-correcoes.md").splitlines():
        if re.match(r"^\| \d{4}-\d{2}-\d{2} \|", linha) and "http" not in linha:
            avisos.append(f"Correção sem link de fonte: {linha[:80]}")

    return avisos, contradicoes, vazios


def relatorio():
    avisos, contradicoes, vazios = checar()
    linhas = ["# Checagem do segundo cérebro", ""]
    linhas.append("## Contradições (o SC decide)")
    linhas += [f"- {c}" for c in contradicoes] or ["- nenhuma"]
    linhas += ["", "## Avisos"]
    linhas += [f"- {a}" for a in avisos] or ["- nenhum"]
    linhas += ["", f"## Campos a preencher ({len(vazios)})"]
    linhas += [f"- {v}" for v in vazios] or ["- nenhum"]
    return "\n".join(linhas), bool(contradicoes)
