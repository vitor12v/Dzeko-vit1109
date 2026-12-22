"""Funções comuns do sistema (só biblioteca padrão do Python, nada para instalar)."""
import datetime as _dt
import json
import os
import re
import shutil

RAIZ = os.path.dirname(os.path.abspath(__file__))
CEREBRO = os.path.join(RAIZ, "02-segundo-cerebro")
PAINEL = os.path.join(RAIZ, "03-painel-da-vida")
DADOS = os.path.join(PAINEL, "dados", "painel.json")
DADOS_MODELO = os.path.join(PAINEL, "dados", "painel.exemplo.json")
BACKUPS = os.path.join(PAINEL, "dados", "backups")
ENTRADA = os.path.join(RAIZ, "entrada")
SAIDA = os.path.join(RAIZ, "saida")
INTEGRACOES = os.path.join(RAIZ, "01-jarvis", "integracoes")

DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]

_HOJE = None

# Etapas da linha de produção (04-agente-de-conteudo/linha-de-producao.md): status → (quem, próxima ação)
ETAPAS = {
    "pauta": ("Claude", "pesquisa + roteiro (/producao)"),
    "ideia": ("Claude", "pesquisa + roteiro (/producao)"),
    "roteiro": ("Claude", "terminar roteiro, verificador e Revisão (/producao)"),
    "aguardando aprovação": ("SC e Muse", "aprovar ou pedir ajuste no painel"),
    "aprovado": ("Claude + Muse", "Claude: plano visual e montagem sem narração · Muse: gravar dublagem"),
    "em produção": ("Claude / Muse", "terminar montagem e dublagem; QA (/producao)"),
    "pronto": ("SC", "publicar no horário e marcar 'publicado'"),
    "segurado": ("—", "parado até nova ordem"),
    "publicado": ("—", "feito"),
}
ORDEM_ETAPAS = list(ETAPAS)


def definir_hoje(texto):
    """Permite simular outra data (ex.: testes) com --data AAAA-MM-DD."""
    global _HOJE
    _HOJE = _dt.date.fromisoformat(texto) if texto else None


def hoje():
    return _HOJE or _dt.date.today()


def data_extenso(d):
    return f"{DIAS[d.weekday()]}, {d.day} de {MESES[d.month - 1]} de {d.year}"


def data_curta(d):
    return f"{DIAS[d.weekday()][:3]}, {d:%d/%m/%Y}"


def para_data(texto):
    try:
        return _dt.date.fromisoformat(str(texto)[:10])
    except (TypeError, ValueError):
        return None


def num_br(n):
    if n is None:
        return "—"
    if isinstance(n, float) and not n.is_integer():
        return f"{n:,.1f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{int(n):,}".replace(",", ".")


def rel(caminho):
    return os.path.relpath(caminho, RAIZ).replace(os.sep, "/")


# ---------- dados do painel ----------

def carregar_dados():
    if not os.path.exists(DADOS):
        shutil.copyfile(DADOS_MODELO, DADOS)
    with open(DADOS, encoding="utf-8") as f:
        return json.load(f)


def salvar_dados(dados):
    if not isinstance(dados, dict) or "metas" not in dados:
        raise ValueError("dados inválidos: falta a chave 'metas'")
    os.makedirs(BACKUPS, exist_ok=True)
    if os.path.exists(DADOS):
        carimbo = _dt.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        shutil.copyfile(DADOS, os.path.join(BACKUPS, f"painel-{carimbo}.json"))
        antigos = sorted(os.listdir(BACKUPS))
        for velho in antigos[:-30]:  # guarda os 30 últimos
            os.remove(os.path.join(BACKUPS, velho))
    tmp = DADOS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
    os.replace(tmp, DADOS)


# ---------- front matter (--- chave: valor ---) ----------

_FM = re.compile(r"\A---\r?\n(.*?)\r?\n---\r?\n?", re.S)


def ler_front_matter(texto):
    m = _FM.match(texto)
    if not m:
        return {}, texto
    meta = {}
    for linha in m.group(1).splitlines():
        if ":" in linha and not linha.lstrip().startswith("#"):
            k, v = linha.split(":", 1)
            v = v.split(" #")[0].strip().strip('"')
            meta[k.strip()] = v
    return meta, texto[m.end():]


def mudar_status(caminho, novo_status, nota=""):
    with open(caminho, encoding="utf-8") as f:
        texto = f.read()
    m = _FM.match(texto)
    if not m:
        raise ValueError("arquivo sem cabeçalho de status")
    bloco = m.group(1)
    if re.search(r"^status:.*$", bloco, re.M):
        bloco = re.sub(r"^status:.*$", f"status: {novo_status}", bloco, count=1, flags=re.M)
    else:
        bloco += f"\nstatus: {novo_status}"
    carimbo = _dt.datetime.now().strftime("%Y-%m-%d %H:%M")
    bloco = re.sub(r"^status_em:.*\n?", "", bloco, flags=re.M).rstrip("\n")
    bloco += f"\nstatus_em: {carimbo}"
    if nota:
        bloco = re.sub(r"^nota_aprovacao:.*\n?", "", bloco, flags=re.M).rstrip("\n")
        bloco += "\nnota_aprovacao: " + nota.replace("\n", " ")[:300]
    novo = "---\n" + bloco + "\n---\n" + texto[m.end():]
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(novo)


def titulo_md(corpo, padrao):
    for linha in corpo.splitlines():
        if linha.startswith("# "):
            return linha[2:].strip()
    return padrao


def listar_saida(status=None):
    """Lista entregas em saida/ com cabeçalho. status=None → todas."""
    itens = []
    for pasta, _dirs, arquivos in os.walk(SAIDA):
        for nome in arquivos:
            if not nome.endswith(".md") or nome == "README.md":
                continue
            caminho = os.path.join(pasta, nome)
            with open(caminho, encoding="utf-8") as f:
                meta, corpo = ler_front_matter(f.read())
            if not meta:
                continue
            if status and meta.get("status") != status:
                continue
            itens.append({
                "arquivo": rel(caminho),
                "titulo": titulo_md(corpo, nome),
                "tipo": meta.get("tipo", ""),
                "status": meta.get("status", ""),
                "data": meta.get("data", ""),
                "quem_aprova": meta.get("quem_aprova", "SC"),
            })
    itens.sort(key=lambda i: (i["data"], i["arquivo"]))
    return itens


def listar_entrada_nova():
    if not os.path.isdir(ENTRADA):
        return []
    return sorted(n for n in os.listdir(ENTRADA)
                  if os.path.isfile(os.path.join(ENTRADA, n))
                  and n not in ("README.md", ".gitkeep"))


def integracoes():
    """Lê o status de cada integração em 01-jarvis/integracoes/*.md."""
    lista = []
    for nome in sorted(os.listdir(INTEGRACOES)):
        if not nome.endswith(".md") or nome == "README.md":
            continue
        with open(os.path.join(INTEGRACOES, nome), encoding="utf-8") as f:
            meta, corpo = ler_front_matter(f.read())
        lista.append({"nome": meta.get("nome", nome[:-3]),
                      "status": meta.get("status", "nao-conectado"),
                      "arquivo": rel(os.path.join(INTEGRACOES, nome))})
    return lista
