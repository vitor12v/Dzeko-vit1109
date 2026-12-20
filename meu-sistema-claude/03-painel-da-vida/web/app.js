// Painel da vida — tudo local. Lê e grava 03-painel-da-vida/dados/painel.json pelo servidor do sistema.
"use strict";
let E = null;            // estado vindo do servidor
const $ = (s) => document.querySelector(s);
const STATUS_VIDEO = ["pauta", "roteiro", "aguardando aprovação", "aprovado", "em produção", "pronto", "publicado", "segurado", "ideia"];
const QUEM_ETAPA = { pauta: "Claude", ideia: "Claude", roteiro: "Claude", "aguardando aprovação": "SC e Muse", aprovado: "Claude + Muse", "em produção": "Claude / Muse", pronto: "SC publica", segurado: "parado" };
const CANAIS = ["@scteexplica (Instagram)", "@scteexplica (TikTok)", "O Lado do Mapa (Shorts — Raul)", "O Lado do Mapa (longo)"];
const QUEM = ["SC", "Raul", "Claude"];

function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  }
  for (const f of filhos.flat()) if (f != null) n.append(f.nodeType ? f : String(f));
  return n;
}
const num = (n, casas = 0) => n == null || n === "" ? "—" : Number(n).toLocaleString("pt-BR", { maximumFractionDigits: casas });
const reais = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (iso) => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "";
const dias = (de, ate) => Math.round((new Date(ate + "T12:00") - new Date(de + "T12:00")) / 864e5);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function paraNumero(x) {  // "1.500,5" → 1500.5 · "10.5" → 10.5 · "" → null
  x = x.replace(/\s/g, "");
  if (x === "") return null;
  if (x.includes(",")) x = x.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, "");
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}
const vazio = (txt) => el("li", { class: "vazio" }, txt);

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600);
}

async function api(caminho, corpo) {
  const r = await fetch(caminho, corpo === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json", "X-Painel": "1" }, body: JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || r.statusText);
  return j;
}
async function carregar() { E = await api("/api/estado"); desenhar(); }
async function salvar(msg = "Salvo") {
  try { await api("/api/dados", E.dados); toast(msg); } catch (e) { toast("Erro ao salvar: " + e.message); }
  await carregar();
}

// ---------- formulário genérico ----------
function formulario(titulo, campos, ajuda = "") {
  return new Promise((ok) => {
    $("#form-titulo").textContent = titulo;
    $("#form-ajuda").textContent = ajuda;
    const box = $("#form-campos"); box.replaceChildren();
    for (const c of campos) {
      const id = "f-" + c.nome;
      box.append(el("label", { for: id }, c.rotulo));
      let inp;
      if (c.opcoes) {
        inp = el("select", { id, name: c.nome }, c.opcoes.map((o) => el("option", { value: o, selected: o === c.valor }, o)));
      } else {
        const numero = c.tipo === "number";  // texto com teclado numérico: aceita vírgula (1.500,5)
        inp = el("input", { id, name: c.nome, type: numero ? "text" : (c.tipo || "text"),
          inputmode: numero ? "decimal" : null, pattern: numero ? "[0-9.,\\s]*" : null,
          placeholder: c.placeholder || (numero ? "ex.: 1.500,5" : ""), required: c.obrigatorio || false });
        if (c.valor != null) inp.value = c.valor;
      }
      box.append(inp);
    }
    const d = $("#dialogo");
    d.onclose = () => {
      if (d.returnValue !== "ok") return ok(null);
      const v = {};
      for (const c of campos) {
        const x = $("#f-" + c.nome).value.trim();
        v[c.nome] = c.tipo === "number" ? paraNumero(x) : x;
      }
      ok(v);
    };
    d.returnValue = ""; d.showModal();
  });
}

// ---------- desenho ----------
function desenhar() {
  const D = E.dados, H = E.hoje;
  $("#data-hoje").textContent = E.hoje_extenso[0].toUpperCase() + E.hoje_extenso.slice(1);
  const avisos = [];
  if (E.cerebro.contradicoes.length) avisos.push("⚠ Segundo cérebro com contradição: " + E.cerebro.contradicoes[0]);
  if (E.entrada_nova) avisos.push(`${E.entrada_nova} item(ns) novo(s) em entrada/ — rode /entrada no Claude Code.`);
  $("#aviso-topo").hidden = !avisos.length;
  $("#aviso-topo").textContent = avisos.join(" · ");
  desenharGrade(D, H); desenharTarefasHoje(D, H); desenharCompromissos(D, H);
  desenharMetas(D, H); desenharDinheiro(D, H); desenharAprovacoes();
  desenharHistorico(D); desenharHabitos(D, H); desenharTodasTarefas(D); desenharAtras(); desenharMuse(); desenharFila();
}

function desenharGrade(D, H) {
  const ul = $("#grade"); ul.replaceChildren();
  const fixos = (D.config.grade_fixa.scteexplica || []).map((h) => ({ horario: h, canal: CANAIS[0] }));
  const doDia = D.videos.filter((v) => v.data === H);
  const linhas = fixos.map((f) => doDia.find((v) => v.horario === f.horario && v.canal === f.canal) || { ...f, vazio: true });
  for (const v of doDia) if (!linhas.includes(v)) linhas.push(v);
  linhas.sort((a, b) => a.horario.localeCompare(b.horario));
  for (const v of linhas) {
    ul.append(el("li", {},
      el("span", { class: "hora" }, v.horario.replace(":00", "h")),
      el("span", { class: "grow" + (v.vazio ? " vazio" : "") }, v.vazio ? `nada definido · ${v.canal}` : `${v.tema} · ${v.canal}`),
      v.vazio ? el("button", { class: "mini sec", onclick: () => editarVideo({ data: H, horario: v.horario, canal: v.canal }) }, "Definir")
        : el("button", { class: "mini sec", onclick: () => editarVideo(v) }, v.status)));
  }
  if (!linhas.length) ul.append(vazio("Sem grade para hoje."));
}

async function editarVideo(v) {
  const novo = !v.id;
  const r = await formulario(novo ? "Vídeo na grade" : "Editar vídeo", [
    { nome: "data", rotulo: "Dia", tipo: "date", valor: v.data || E.hoje, obrigatorio: true },
    { nome: "horario", rotulo: "Horário", tipo: "time", valor: v.horario || "12:00", obrigatorio: true },
    { nome: "canal", rotulo: "Canal", opcoes: CANAIS, valor: v.canal },
    { nome: "tema", rotulo: "Tema / cidade", valor: v.tema, obrigatorio: true },
    { nome: "status", rotulo: "Status", opcoes: STATUS_VIDEO, valor: v.status || "pauta" },
    { nome: "quem", rotulo: "Quem produz", opcoes: QUEM, valor: v.quem || "SC" },
  ], "Shorts do O Lado do Mapa: só o Raul produz até 31/12/2026. Marcar aqui não publica nada.");
  if (!r) return;
  if (novo) E.dados.videos.push({ id: novoId(), ...r }); else Object.assign(v, r);
  await salvar("Grade atualizada");
}

function desenharTarefasHoje(D, H) {
  const ul = $("#tarefas-hoje"); ul.replaceChildren();
  const lista = D.tarefas.filter((t) => t.feito ? t.feito_em === H : ((t.prazo && t.prazo <= H) || (!t.prazo && t.prioridade === "alta")));
  lista.sort((a, b) => (a.feito - b.feito) || (a.prazo || "9").localeCompare(b.prazo || "9"));
  for (const t of lista) ul.append(linhaTarefa(t, H));
  if (!lista.length) ul.append(vazio("Nenhuma tarefa para hoje."));
}

function linhaTarefa(t, H, comApagar = false) {
  const atrasada = !t.feito && t.prazo && t.prazo < H;
  return el("li", { class: t.feito ? "feito" : "" },
    el("input", { type: "checkbox", checked: !!t.feito, "aria-label": "feito: " + t.titulo,
      onchange: async (e) => { t.feito = e.target.checked; t.feito_em = t.feito ? E.hoje : null; await salvar(t.feito ? "Feito ✓" : "Reaberta"); } }),
    el("span", { class: "grow" }, t.titulo),
    t.prioridade === "alta" ? el("span", { class: "chip forte" }, "alta") : null,
    atrasada ? el("span", { class: "chip" }, "atrasada " + dataBR(t.prazo).slice(0, 5)) : null,
    el("span", { class: "chip" }, t.quem || "SC"),
    comApagar ? el("button", { class: "mini sec", onclick: async () => {
      if (!confirm(`Apagar a tarefa "${t.titulo}"?`)) return;
      E.dados.tarefas = E.dados.tarefas.filter((x) => x !== t); await salvar("Tarefa apagada"); } }, "Apagar") : null);
}

async function novaTarefa() {
  const r = await formulario("Nova tarefa", [
    { nome: "titulo", rotulo: "O que fazer", obrigatorio: true },
    { nome: "prazo", rotulo: "Prazo (opcional)", tipo: "date", valor: E.hoje },
    { nome: "prioridade", rotulo: "Prioridade", opcoes: ["normal", "alta"], valor: "normal" },
    { nome: "quem", rotulo: "Quem faz", opcoes: QUEM, valor: "SC" },
  ]);
  if (!r) return;
  E.dados.tarefas.push({ id: novoId(), ...r, feito: false, feito_em: null });
  await salvar("Tarefa criada");
}

function desenharCompromissos(D, H) {
  const lista = D.compromissos.filter((c) => c.data === H).sort((a, b) => (a.hora || "").localeCompare(b.hora || ""));
  $("#compromissos-bloco").hidden = !lista.length;
  $("#compromissos").replaceChildren(...lista.map((c) => el("li", {}, el("span", { class: "hora" }, c.hora || "—"), el("span", { class: "grow" }, c.titulo))));
}

async function novoCompromisso() {
  const r = await formulario("Compromisso", [
    { nome: "data", rotulo: "Dia", tipo: "date", valor: E.hoje, obrigatorio: true },
    { nome: "hora", rotulo: "Hora", tipo: "time" },
    { nome: "titulo", rotulo: "O quê", obrigatorio: true },
  ], "A agenda não está conectada: compromissos ficam só aqui, digitados por você.");
  if (!r) return;
  E.dados.compromissos.push({ id: novoId(), ...r });
  await salvar("Compromisso salvo");
}

function desenharMetas(D, H) {
  const s = D.metas.scteexplica, y = D.metas.oladodomapa;
  const heroi = $("#seguidores");
  if (s.seguidores_atual == null) {
    heroi.textContent = "preencher"; heroi.classList.add("preencher");
  } else { heroi.textContent = num(s.seguidores_atual); heroi.classList.remove("preencher"); }
  const pct = s.seguidores_atual == null ? 0 : Math.min(100, (100 * s.seguidores_atual) / s.meta_seguidores);
  $("#barra-seg span").style.width = pct + "%";
  $("#barra-seg").setAttribute("aria-valuenow", pct.toFixed(1));
  const ds = dias(H, s.prazo);
  $("#seg-detalhe").textContent = (s.seguidores_atual == null
    ? `Meta ${num(s.meta_seguidores)} · `
    : `${pct.toFixed(1).replace(".", ",")}% de ${num(s.meta_seguidores)} · faltam ${num(Math.max(0, s.meta_seguidores - s.seguidores_atual))} · `)
    + (ds >= 0 ? `${ds} dias até ${dataBR(s.prazo)}` : `prazo ${dataBR(s.prazo)} passou`)
    + (s.atualizado_em ? ` · número de ${dataBR(s.atualizado_em)}` : "");
  const linha = (rot, atual, meta, un) => el("li", {}, el("span", { class: "grow" }, rot),
    el("span", {}, atual == null ? el("span", { class: "vazio" }, "preencher") : `${num(atual, 1)} / ${num(meta)} ${un}`));
  $("#ytp").replaceChildren(linha("Inscritos", y.inscritos_atual, y.meta_inscritos, ""), linha("Horas de exibição (12 meses)", y.horas_atual, y.meta_horas, "h"));
  const dy = dias(H, y.prazo);
  const det = $("#ytp-detalhe"); det.replaceChildren(`${dy >= 0 ? dy + " dias até " : "prazo passou: "}${dataBR(y.prazo)}. `);
  if (!y.requisito_conferido) det.append("Requisito a conferir na ", el("a", { href: y.fonte_requisito, target: "_blank", rel: "noopener" }, "página do YouTube"), ".");
}

async function atualizarNumeros() {
  const s = E.dados.metas.scteexplica, y = E.dados.metas.oladodomapa;
  const r = await formulario("Atualizar números", [
    { nome: "seguidores", rotulo: "Seguidores @scteexplica (Instagram)", tipo: "number", valor: s.seguidores_atual },
    { nome: "inscritos", rotulo: "Inscritos O Lado do Mapa", tipo: "number", valor: y.inscritos_atual },
    { nome: "horas", rotulo: "Horas de exibição públicas (12 meses)", tipo: "number", valor: y.horas_atual },
  ], "Copie do app de cada rede. Deixe vazio o que não souber. Cada atualização entra no histórico.");
  if (!r) return;
  s.seguidores_atual = r.seguidores; y.inscritos_atual = r.inscritos; y.horas_atual = r.horas;
  s.atualizado_em = y.atualizado_em = E.hoje;
  const h = E.dados.historico_metricas.filter((x) => x.data !== E.hoje);
  h.push({ data: E.hoje, seguidores: r.seguidores, inscritos: r.inscritos, horas: r.horas });
  E.dados.historico_metricas = h.sort((a, b) => a.data.localeCompare(b.data));
  await salvar("Números atualizados");
}

function mesAtual() {
  const m = E.hoje.slice(0, 7);
  E.dados.dinheiro.meses[m] ??= { saldo: null, gastos: [] };
  return E.dados.dinheiro.meses[m];
}
function desenharDinheiro(D, H) {
  const m = D.dinheiro.meses[H.slice(0, 7)] || { saldo: null, gastos: [] };
  $("#mes-rotulo").textContent = H.slice(5, 7) + "/" + H.slice(0, 4);
  const total = m.gastos.reduce((a, g) => a + (Number(g.valor) || 0), 0);
  const ul = $("#dinheiro"); ul.replaceChildren(
    el("li", {}, el("span", { class: "grow" }, "Saldo"), m.saldo == null ? el("span", { class: "vazio" }, "preencher") : reais(m.saldo)),
    el("li", {}, el("span", { class: "grow" }, `Gastos do mês (${m.gastos.length})`), m.gastos.length ? reais(total) : el("span", { class: "vazio" }, "nenhum lançado")));
  for (const g of m.gastos.slice(-3).reverse()) ul.append(el("li", {}, el("span", { class: "grow sub" }, `${dataBR(g.data).slice(0, 5)} · ${g.descricao}`), el("span", { class: "sub" }, reais(g.valor))));
}
async function novoGasto() {
  const r = await formulario("Novo gasto", [
    { nome: "data", rotulo: "Dia", tipo: "date", valor: E.hoje, obrigatorio: true },
    { nome: "descricao", rotulo: "Descrição", obrigatorio: true },
    { nome: "valor", rotulo: "Valor (R$)", tipo: "number", obrigatorio: true },
  ], "Não coloque número de cartão, conta ou senha.");
  if (!r) return;
  mesAtual().gastos.push({ id: novoId(), ...r });
  await salvar("Gasto lançado");
}
async function saldo() {
  const m = mesAtual();
  const r = await formulario("Saldo do mês", [{ nome: "saldo", rotulo: "Saldo (R$)", tipo: "number", valor: m.saldo }], "Só o valor. Nada de dado bancário.");
  if (!r) return;
  m.saldo = r.saldo; await salvar("Saldo salvo");
}

function desenharAprovacoes() {
  const ul = $("#aprovacoes"); ul.replaceChildren();
  for (const a of E.aprovacoes) {
    ul.append(el("li", {},
      el("span", { class: "grow" }, el("a", { href: "/ver?c=" + encodeURIComponent(a.arquivo) }, a.titulo), el("br"), el("span", { class: "sub" }, `${dataBR(a.data)} · aprova: ${a.quem_aprova}`)),
      el("button", { class: "mini", onclick: () => decidir(a, "aprovado") }, "Aprovar"),
      el("button", { class: "mini sec", onclick: () => decidir(a, "ajuste-pedido") }, "Ajuste")));
  }
  if (!E.aprovacoes.length) ul.append(vazio("Nada esperando aprovação."));
}
async function decidir(a, status) {
  const r = await formulario(status === "aprovado" ? "Aprovar" : "Pedir ajuste", [
    { nome: "nota", rotulo: status === "aprovado" ? "Observação (opcional)" : "O que ajustar", obrigatorio: status !== "aprovado" },
  ], "Aprovar NÃO publica nem agenda nada: só marca o arquivo. Quem publica é você.");
  if (!r) return;
  try { await api("/api/aprovacao", { arquivo: a.arquivo, status, nota: r.nota }); toast(status === "aprovado" ? "Aprovado ✓" : "Ajuste pedido"); }
  catch (e) { toast("Erro: " + e.message); }
  await carregar();
}

// ---------- atrás ----------
function desenharHistorico(D) {
  const tb = $("#historico"); tb.replaceChildren();
  for (const h of [...D.historico_metricas].reverse()) tb.append(el("tr", {}, el("td", {}, dataBR(h.data)), el("td", {}, num(h.seguidores)), el("td", {}, num(h.inscritos)), el("td", {}, num(h.horas, 1))));
  if (!D.historico_metricas.length) tb.append(el("tr", {}, el("td", { colspan: 4, class: "vazio" }, "Sem registros ainda.")));
}
function desenharHabitos(D, H) {
  const ul = $("#habitos"); ul.replaceChildren();
  for (const h of D.habitos) {
    const seq = Object.keys(h.dias || {}).filter((d) => h.dias[d] && dias(d, H) < 7 && dias(d, H) >= 0).length;
    ul.append(el("li", {},
      el("input", { type: "checkbox", checked: !!(h.dias || {})[H], "aria-label": h.nome,
        onchange: async (e) => { h.dias ??= {}; if (e.target.checked) h.dias[H] = true; else delete h.dias[H]; await salvar(); } }),
      el("span", { class: "grow" }, h.nome), el("span", { class: "chip" }, `${seq}/7 dias`)));
  }
  if (!D.habitos.length) ul.append(vazio("Nenhum hábito. Adicione os que quiser acompanhar."));
}
async function novoHabito() {
  const r = await formulario("Novo hábito", [{ nome: "nome", rotulo: "Hábito", obrigatorio: true }]);
  if (!r) return;
  E.dados.habitos.push({ id: novoId(), nome: r.nome, dias: {} }); await salvar("Hábito criado");
}
function desenharTodasTarefas(D) {
  const ul = $("#todas-tarefas"); ul.replaceChildren();
  const lista = [...D.tarefas].sort((a, b) => (a.feito - b.feito) || (a.prazo || "9").localeCompare(b.prazo || "9"));
  for (const t of lista) ul.append(linhaTarefa(t, E.hoje, true));
  if (!lista.length) ul.append(vazio("Nenhuma tarefa."));
}
function desenharAtras() {
  $("#collabs").textContent = E.collabs_md;
  $("#pastas").replaceChildren(...E.pastas.map((p) => el("li", {}, el("a", { class: "grow", href: "/ver?c=" + encodeURIComponent(p.caminho) }, p.nome), el("span", { class: "chip" }, p.caminho + "/"))));
  $("#integracoes").replaceChildren(...E.integracoes.map((i) => el("li", {},
    el("a", { class: "grow", href: "/ver?c=" + encodeURIComponent(i.arquivo) }, i.nome),
    el("span", { class: "chip" + (i.status === "conectado" ? " forte" : "") }, i.status === "conectado" ? "conectado" : "não conectado"))));
}

// ---------- eventos ----------
const DADOS = () => E.dados, HOJE = () => E.hoje, SALVAR = (m) => salvar(m);

// ---------- Muse e fila ----------
async function recadoMuse() {
  const r = await formulario("Recado do Muse", [{ nome: "texto", rotulo: "O que o Muse (Raul) decidiu ou pediu", obrigatorio: true }],
    "Vira pauta quando você rodar /muse no Claude Code. O Claude não manda mensagem para o Muse.");
  if (!r) return;
  DADOS().muse_recados ??= [];
  DADOS().muse_recados.push({ id: novoId(), data: HOJE(), texto: r.texto, processado: false });
  SALVAR("Recado guardado");
}
function desenharMuse() {
  const n = (DADOS().muse_recados || []).filter((x) => !x.processado).length;
  document.querySelector("#muse-info").textContent = n ? `${n} recado(s) do Muse esperando virar pauta (/muse no Claude Code).` : "";
}
function desenharFila() {
  const ul = document.querySelector("#fila"); ul.replaceChildren();
  const ativos = DADOS().videos.filter((v) => v.status !== "publicado")
    .sort((a, b) => STATUS_VIDEO.indexOf(a.status) - STATUS_VIDEO.indexOf(b.status) || (a.data || "9").localeCompare(b.data || "9"));
  for (const v of ativos) {
    const short = /Shorts/.test(v.canal || "") && /Lado do Mapa/.test(v.canal || "");
    ul.append(el("li", {},
      el("span", { class: "grow" }, `${v.tema} · ${v.canal}`, el("br"), el("span", { class: "sub" }, v.data ? dataBR(v.data) + " " + (v.horario || "") : "sem data")),
      el("span", { class: "chip" }, short ? "Muse" : (QUEM_ETAPA[v.status] || "?")),
      el("button", { class: "mini sec", onclick: () => editarVideo(v) }, v.status)));
  }
  if (!ativos.length) ul.append(vazio("Fila vazia. Use “Recado do Muse” ou “+ Vídeo na grade”."));
}

const ACOES = { "recado-muse": recadoMuse, "nova-tarefa": novaTarefa, "novo-video": () => editarVideo({}), "novo-compromisso": novoCompromisso,
  numeros: atualizarNumeros, "novo-gasto": novoGasto, saldo, "novo-habito": novoHabito };
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-acao]");
  if (b) return ACOES[b.dataset.acao]();
  const aba = e.target.closest("button[data-aba]");
  if (aba) {
    const aberto = aba.getAttribute("aria-pressed") === "true";
    document.querySelectorAll("[data-aba]").forEach((x) => x.setAttribute("aria-pressed", "false"));
    document.querySelectorAll(".aba").forEach((s) => (s.hidden = true));
    if (!aberto) { aba.setAttribute("aria-pressed", "true"); $("#aba-" + aba.dataset.aba).hidden = false; $("#aba-" + aba.dataset.aba).scrollIntoView({ behavior: "smooth" }); }
  }
});
carregar().catch((e) => { $("#data-hoje").textContent = "Erro ao carregar: " + e.message; });
