// Keeps the app and what was read on the device, so it opens at once and without a connection.
const SHELL = "oti-shell-a07df9dcc3", DATA = "oti-data", V = "5e0accebf6", FILES = ["./","logo.svg","manifest.webmanifest","assets/source-serif-4-latin-wght-italic-B-rCj6ir.woff2","assets/source-serif-4-latin-wght-normal-DMe4EKeb.woff2","assets/gentium-plus-greek-400-normal-FlMNHri1.woff2","assets/gentium-plus-greek-ext-400-normal-DOc93t8p.woff2","assets/cardo-hebrew-400-normal-XzdPOIGN.woff2","assets/index-BCSY7R8X.css","assets/atlas-CWcEl0Ke.css","assets/trail-B5BCca-o.css","assets/index-DVbj3yFG.js","assets/main-DrdaIoL1.js","assets/family-CmWXVKA6.js","assets/atlas-C6Md9NsL.js","assets/trail-DQFPHe94.js","assets/library-CAYVErRN.js","assets/bible-DL0Mrj_o.js","assets/ms-CM9yhRlh.js","assets/words-pdXDEjlD.js","assets/todaypages-FLTZAGv-.js","assets/Check-C0CVZUbk.js"], TONGUES = {"ar":"assets/ar-COZh590X.js","bg":"assets/bg-hpei1DLh.js","de":"assets/de-DwYwSpRM.js","el":"assets/el-BnjMZYRz.js","es":"assets/es-GYCVyxLV.js","fr":"assets/fr-Dz5-CzeZ.js","ka":"assets/ka-BoNxr8_V.js","pt":"assets/pt-DU16_MVa.js","ro":"assets/ro-Bj9K5P-T.js","ru":"assets/ru-DQflRi3H.js","sr":"assets/sr-vMmGvxeM.js","uk":"assets/uk-DxEzdq3V.js"};
// Without these two the app can't start. The page has just loaded them, before there was a keeper.
const START = ["core", "records"].map((f) => `d/${f}.json?v=${V}`);
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const shell = await caches.open(SHELL), had = [];
  await shell.addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
  // Whoever reads OTI in another language keeps it after an update, also without a connection.
  for (const k of await caches.keys()) if (k.startsWith("oti-shell-") && k !== SHELL) for (const r of await (await caches.open(k)).keys()) had.push(r.url);
  for (const u of new Set(had)) if (/\.woff2$/.test(u) && !(await shell.match(u))) await shell.add(u).catch(() => {});
  for (const [code, f] of Object.entries(TONGUES)) if (had.some((u) => u.includes(`/assets/${code}-`))) await shell.add(f).catch(() => {});
  const c = await caches.open(DATA);
  for (const f of START) if (!(await c.match(f))) await c.add(f);
  await self.skipWaiting();
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  // Other sites share this address, so only OTI's own stores are touched.
  for (const k of await caches.keys()) if (k.startsWith("oti-shell-") && k !== SHELL) await caches.delete(k);
  const c = await caches.open(DATA);
  for (const r of await c.keys()) if (new URL(r.url).searchParams.get("v") !== V) await c.delete(r);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url), home = new URL("./", self.registration.scope);
  if (e.request.method !== "GET" || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  if (e.request.mode === "navigate") { e.respondWith(caches.match(home.href, { cacheName: SHELL }).then((r) => r || fetch(e.request))); return; }
  const data = u.pathname.startsWith(home.pathname + "d/");
  e.respondWith((async () => {
    const had = await caches.match(e.request, { cacheName: data ? DATA : SHELL });
    if (had) return had;
    const r = await fetch(e.request);
    if (r.ok && (data ? u.searchParams.get("v") === V : u.pathname.startsWith(home.pathname + "assets/"))) { const copy = r.clone(); e.waitUntil(caches.open(data ? DATA : SHELL).then((c) => c.put(e.request, copy)).catch(() => {})); }
    return r;
  })());
});
