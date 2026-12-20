"""Servidor local do painel (biblioteca padrão do Python; nada para instalar, nada online).

- Normal: só no seu computador → http://localhost:8765
- --celular: abre na rede Wi-Fi de casa, protegido por uma chave aleatória que vale só
  enquanto o painel estiver aberto (não é gravada em arquivo).
Funciona só enquanto este comando estiver rodando e o computador ligado.
"""
import html
import json
import os
import secrets
import socket
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import comum

WEB = os.path.join(comum.PAINEL, "web")
TIPOS = {".html": "text/html", ".js": "text/javascript", ".css": "text/css",
         ".md": "text/plain", ".txt": "text/plain", ".json": "application/json"}
PASTAS = [("Segundo cérebro", "02-segundo-cerebro"), ("Saída (para aprovar)", "saida"),
          ("Entrada (ideias soltas)", "entrada"), ("Jarvis e integrações", "01-jarvis"),
          ("Agente de conteúdo", "04-agente-de-conteudo"), ("Time de agentes", "05-time-de-agentes")]
STATUS_OK = {"aprovado", "ajuste-pedido"}


def ip_da_rede():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # não envia nada; só descobre o IP local
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def caminho_seguro(rel):
    alvo = os.path.realpath(os.path.join(comum.RAIZ, rel or ""))
    if not (alvo == comum.RAIZ or alvo.startswith(comum.RAIZ + os.sep)):
        return None
    if f"{os.sep}." in alvo[len(comum.RAIZ):]:  # nada de .git, .claude etc.
        return None
    return alvo


def estado():
    import cerebro
    dados = comum.carregar_dados()
    try:
        _avisos, contradicoes, vazios = cerebro.checar()
    except Exception as e:  # cérebro com problema não derruba o painel
        contradicoes, vazios = [f"erro ao checar o cérebro: {e}"], []
    with open(os.path.join(comum.CEREBRO, "pessoas-e-collabs.md"), encoding="utf-8") as f:
        collabs = f.read()
    return {
        "dados": dados,
        "hoje": comum.hoje().isoformat(),
        "hoje_extenso": comum.data_extenso(comum.hoje()),
        "aprovacoes": comum.listar_saida("aguardando-aprovacao"),
        "integracoes": comum.integracoes(),
        "entrada_nova": len(comum.listar_entrada_nova()),
        "cerebro": {"contradicoes": contradicoes, "vazios": len(vazios)},
        "collabs_md": collabs,
        "pastas": [{"nome": n, "caminho": c} for n, c in PASTAS],
    }


class Painel(BaseHTTPRequestHandler):
    chave = None
    hosts = set()

    def log_message(self, fmt, *args):  # terminal limpo
        pass

    # ---------- segurança ----------
    def _permitido(self):
        if self.headers.get("Host", "") not in self.hosts:
            return False
        if self.chave is None:
            return True
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        cookie = self.headers.get("Cookie", "")
        return q.get("chave", [""])[0] == self.chave or f"chave={self.chave}" in cookie

    def _enviar(self, codigo, corpo, tipo="application/json"):
        dados = corpo if isinstance(corpo, bytes) else (
            json.dumps(corpo, ensure_ascii=False).encode() if tipo == "application/json" else corpo.encode())
        self.send_response(codigo)
        self.send_header("Content-Type", f"{tipo}; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.chave:
            self.send_header("Set-Cookie", f"chave={self.chave}; HttpOnly; SameSite=Strict; Path=/")
        self.end_headers()
        self.wfile.write(dados)

    # ---------- GET ----------
    def do_GET(self):
        if not self._permitido():
            return self._enviar(403, "Acesso negado. Use o endereço com ?chave= que apareceu no terminal.", "text/plain")
        url = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(url.query)
        if url.path in ("/", "/index.html"):
            return self._arquivo(os.path.join(WEB, "index.html"))
        if url.path.startswith("/web/"):
            return self._arquivo(os.path.join(WEB, os.path.basename(url.path)))
        if url.path == "/api/estado":
            return self._enviar(200, estado())
        if url.path == "/ver":
            return self._ver(q.get("c", [""])[0])
        return self._enviar(404, "não encontrado", "text/plain")

    def _arquivo(self, caminho):
        ext = os.path.splitext(caminho)[1]
        if not os.path.isfile(caminho) or ext not in TIPOS:
            return self._enviar(404, "não encontrado", "text/plain")
        with open(caminho, "rb") as f:
            self._enviar(200, f.read(), TIPOS[ext])

    def _ver(self, rel):
        """Mostra uma pasta (lista) ou um arquivo de texto do sistema, só leitura."""
        alvo = caminho_seguro(rel)
        if not alvo or not os.path.exists(alvo):
            return self._enviar(404, "não encontrado", "text/plain")
        voltar = urllib.parse.quote(os.path.dirname(rel.rstrip("/")))
        topo = ("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>"
                "<link rel=stylesheet href='/web/estilo.css'><main class='ver'>"
                f"<a class='voltar' href='/'>← Painel</a> · <a href='/ver?c={voltar}'>pasta acima</a>"
                f"<h1>{html.escape(rel or 'meu-sistema-claude')}</h1>")
        if os.path.isdir(alvo):
            itens = []
            for nome in sorted(os.listdir(alvo)):
                if nome.startswith(".") or nome in ("__pycache__", "backups"):
                    continue
                sub = f"{rel.rstrip('/')}/{nome}".lstrip("/")
                barra = "/" if os.path.isdir(os.path.join(alvo, nome)) else ""
                itens.append(f"<li><a href='/ver?c={urllib.parse.quote(sub)}'>{html.escape(nome)}{barra}</a></li>")
            return self._enviar(200, topo + "<ul class='lista-arq'>" + "".join(itens) + "</ul></main>", "text/html")
        if os.path.splitext(alvo)[1] not in (".md", ".txt", ".json"):
            return self._enviar(200, topo + "<p>Tipo de arquivo não exibido aqui. Abra pela pasta do computador.</p></main>", "text/html")
        with open(alvo, encoding="utf-8", errors="replace") as f:
            texto = f.read()
        return self._enviar(200, topo + f"<pre>{html.escape(texto)}</pre></main>", "text/html")

    # ---------- POST ----------
    def do_POST(self):
        # cabeçalho próprio: impede que outro site no navegador mande dados para cá
        if not self._permitido() or self.headers.get("X-Painel") != "1":
            return self._enviar(403, {"erro": "acesso negado"})
        tamanho = int(self.headers.get("Content-Length", 0))
        if tamanho > 2_000_000:
            return self._enviar(413, {"erro": "grande demais"})
        try:
            corpo = json.loads(self.rfile.read(tamanho) or b"{}")
        except json.JSONDecodeError:
            return self._enviar(400, {"erro": "JSON inválido"})
        rota = urllib.parse.urlparse(self.path).path
        try:
            if rota == "/api/dados":
                comum.salvar_dados(corpo)
                return self._enviar(200, {"ok": True})
            if rota == "/api/aprovacao":
                alvo = caminho_seguro(corpo.get("arquivo", ""))
                saida = os.path.realpath(comum.SAIDA) + os.sep
                if not alvo or not alvo.startswith(saida) or not alvo.endswith(".md"):
                    return self._enviar(400, {"erro": "só arquivos .md de saida/"})
                if corpo.get("status") not in STATUS_OK:
                    return self._enviar(400, {"erro": "status deve ser aprovado ou ajuste-pedido"})
                comum.mudar_status(alvo, corpo["status"], corpo.get("nota", ""))
                return self._enviar(200, {"ok": True})
        except ValueError as e:
            return self._enviar(400, {"erro": str(e)})
        return self._enviar(404, {"erro": "rota desconhecida"})


def rodar(porta=8765, celular=False, abrir=True):
    comum.carregar_dados()  # cria painel.json na primeira vez
    if celular:
        ip = ip_da_rede()
        Painel.chave = secrets.token_urlsafe(9)
        Painel.hosts = {f"{ip}:{porta}", f"127.0.0.1:{porta}", f"localhost:{porta}"}
        endereco = "0.0.0.0"
        url = f"http://{ip}:{porta}/?chave={Painel.chave}"
    else:
        Painel.chave = None
        Painel.hosts = {f"127.0.0.1:{porta}", f"localhost:{porta}"}
        endereco = "127.0.0.1"
        url = f"http://localhost:{porta}/"
    srv = ThreadingHTTPServer((endereco, porta), Painel)
    print(f"Painel aberto em: {url}")
    if celular:
        print("No celular (mesma rede Wi-Fi), abra o endereço acima. A chave muda toda vez que você abre o painel.")
        print("Atenção: o painel fica visível para a rede de casa enquanto estiver aberto. Não use em Wi-Fi público.")
    print("Ele só funciona enquanto esta janela estiver aberta. Para fechar: Ctrl+C.")
    if abrir and not celular:
        try:
            webbrowser.open(url)
        except Exception:
            pass
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nPainel fechado.")
    finally:
        srv.server_close()
