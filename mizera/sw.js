// Guarda o jogo no aparelho e troca sozinho quando sai versão nova. Só cuida dos arquivos do próprio jogo.
const V = "fa839d512b", NOME = "mizera-" + V, LISTA = ["./","app.webmanifest","icone-192.png","lib/post.js?v=d74b66d2f4","lib/three.min.js?v=f34446bf87","motor.wasm?v=e5a078cbb3","ouvido_pesos.js?v=5c256e29c7","trabalho.js?v=e5a078cbb3","chars/ze.bin?v=d2925de362","chars/rita.bin?v=a8c7e201dc","chars/capi.bin?v=1d749a5f85","chars/tiao.bin?v=9f7088264a","chars/vo.bin?v=4fa420a45d","chars/cara.bin?v=c603d018a3"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(NOME).then((c) => Promise.all(LISTA.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("mizera-") && n !== NOME).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || u.origin !== location.origin || /\/(versao\.json|sala|saude|fio|ranking|equipe|numeros|sw\.js)$|\/perfil\//.test(u.pathname)) return;
  if (q.mode === "navigate") { // página sempre da internet; sem internet, a guardada
    e.respondWith((async () => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000), r = await fetch(q.url, { cache: "no-cache", signal: c.signal, credentials: "same-origin" }); clearTimeout(t); if (r.ok) { const k = await caches.open(NOME); k.put("./", r.clone()); } return r; } catch { return (await caches.match("./")) || Response.error(); } })()); return;
  }
  e.respondWith(caches.match(q).then((r) => r || fetch(q).then((x) => { if (x.ok && u.search.startsWith("?v=")) { const y = x.clone(); caches.open(NOME).then((c) => c.put(q, y)); } return x; })));
});
