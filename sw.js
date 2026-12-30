// Keeps the app and what was read on the device, so it opens at once and without a connection.
const SHELL = "oti-shell-009c47518f", DATA = "oti-data", V = "5e0accebf6", FILES = ["./","logo.svg","manifest.webmanifest","assets/source-serif-4-latin-wght-italic-B-rCj6ir.woff2","assets/source-serif-4-latin-wght-normal-DMe4EKeb.woff2","assets/gentium-plus-greek-400-normal-FlMNHri1.woff2","assets/gentium-plus-greek-ext-400-normal-DOc93t8p.woff2","assets/cardo-hebrew-400-normal-XzdPOIGN.woff2","assets/index-BCSY7R8X.css","assets/atlas-CWcEl0Ke.css","assets/trail-B5BCca-o.css","assets/index-Bee6F-HZ.js","assets/main-CzUUptNm.js","assets/family-CuFYh6cp.js","assets/atlas-CYtaJFmr.js","assets/trail-CaP9aOzX.js","assets/library-CkXSKEAW.js","assets/bible-CdAQbQyu.js","assets/ms-BoRgefvU.js","assets/words-CPILX-pi.js","assets/todaypages-CI7tCTwj.js","assets/Check-BF5JIwW2.js"], TONGUES = {"ar":"assets/ar-D1jXY216.js","bg":"assets/bg-CHVmm3eU.js","de":"assets/de-KUeBSgLL.js","el":"assets/el-DfBdHMOe.js","es":"assets/es-z31MsV-0.js","fr":"assets/fr-Ktk8MBv-.js","ka":"assets/ka-BH62G9VF.js","pt":"assets/pt-CYdx1Cf0.js","ro":"assets/ro-DWSJA5Qo.js","ru":"assets/ru-TNy8e160.js","sr":"assets/sr-CeGqdoTB.js","uk":"assets/uk-ZVfZJoE-.js"};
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
