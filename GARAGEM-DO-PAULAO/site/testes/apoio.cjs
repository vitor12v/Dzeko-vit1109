const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const B = process.env.APP_URL || 'http://localhost:3000', env = Object.fromEntries(fs.readFileSync(__dirname + '/../.local/env', 'utf8').trim().split('\n').map(l => l.split(/=(.*)/s).slice(0, 2)));
const DB = `postgres://postgres@127.0.0.1:${process.env.PG_PORTA || 5433}/garagem`, psql = q => execFileSync('psql', [DB, '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
async function entra(ctx, quem) { const p = await ctx.newPage(); await p.goto(B + '/entrar'); await p.fill('[name=email]', quem + '@exemplo.test'); await p.fill('[name=senha]', env.SENHA_EXEMPLO); await Promise.all([p.waitForURL(u => u.pathname !== '/entrar'), p.click('main button.bt')]); return p; }
let falhas = 0, n = 0; const ok = (t, v, d = '') => { n++; if (!v) falhas++; console.log((v ? 'ok     ' : 'FALHOU ') + t + (v ? '' : ' ' + d)); }, fim = () => { console.log(`${n - falhas} de ${n} verificações passaram`); process.exitCode = falhas ? 1 : 0; };
module.exports = { chromium, B, env, psql, entra, ok, fim };
