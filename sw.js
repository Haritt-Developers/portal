/* Project Space app worker. Made by tools/add-sw.js on every publish: do not edit the copy on the site.
   It keeps ONLY the app itself (page frame, scripts, styles, fonts, icons). Never kept: sign-in, tokens, project details, messages, bills, or anything from another address. */
const VER = "5b9369b3de", CORE = ["/_next/static/chunks/1lad86kc3v2ar.css","/_next/static/chunks/375ew831cmsq8.css","/_next/static/chunks/2z_z_327i86mo.css","/_next/static/chunks/3b2e2hlmp0878.js","/_next/static/chunks/12888yjdwpzuo.js","/_next/static/chunks/15mke504d9k4d.js","/_next/static/chunks/3xqkqqn90049a.js","/_next/static/chunks/turbopack-2lihmh2pdnr2x.js","/_next/static/chunks/12zzghlqdi8c5.js","/_next/static/chunks/1k04ng_cilwzz.js","/_next/static/chunks/3uj73p07yemkh.js","/_next/static/chunks/0e6l123at6-f-.js","/_next/static/chunks/32xsofyerymv7.js","/_next/static/chunks/01m2nf5e9zpim.js","/_next/static/chunks/0cz1d0mv5g_q7.js","/offline.html","/manifest.webmanifest","/fonts/w/inter.woff2","/fonts/w/sora.woff2","/app/logo-128.png","/logo.png","/apple-touch-icon.png"], REST = ["/fonts/w/inter-inr.woff2","/fonts/w/instrument-sans.woff2","/fonts/w/ibm-plex-mono-400.woff2","/ai-flame.png","/logo-3d.png","/favicon.png","/app/icon-192.png","/app/badge-96.png"];
const NAME = "ps-" + VER, HERE = self.location.origin;
const STATIC = /^\/(_next\/static|fonts|app)\/|^\/(logo|logo-3d|ai-flame|favicon|apple-touch-icon)\.png$/;

const keep = async (cache, path) => { const r = await fetch(path, { cache: "no-cache", credentials: "same-origin" }); if (!r.ok || r.redirected) throw new Error(path + " " + r.status); await cache.put(path, r); };
const has = async path => (await (await caches.open(NAME)).match(path, { ignoreVary: true })) || caches.match(path, { ignoreVary: true }); // this version first: a logo keeps its file name when it changes

self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  // the page and its scripts must be from the same publish: the host can serve an old page for some minutes
  const r = await fetch("/?__v=" + VER, { cache: "no-store" }), h = r.ok ? await r.clone().text() : "";
  if (!h || CORE.some(p => /\/_next\/static\/.*\.js$/.test(p) && !h.includes(p))) { await caches.delete(NAME); throw new Error("the new page is not out yet"); }
  await c.put("/", new Response(h, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  await Promise.all(CORE.map(async p => { const old = /\/_next\/static\//.test(p) && await has(p); return old ? c.put(p, old) : keep(c, p); }));
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  const mine = (await caches.keys()).filter(k => k.startsWith("ps-")), old = mine.filter(k => k !== NAME);
  await Promise.all(old.slice(0, -1).map(k => caches.delete(k))); // the last one stays for a window that is still open on it
  await self.clients.claim();
})()));

async function rest(urls) { // what the open app has loaded besides the first screen, so it also opens without internet
  const c = await caches.open(NAME), l = [...REST, ...(Array.isArray(urls) ? urls : []).filter(p => typeof p === "string" && /^\/_next\/static\/[\w.~\-/]+$/.test(p)).slice(0, 60)];
  for (const p of l) { try { if (!(await c.match(p))) { const old = await has(p); if (old) await c.put(p, old); else await keep(c, p); } } catch { /* next time */ } }
}
self.addEventListener("message", e => { const t = e.data && e.data.type; if (t === "activate") self.skipWaiting(); else if (t === "rest") e.waitUntil(rest(e.data.urls)); });

self.addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET") return;
  const u = new URL(q.url); if (u.origin !== HERE || q.headers.has("range")) return;
  if (q.mode === "navigate") {
    if (u.pathname === "/" && !u.searchParams.has("__v")) { e.respondWith((async () => { const c = await caches.open(NAME); return (await c.match("/")) || fetch(q); })()); return; }
    e.respondWith(fetch(q).catch(async () => (await caches.match("/offline.html")) || Response.error())); return;
  }
  if (STATIC.test(u.pathname)) e.respondWith((async () => {
    const hit = await has(u.pathname); if (hit) return hit;
    const r = await fetch(q); if (r.ok && r.status === 200 && r.type === "basic" && u.pathname.startsWith("/_next/static/")) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(u.pathname, copy)).catch(() => null)); }
    return r;
  })());
});

/* ---------- notifications ---------- */
const clean = (v, n) => String(v == null ? "" : v).slice(0, n);
const target = url => { try { const u = new URL(url || "/", HERE); return u.origin === HERE ? u : new URL("/", HERE); } catch { return new URL("/", HERE); } };
self.addEventListener("push", e => e.waitUntil((async () => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { /* shown with the plain words below */ }
  const ios = /iPhone|iPad|iPod/.test(self.navigator.userAgent), open = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter(c => c.visibilityState === "visible" && c.focused);
  open.forEach(c => c.postMessage({ type: "news" }));
  if (open.length && !ios) return; // the app on screen already shows it. iPhone requires one every time
  await self.registration.showNotification(clean(d.title, 90) || "Project Space", { body: clean(d.body, 180) || "There is something new in your project.", icon: "/app/icon-192.png", badge: "/app/badge-96.png", tag: clean(d.tag, 80) || undefined, renotify: !!d.tag, data: { url: target(d.url).href } });
})()));
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil((async () => {
  const u = target(e.notification.data && e.notification.data.url), all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const c = all.find(x => new URL(x.url).pathname === "/"); if (c) { try { const f = await c.focus(); (f || c).postMessage({ type: "open", p: u.searchParams.get("p") || "", go: u.searchParams.get("go") || "" }); return; } catch { /* open a new one */ } }
  await self.clients.openWindow(u.href);
})()); });
