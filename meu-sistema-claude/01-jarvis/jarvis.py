"""Jarvis: briefing da manhã, fechamento do dia e lista do que falta preencher.
Roda offline, só com os arquivos do sistema. Não lê e-mail/agenda/WhatsApp/Notion/Drive:
essas fontes entram pelo Claude Code (/briefing) só se estiverem conectadas e autorizadas."""
import datetime as dt
import os

import comum

FEITO_VIDEO = {"pronto", "publicado"}


def _hora(h):
    return h.replace(":00", "h") if h else "—"


def _tarefa_txt(t, hoje):
    extra = []
    if t.get("prazo") and t["prazo"] < hoje.isoformat():
        extra.append(f"atrasada desde {comum.para_data(t['prazo']):%d/%m}")
    elif t.get("prazo") == hoje.isoformat():
        extra.append("vence hoje")
    if t.get("prioridade") == "alta":
        extra.append("alta")
    extra.append(t.get("quem") or "SC")
    return f"{t['titulo']} ({', '.join(extra)})"


def _grade_do_dia(dados, dia):
    iso = dia.isoformat()
    do_dia = [v for v in dados.get("videos", []) if v.get("data") == iso]
    canal_fixo = "@scteexplica (Instagram)"
    linhas = []
    for h in dados["config"]["grade_fixa"].get("scteexplica", []):
        v = next((x for x in do_dia if x.get("horario") == h and x.get("canal") == canal_fixo), None)
        linhas.append((h, canal_fixo, v))
    for v in do_dia:
        if not any(v is l[2] for l in linhas):
            linhas.append((v.get("horario", ""), v.get("canal", ""), v))
    return sorted(linhas, key=lambda l: l[0])


def _salvar(nome, texto):
    os.makedirs(comum.SAIDA, exist_ok=True)
    caminho = os.path.join(comum.SAIDA, nome)
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(texto)
    return caminho


def recados_muse(dados):
    arquivos = [n for n in comum.listar_entrada_nova() if n.startswith("muse-")]
    painel = [r for r in dados.get("muse_recados", []) if not r.get("processado")]
    return arquivos, painel


def _shorts_odlm(v):
    return "Lado do Mapa" in (v.get("canal") or "") and "Short" in (v.get("canal") or "")


def fila_texto(dados=None):
    dados = dados or comum.carregar_dados()
    ativos = [v for v in dados.get("videos", []) if v.get("status") != "publicado"]
    L = ["# Fila de produção (Muse = cérebro · Claude = corpo · SC publica)", ""]
    if not ativos:
        L.append("Fila vazia. Recado do Muse: `python sistema.py muse \"…\"` e depois /muse.")
    canais = sorted({v.get("canal") or "?" for v in ativos})
    for canal in canais:
        L.append(f"## {canal}")
        do_canal = sorted((v for v in ativos if (v.get("canal") or "?") == canal),
                          key=lambda v: (comum.ORDEM_ETAPAS.index(v.get("status")) if v.get("status") in comum.ETAPAS else 99,
                                         v.get("data") or "9999", v.get("horario") or ""))
        for v in do_canal:
            st = v.get("status") or "?"
            quem, prox = comum.ETAPAS.get(st, ("?", "status desconhecido: corrigir no painel"))
            if _shorts_odlm(v):
                quem, prox = "Muse", "Short do O Lado do Mapa: produção do Muse até 31/12/2026 (Claude só sugere)"
            quando = f"{comum.para_data(v['data']):%d/%m} {v.get('horario', '')}".strip() if v.get("data") else "sem data"
            L.append(f"- [{st}] {v.get('tema', '?')} ({quando}) → {quem}: {prox}")
        L.append("")
    arq, pain = recados_muse(dados)
    if arq or pain:
        L.append(f"Recados do Muse esperando virar pauta: {len(arq) + len(pain)} → rode /muse")
    return "\n".join(L).rstrip()


def prioridades(dados, hoje, aprovacoes, grade):
    iso = hoje.isoformat()
    abertas = [t for t in dados.get("tarefas", []) if not t.get("feito")]
    alta_primeiro = lambda ts: sorted(ts, key=lambda t: (t.get("prioridade") != "alta", t.get("prazo") or ""))
    candidatos = []
    candidatos += [_tarefa_txt(t, hoje) for t in alta_primeiro([t for t in abertas if t.get("prazo") and t["prazo"] < iso])]
    candidatos += [_tarefa_txt(t, hoje) for t in alta_primeiro([t for t in abertas if t.get("prazo") == iso])]
    candidatos += [f"Fechar o vídeo das {_hora(h)}: {v['tema']} (está em '{v.get('status', '?')}', com {v.get('quem', '?')})"
                   for h, _c, v in grade if v and v.get("status") not in FEITO_VIDEO]
    candidatos += [f"Aprovar ou pedir ajuste: {a['titulo']}" for a in aprovacoes]
    candidatos += [_tarefa_txt(t, hoje) for t in abertas if not t.get("prazo") and t.get("prioridade") == "alta"]
    vazios = [_hora(h) for h, _c, v in grade if not v]
    if vazios:
        candidatos.append(f"Decidir o que sai no @scteexplica às {', '.join(vazios)} (nada definido na grade)")
    vistos = []
    for c in candidatos:
        if c not in vistos:
            vistos.append(c)
    return vistos[:3]


def gerar_briefing():
    hoje = comum.hoje()
    dados = comum.carregar_dados()
    aprov = comum.listar_saida("aguardando-aprovacao")
    grade = _grade_do_dia(dados, hoje)
    iso = hoje.isoformat()
    L = ["---", "tipo: briefing-manha", f"data: {iso}", "status: pronto", "---",
         f"# Briefing da manhã — {comum.data_curta(hoje)}", ""]

    pri = prioridades(dados, hoje, aprov, grade)
    L.append("## 3 prioridades do dia")
    L += [f"{i}. {p}" for i, p in enumerate(pri, 1)]
    if len(pri) < 3:
        L.append(f"{len(pri) + 1}. (defina você — não há mais itens cadastrados no painel)")

    L += ["", "## Compromissos"]
    comp = sorted((c for c in dados.get("compromissos", []) if c.get("data") == iso), key=lambda c: c.get("hora") or "")
    L += [f"- {c.get('hora') or '—'} {c['titulo']}" for c in comp] or \
         ["- Nenhum cadastrado. (Agenda não conectada: use “+ Compromisso” no painel.)"]

    L += ["", "## Grade de vídeos"]
    for h, canal, v in grade:
        L.append(f"- {_hora(h)} {canal} — " + (f"{v['tema']} · {v.get('status', '?')} · {v.get('quem', '?')}" if v else "nada definido"))
    if not any("TikTok" in c or "Lado do Mapa" in c for _h, c, _v in grade):
        L.append("- TikTok / O Lado do Mapa: nada informado para hoje. (Shorts do O Lado do Mapa: só o Raul até 31/12/2026.)")

    L += ["", "## Tarefas pendentes"]
    abertas = sorted((t for t in dados.get("tarefas", []) if not t.get("feito")),
                     key=lambda t: (t.get("prazo") or "9999", t.get("prioridade") != "alta"))
    nao_claude = [t for t in abertas if t.get("quem") != "Claude"]
    L += [f"- {_tarefa_txt(t, hoje)}" for t in nao_claude[:8]] or ["- Nenhuma cadastrada."]
    if len(nao_claude) > 8:
        L.append(f"- … e mais {len(nao_claude) - 8} no painel.")

    L += ["", "## Pendências do Claude"]
    claude = [t for t in abertas if t.get("quem") == "Claude"]
    L += [f"- {_tarefa_txt(t, hoje)}" for t in claude] or ["- Nenhuma tarefa marcada para o Claude no painel."]
    integ = {i["nome"]: i["status"] for i in comum.integracoes()}
    if integ.get("Google Drive") != "conectado":
        L.append("- Drive não conectado: não verifiquei pendências no Drive.")
    else:
        L.append("- Fila do Muse no Drive (pasta JARVIS): este script não lê o Drive → rode /ponte no Claude Code.")

    L += ["", f"## Esperando aprovação ({len(aprov)})"]
    L += [f"- {a['titulo']} — `{a['arquivo']}`" for a in aprov] or ["- Nada."]

    L += ["", "## Muse e fila de produção"]
    arq, pain = recados_muse(dados)
    L.append(f"- Recados do Muse para virar pauta: {len(arq) + len(pain)}" + (" → rode /muse" if arq or pain else ""))
    ativos = [v for v in dados.get("videos", []) if v.get("status") not in ("publicado", None)]
    for etapa in ("aguardando aprovação", "pronto", "aprovado", "pauta", "roteiro"):
        n = [v for v in ativos if v.get("status") == etapa]
        if n:
            quem, prox = comum.ETAPAS[etapa]
            L.append(f"- {len(n)} em '{etapa}' → {quem}: {prox}")
    if not ativos:
        L.append("- Fila vazia.")

    L += ["", "## Alertas"]
    L += alertas(dados, hoje, integ)
    L.append("")
    return _salvar(f"{iso}-briefing-manha.md", "\n".join(L))


def alertas(dados, hoje, integ):
    import cerebro
    A = []
    ms, mo = dados["metas"]["scteexplica"], dados["metas"]["oladodomapa"]
    pz = comum.para_data(ms.get("prazo"))
    d1 = (pz - hoje).days if pz else None
    rot = f"Meta {comum.num_br(ms['meta_seguidores'])}"
    if ms.get("seguidores_atual") is None:
        quando = f"{d1} dias até {pz:%d/%m/%Y}" if pz else "sem prazo definido"
        A.append(f"- {rot}: {quando}. Seguidores atuais não preenchidos.")
    else:
        falta = max(0, ms["meta_seguidores"] - ms["seguidores_atual"])
        ritmo = f" ≈ {comum.num_br(-(-falta // d1))}/dia" if d1 and d1 > 0 and falta else ""
        quando = f" em {d1} dias{ritmo}" if pz else " (sem prazo definido)"
        A.append(f"- {rot}: faltam {comum.num_br(falta)}{quando} (número de {ms.get('atualizado_em') or '?'}).")
    d2 = (comum.para_data(mo["prazo"]) - hoje).days
    ins, hrs = mo.get("inscritos_atual"), mo.get("horas_atual")
    if ins is None or hrs is None:
        A.append(f"- Monetização O Lado do Mapa: {d2} dias até {comum.para_data(mo['prazo']):%d/%m/%Y}. Inscritos/horas não preenchidos.")
    else:
        A.append(f"- Monetização: {comum.num_br(ins)}/{comum.num_br(mo['meta_inscritos'])} inscritos, "
                 f"{comum.num_br(hrs)}/{comum.num_br(mo['meta_horas'])} h · {d2} dias.")
    vazios_grade = [h for h, _c, v in _grade_do_dia(dados, hoje) if not v]
    if vazios_grade:
        A.append(f"- @scteexplica: {len(vazios_grade)} horário(s) de hoje sem vídeo definido.")
    n = len(comum.listar_entrada_nova())
    if n:
        A.append(f"- `entrada/`: {n} item(ns) novo(s). Rode /entrada para organizar.")
    _av, contra, vaz = cerebro.checar()
    for c in contra:
        A.append(f"- Segundo cérebro — CONTRADIÇÃO (você decide): {c}")
    if vaz:
        A.append(f"- Segundo cérebro: {len(vaz)} campo(s) a preencher (`python sistema.py faltando`).")
    nao = [k for k, v in integ.items() if v != "conectado"]
    if nao:
        A.append(f"- Não conectados (não li): {', '.join(nao)}.")
    for a in dados.get("alertas", []):
        if not a.get("ate") or a["ate"] >= hoje.isoformat():
            A.append(f"- {a.get('texto', '')}")
    return A


def gerar_fechamento(nota=""):
    hoje = comum.hoje()
    amanha = hoje + dt.timedelta(days=1)
    iso, iso_am = hoje.isoformat(), amanha.isoformat()
    dados = comum.carregar_dados()
    tarefas = dados.get("tarefas", [])
    L = ["---", "tipo: fechamento-dia", f"data: {iso}", "status: pronto", "---",
         f"# Fechamento do dia — {comum.data_curta(hoje)}", "", "## Feito"]
    feitas = [f"- {t['titulo']} ({t.get('quem') or 'SC'})" for t in tarefas if t.get("feito") and t.get("feito_em") == iso]
    videos_ok = [f"- Vídeo {_hora(h)} {c}: {v['tema']} ({v['status']})"
                 for h, c, v in _grade_do_dia(dados, hoje) if v and v.get("status") in FEITO_VIDEO]
    entregas = [f"- Entregue para aprovação: {e['titulo']}" for e in comum.listar_saida()
                if e["data"] == iso and e["tipo"] not in ("briefing-manha", "fechamento-dia", "plano", "fatos",
                                                          "plano-visual", "plano-de-montagem", "revisao", "roteiro")]
    L += feitas + videos_ok + entregas or ["- Nada marcado como feito no painel hoje."]

    L += ["", "## Ficou pendente"]
    pend = [f"- {_tarefa_txt(t, hoje)}" for t in tarefas
            if not t.get("feito") and t.get("prazo") and t["prazo"] <= iso]
    pend += [f"- Vídeo {_hora(h)} {c}: " + (f"{v['tema']} ({v.get('status')})" if v else "nada definido")
             for h, c, v in _grade_do_dia(dados, hoje) if not v or v.get("status") not in FEITO_VIDEO]
    pend += [f"- Aprovação: {a['titulo']}" for a in comum.listar_saida("aguardando-aprovacao")]
    L += pend or ["- Nada pendente."]

    L += ["", f"## Entra amanhã ({comum.data_curta(amanha)})"]
    am = [f"- {_tarefa_txt(t, amanha)}" for t in tarefas if not t.get("feito") and t.get("prazo") == iso_am]
    am += [f"- {c.get('hora') or '—'} {c['titulo']}" for c in dados.get("compromissos", []) if c.get("data") == iso_am]
    am += [f"- Vídeo {_hora(h)} {c}: " + (f"{v['tema']} ({v.get('status')})" if v else "nada definido")
           for h, c, v in _grade_do_dia(dados, amanha)]
    L += am
    if pend:
        L.append("- + o que ficou pendente acima.")
    if nota:
        L += ["", "## Nota do SC", nota]
    L.append("")
    return _salvar(f"{iso}-fechamento-dia.md", "\n".join(L))


def faltando(cerebro):
    dados = comum.carregar_dados()
    L = ["# O que falta você preencher ou conectar", ""]
    ms, mo = dados["metas"]["scteexplica"], dados["metas"]["oladodomapa"]
    L.append("## Números do painel (botão “Atualizar números” / “Saldo do mês”)")
    itens = []
    if ms.get("seguidores_atual") is None:
        itens.append("Seguidores atuais do @scteexplica")
    if not ms.get("prazo"):
        itens.append("Prazo da meta de 10.000 seguidores (ou confirmar que é sem prazo)")
    if mo.get("inscritos_atual") is None:
        itens.append("Inscritos atuais do O Lado do Mapa")
    if mo.get("horas_atual") is None:
        itens.append("Horas de exibição atuais do O Lado do Mapa")
    mes = comum.hoje().isoformat()[:7]
    if (dados["dinheiro"]["meses"].get(mes) or {}).get("saldo") is None:
        itens.append(f"Saldo do mês {mes[5:]}/{mes[:4]}")
    if not mo.get("requisito_conferido"):
        itens.append("Conferir o requisito de monetização na página oficial do YouTube e marcar `requisito_conferido: true` em painel.json")
    if not dados.get("tarefas"):
        itens.append("Tarefas (nenhuma cadastrada)")
    if not dados.get("habitos"):
        itens.append("Hábitos que quer acompanhar (opcional)")
    L += [f"- [ ] {i}" for i in itens] or ["- nada"]
    _a, contra, vazios = cerebro.checar()
    L += ["", f"## Segundo cérebro ({len(vazios)} campos)"] + [f"- [ ] {v}" for v in vazios]
    if contra:
        L += ["", "## Contradições para você decidir"] + [f"- [ ] {c}" for c in contra]
    L += ["", "## Integrações (cada uma só com sua autorização)"]
    for i in comum.integracoes():
        if i["status"] != "conectado":
            L.append(f"- [ ] {i['nome']} — checklist em `{i['arquivo']}`")
    return "\n".join(L)
