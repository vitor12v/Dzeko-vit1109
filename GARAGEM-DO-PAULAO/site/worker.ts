import { sql } from './lib/base'; import { prazos, umaTarefa } from './lib/tarefas';
let vivo = true, ultimo = 0; for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { vivo = false; });
console.log('worker ligado');
while (vivo) { try { if (Date.now() - ultimo > 5000) { ultimo = Date.now(); await prazos(); } if (!await umaTarefa()) await new Promise(r => setTimeout(r, 300)); } catch (e) { console.error('worker', e instanceof Error ? e.message : ''); await new Promise(r => setTimeout(r, 2000)); } }
await sql.end();
