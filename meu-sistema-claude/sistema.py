#!/usr/bin/env python3
"""Porta de entrada do sistema. Use:  python sistema.py <comando>

  briefing                 gera o briefing da manhã em saida/
  fechamento [--nota "…"]  gera o fechamento do dia em saida/
  painel [--celular]       abre o painel local (http://localhost:8765)
  anotar "texto"           joga uma ideia/pedido solto em entrada/
  muse "recado"            registra um recado do Muse (Raul) para virar pauta (/muse)
  fila                     mostra a fila de produção dos dois canais e a próxima ação
  aprovacoes               lista o que está esperando aprovação em saida/
  checar <arquivo|pasta>   confere roteiro/ideias contra as regras de produção
  checar-cerebro           confere índice, campos vazios e contradições do cérebro
  faltando                 lista tudo o que falta o SC preencher ou conectar

Opção geral: --data AAAA-MM-DD simula outro dia (para teste).
Só usa a biblioteca padrão do Python: nada para instalar, nada pago, nada online.
"""
import argparse
import datetime as dt
import os
import sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
for sub in ("", "01-jarvis", "02-segundo-cerebro", "03-painel-da-vida", "04-agente-de-conteudo"):
    sys.path.insert(0, os.path.join(RAIZ, sub))

try:  # acentos certos no terminal do Windows
    sys.stdout.reconfigure(encoding="utf-8")
except (AttributeError, ValueError):
    pass

import comum  # noqa: E402


def cmd_briefing(a):
    import jarvis
    caminho = jarvis.gerar_briefing()
    print(open(caminho, encoding="utf-8").read())
    print(f"\n→ salvo em {comum.rel(caminho)}")


def cmd_fechamento(a):
    import jarvis
    caminho = jarvis.gerar_fechamento(a.nota or "")
    print(open(caminho, encoding="utf-8").read())
    print(f"\n→ salvo em {comum.rel(caminho)}")


def cmd_painel(a):
    import painel
    painel.rodar(a.porta, a.celular)


def cmd_anotar(a):
    texto = " ".join(a.texto).strip()
    if not texto:
        sys.exit("Escreva o texto: python sistema.py anotar \"ideia: vídeo sobre…\"")
    agora = dt.datetime.now()
    os.makedirs(comum.ENTRADA, exist_ok=True)
    caminho = os.path.join(comum.ENTRADA, f"{agora:%Y-%m-%d-%H%M%S}-anotacao.md")
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(f"{agora:%Y-%m-%d %H:%M} — {texto}\n")
    print(f"Anotado em {comum.rel(caminho)}. O Claude organiza quando você rodar /entrada.")


def cmd_muse(a):
    texto = " ".join(a.texto).strip()
    agora = dt.datetime.now()
    os.makedirs(comum.ENTRADA, exist_ok=True)
    caminho = os.path.join(comum.ENTRADA, f"muse-{agora:%Y-%m-%d-%H%M%S}.md")
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(f"{agora:%Y-%m-%d %H:%M} — Recado do Muse (Raul): {texto}\n")
    print(f"Recado do Muse guardado em {comum.rel(caminho)}. Rode /muse no Claude Code para virar pauta.")


def cmd_fila(a):
    import jarvis
    print(jarvis.fila_texto())


def cmd_aprovacoes(a):
    itens = comum.listar_saida("aguardando-aprovacao")
    if not itens:
        print("Nada esperando aprovação.")
    for i in itens:
        print(f"- [{i['data']}] {i['titulo']}  ({i['arquivo']}) — aprova: {i['quem_aprova']}")


def cmd_checar(a):
    import checar_roteiro
    sys.exit(checar_roteiro.main(a.alvo))


def cmd_checar_cerebro(a):
    import cerebro
    texto, tem_contradicao = cerebro.relatorio()
    print(texto)
    sys.exit(1 if tem_contradicao else 0)


def cmd_faltando(a):
    import cerebro
    import jarvis
    print(jarvis.faltando(cerebro))


def main():
    p = argparse.ArgumentParser(description="Meu sistema Claude", formatter_class=argparse.RawDescriptionHelpFormatter,
                                epilog=__doc__)
    p.add_argument("--data", help="simular outro dia (AAAA-MM-DD)")
    s = p.add_subparsers(dest="cmd", required=True)
    s.add_parser("briefing").set_defaults(f=cmd_briefing)
    f = s.add_parser("fechamento")
    f.add_argument("--nota", help="observação sua para o fechamento")
    f.set_defaults(f=cmd_fechamento)
    pp = s.add_parser("painel")
    pp.add_argument("--porta", type=int, default=8765)
    pp.add_argument("--celular", action="store_true", help="libera acesso pelo celular na mesma rede Wi-Fi (com chave)")
    pp.set_defaults(f=cmd_painel)
    an = s.add_parser("anotar")
    an.add_argument("texto", nargs="+")
    an.set_defaults(f=cmd_anotar)
    mu = s.add_parser("muse")
    mu.add_argument("texto", nargs="+")
    mu.set_defaults(f=cmd_muse)
    s.add_parser("fila").set_defaults(f=cmd_fila)
    s.add_parser("aprovacoes").set_defaults(f=cmd_aprovacoes)
    c = s.add_parser("checar")
    c.add_argument("alvo")
    c.set_defaults(f=cmd_checar)
    s.add_parser("checar-cerebro").set_defaults(f=cmd_checar_cerebro)
    s.add_parser("faltando").set_defaults(f=cmd_faltando)
    a = p.parse_args()
    comum.definir_hoje(a.data)
    a.f(a)


if __name__ == "__main__":
    main()
