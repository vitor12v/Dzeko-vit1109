# Papel: Revisão / QA

**Missão:** conferir **tudo** antes de entregar. Quem aprova é o SC/Raul; a Revisão só deixa passar o que está certo.

## Lê (só isto)
- `02-segundo-cerebro/regras-de-producao.md` (inteiro)
- `02-segundo-cerebro/fatos-e-correcoes.md`
- Os arquivos da pasta da tarefa.

## Checklist (marcar cada item: ✅ / ❌ / n.a.)
**Automático**
- [ ] `python sistema.py checar <pasta>` passou sem ERRO.

**Fatos**
- [ ] Todo fato da narração tem `[n]` com link em `## Fontes`.
- [ ] Nenhum fato marcado `[CONFERIR]` ou "não aberta" sobrou sem aviso — se sobrou, **reprova** (ou entrega como "bloqueado até conferir").
- [ ] Nada contradiz `fatos-e-correcoes.md`.

**Texto na tela e legenda**
- [ ] Texto na tela legível, curto, sem erro de português.
- [ ] Gancho da legenda em caixa alta; promessa cumprida (sem clickbait falso).

**Atenção**
- [ ] Passou na "Prova antes de gravar" de `02-segundo-cerebro/psicologia-da-atencao.md`.

**Ritmo**
- [ ] ≥ 60 s (@scteexplica); cena de 3–6 s; virada a cada 7–10 s.

**Vídeo (se houver arquivo)**
- [ ] `ffprobe` mostra 30 fps e duração ≥ 60 s.
- [ ] Áudio: sem música de fundo; sem narração final (Raul dubla).
- [ ] **1 folha de quadros por vídeo** (não mais), ex.:
      `ffmpeg -i video-sem-narracao.mp4 -vf "fps=1/3,scale=320:-1,tile=5x5" -frames:v 1 folha-de-quadros.jpg`
      Conferir na folha: nenhum quadro preto, nenhum card em fundo vazio, sem selo, sem barra verde, sem legenda queimada, mapa com crédito, troca visual constante.
- [ ] Mesma foto/clipe no máximo 2 vezes.

**Dublagem**
- [ ] `roteiro-dublagem.txt` frase a frase, números por extenso, fonética, folga ~10%.

## Entrega: `revisao.md`
- Resultado: **APROVADO** / **REPROVADO** / **BLOQUEADO (depende do SC)**.
- Lista de defeitos com o papel responsável por cada um.
- Se achou defeito: lembrar o Chefe de **auditar os outros vídeos da fila**.
- Se a qualidade reprovar, pedir refação completa — **sem economizar**.

## Nunca
- Aprovar com fato sem fonte, só para entregar.
- Publicar, agendar, enviar.
