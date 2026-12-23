// Guarda o jogo no aparelho e troca sozinho quando sai versão nova. Só cuida dos arquivos do próprio jogo.
const V = "b79aece907", NOME = "mizera-" + V, LISTA = ["./","app.webmanifest","av/b0t.jpg","av/capi.jpg","av/cara.jpg","av/dandara.jpg","av/ferrugem.jpg","av/groove.jpg","av/lumi.jpg","av/marola.jpg","av/mcfaisca.jpg","av/metalina.jpg","av/neide.jpg","av/pancake.jpg","av/rita.jpg","av/roque.jpg","av/tiao.jpg","av/vo.jpg","av/ze.jpg","av/zecaipira.jpg","braco.webp","corpo.bin?v=f03e16d787","fundo.jpg","icone-192.png","lib/post.js?v=d74b66d2f4","lib/three.min.js?v=f34446bf87","motor.wasm?v=7023b060c4","notas-a.webp","notas-b.webp","ouvido_pesos.js?v=5c256e29c7","palco.jpg","plateia.bin?v=7c5e491828","rosto.bin?v=f1550ae93c","trabalho.js?v=7023b060c4","chars/capi.bin?v=50e1ac2549","chars/cara.bin?v=19c642249d"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(NOME).then((c) => Promise.all(LISTA.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("mizera-") && n !== NOME).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || u.origin !== location.origin || /\/(versao\.json|sala|saude|fio|ranking|equipe|numeros|sw\.js|palco\.mp4)$|\/perfil\//.test(u.pathname)) return;
  if (q.mode === "navigate") { // página sempre da internet; sem internet, a guardada
    e.respondWith((async () => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000), r = await fetch(q.url, { cache: "no-cache", signal: c.signal, credentials: "same-origin" }); clearTimeout(t); if (r.ok) { const k = await caches.open(NOME); k.put("./", r.clone()); } return r; } catch { return (await caches.match("./")) || Response.error(); } })()); return;
  }
  e.respondWith(caches.match(q).then((r) => r || fetch(q).then((x) => { if (x.ok && u.search.startsWith("?v=")) { const y = x.clone(); caches.open(NOME).then((c) => c.put(q, y)); } return x; })));
});
