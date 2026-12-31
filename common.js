// Shared by the home page and the game page.
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const dots = d => (d || "").replaceAll("-", ".");
const epOf = v => (v.episodes || [])[0];
// "latest" comes from games.json and moves on when an episode opens by itself.
const newest = g => g.versions.find(v => v.id === g.latest) || g.versions.filter(isOpen).at(-1) || g.versions.at(-1);
const filmOf = (g, v) => g.episodes[epOf(v)]?.video;

// A locked version has no name, picture or address: its video is not public yet.
const isOpen = v => !v.locked;
const lockIcon = () => { const t = document.createElement("template"); t.innerHTML = '<svg class="lock" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'; return t.content.firstChild; };

// A game may have no versions of its own: then it is one version called "main".
function ready(g) {
  g.episodes ||= {};
  if (!g.versions?.length) g.versions = [{ id: "main", url: g.url, shape: g.shape }];
  return g;
}

// ?game=<game id>&ep=<episode id>[&v=<version id>]
// ep opens the first version of that episode. v is only needed for the other versions of the same episode.
function link(g, v) {
  const q = new URLSearchParams({ game: g.id }), ep = epOf(v);
  if (ep) q.set("ep", ep);
  if (v.id !== "main" && (!ep || g.episodes[ep].versions[0] !== v.id)) q.set("v", v.id);
  return "game.html?" + q;
}

const read = file => fetch(file, { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); });
const games = async () => { const G = (await read("data/games.json")).games.map(ready); if (G.some(g => booked(g).length)) { await askTime(); await openDue(G); } return G; };

// ---------- episodes that open by themselves at "publish_at"
// The time comes from the web server that sent this page, so a wrong clock on the visitor's device changes nothing. The device's clock is only used
// when the server's time cannot be read. The header has whole seconds and arrives a little late, so nothing ever opens too early.
let zero, asked;
const now_ = () => zero + performance.now();
async function askTime() {
  let t; try { t = Date.parse((await fetch(location.href, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(4000) })).headers.get("Date")); } catch {}
  if (t > 0) { zero = t - performance.now(); asked = true; } else if (!asked) zero = Date.now() - performance.now();
}
const booked = g => Object.keys(g.episodes).filter(ep => g.episodes[ep].publish_at);
const opensAt = (g, ep) => Date.parse(g.episodes[ep].publish_at);
const due = (g, ep) => { const m = /-(\d+)-(\d+)T(\d+:\d+)/.exec(g.episodes[ep].publish_at); return `${+m[1]}월 ${+m[2]}일 ${m[3]}`; };     // Korean time, as written
const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400); return (d ? d + "일 " : "") + [s / 3600 % 24, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, "0")).join(":"); };
const countdown = (g, ep) => { const s = el("span", "left", left(opensAt(g, ep) - now_())); s.dataset.until = opensAt(g, ep); return s; };

// Puts the versions of every episode whose time has come in the place of its locked entry. True when something opened.
async function openDue(G) {
  let done = false;
  for (const g of G) for (const ep of booked(g).filter(ep => opensAt(g, ep) <= now_()).sort((a, b) => opensAt(g, a) - opensAt(g, b))) {
    let d; try { d = await read(`data/soon/${encodeURIComponent(g.id)}/${encodeURIComponent(ep)}.json`); } catch { continue; }
    g.versions.splice(g.versions.findIndex(v => v.locked && v.id === ep), 1, ...d.versions.filter(v => !g.versions.some(o => o.id === v.id)));
    g.episodes[ep] = { day: g.episodes[ep].day, versions: d.versions.map(v => v.id), video: d.video };
    g.latest = g.versions.filter(isOpen).reduce((a, b) => (b.n || 0) > (a.n || 0) ? b : a).id; done = true;
  }
  return done;
}

// Keeps the countdowns going and calls opened() when an episode has opened.
function watch(G, opened) {
  if (!G.some(g => booked(g).length)) return;
  let busy = false, wait = 0;
  const tick = async () => {
    for (const s of document.querySelectorAll("[data-until]")) s.textContent = left(s.dataset.until - now_());
    if (busy || performance.now() < wait || !G.some(g => booked(g).some(ep => opensAt(g, ep) <= now_()))) return;
    busy = true; await askTime();
    if (await openDue(G)) opened(); else if (G.some(g => booked(g).some(ep => opensAt(g, ep) <= now_()))) wait = performance.now() + 15000;       // file not there yet: try again later
    busy = false; if (!G.some(g => booked(g).length)) clearInterval(timer);
  };
  const timer = setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) askTime().then(tick); });      // the clock may have stood still while the device slept
}
