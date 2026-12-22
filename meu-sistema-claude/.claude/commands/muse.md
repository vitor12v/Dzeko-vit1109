---
description: Recados do Muse (Raul, o cérebro) viram pautas na fila de produção
---
O Muse (Raul) é o cérebro; você é o corpo. Processe os recados dele.

1. Leia `02-segundo-cerebro/muse-raul.md` e liste os recados novos: arquivos `entrada/*muse*` e itens em `03-painel-da-vida/dados/painel.json` → `muse_recados` com `processado: false`. (Se a ferramenta de artefatos estiver disponível nesta sessão, leia também o documento `painel/estado` do artefato "Painel da vida", campo `muse_recados`.)
2. Para cada recado, decida e **mostre em tabela antes de aplicar**:
   - pauta de vídeo → novo item em `videos` com `status: pauta`, `origem: Muse`, canal e escala certos (data/horário só se o recado disser);
   - preferência criativa fixa → `muse-raul.md` (seção Preferências ou Decisões criativas) + linha em `decisoes.md`;
   - Short do O Lado do Mapa → registrar como do Muse (Claude só sugere tema);
   - contradiz regra de produção ou decisão do SC → **pergunte ao SC**, não aplique.
3. Com o OK do SC: aplique, marque os recados como processados (`processado: true`) e **mova** os arquivos para `entrada/processados/AAAA-MM/`.
4. Termine com `python sistema.py fila`. Nunca mande mensagem ao Muse: quem fala com ele é o SC.
