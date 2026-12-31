// Shared by the home page and the game page.
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const dots = d => (d || "").replaceAll("-", ".");
const epOf = v => (v.episodes || [])[0];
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

const games = () => fetch("data/games.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => d.games.map(ready));
