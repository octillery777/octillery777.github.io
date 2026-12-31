// game.html?game=<game id>&ep=<episode id>[&v=<version id>]
// ep opens the first version of that episode. v is only needed for the other versions of the same episode.
const $ = id => document.getElementById(id), Q = () => new URLSearchParams(location.search);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let game, now;

const epOf = v => (v.episodes || [])[0];
const day = d => (d || "").replaceAll("-", ".");

function pick() {
  const q = Q(), ep = game.episodes[q.get("ep")], id = q.get("v");
  return game.versions.find(v => v.id === id) || (ep && game.versions.find(v => v.id === ep.versions[0])) || game.versions.find(v => v.id === game.latest) || game.versions.at(-1);
}

function link(v) {
  const q = new URLSearchParams({ game: game.id }), ep = epOf(v);
  if (ep) q.set("ep", ep);
  if (!ep || game.episodes[ep].versions[0] !== v.id) q.set("v", v.id);
  return "?" + q;
}

function timeline() {
  const line = $("line"); let group, last;
  line.hidden = game.versions.length < 2;
  for (const v of game.versions) {
    const ep = epOf(v), key = ep || v.id;
    if (key !== last) { group = el("div", "day"); group.dataset.ep = key; group.append(el("span", "", ep ? `${game.episodes[ep].day}일차` : "영상 없음"), el("div")); line.append(group); last = key; }
    const b = el("button", "ver"); b.type = "button"; b.dataset.v = v.id;
    b.append(el("b", "", v.name), el("small", "", day(v.date) + (v.id === game.latest ? " · 최신" : "")));
    b.onclick = () => { if (v !== now) { history.pushState(null, "", link(v)); show(v); } };
    group.lastChild.append(b);
  }
}

function film(v) {
  const box = $("video"), ep = game.episodes[epOf(v)], y = ep && ep.video; box.replaceChildren();
  $("film").hidden = !ep;
  if (!ep) return;
  if (!y) { const s = el("div", "soon"); s.append(el("b", "", "영상 공개 예정"), `${ep.day}일차 영상에서 이 버전 이야기를 들려줄게요.`); box.append(s); return; }
  const b = el("button", "film"); b.type = "button"; b.setAttribute("aria-label", `영상 재생: ${y.title}`);
  if (y.thumb) { const i = el("img"); i.src = y.thumb; i.alt = ""; b.append(i); }
  b.append(el("span", "play", "영상 보기"));
  b.onclick = () => {                                    // YouTube is only contacted after this click
    const d = el("div", "film"), f = el("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(y.id)}?autoplay=1&playsinline=1&rel=0`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = y.title; d.append(f); b.replaceWith(d);
  };
  const a = el("a", "btn quiet", "유튜브에서 보기"); a.href = `https://www.youtube.com/shorts/${encodeURIComponent(y.id)}`; a.target = "_blank"; a.rel = "noopener";
  box.append(b, el("p", "title", y.title), a);
}

function show(v) {
  now = v; const s = $("screen"), f = el("iframe");
  s.className = "screen " + (v.shape || "tall"); s.querySelector("iframe")?.remove();      // a new frame, so the browser's back button is not filled with game pages
  f.src = v.url; f.title = `${game.title} ${v.name || ""}`; f.allow = "autoplay; fullscreen; gamepad"; f.allowFullscreen = true; f.onload = () => f.focus({ preventScroll: true }); s.append(f);
  document.title = [v.name, game.title, "일일겜랩"].filter(Boolean).join(" · ");
  for (const b of document.querySelectorAll(".ver")) b.setAttribute("aria-current", b.dataset.v === v.id);
  for (const d of document.querySelectorAll(".day")) d.classList.toggle("on", d.dataset.ep === (epOf(v) || v.id));
  const b = document.querySelector('.ver[aria-current="true"]'), l = $("line"); if (b) l.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - l.getBoundingClientRect().left - l.clientWidth / 2;
  film(v);
  $("newsh").textContent = v.changes ? "이 버전에서 일어난 일" : "게임 소개"; $("when").textContent = [v.name, day(v.date)].filter(Boolean).join(" · ");
  $("news").replaceChildren(...(v.changes || [game.text]).map(t => el("li", "", t)));
}

const fill = on => { document.documentElement.classList.toggle("filled", on); };
$("full").onclick = async () => {                          // iPhones cannot put a page element in full screen, so the game fills the page there
  const s = $("screen");
  try { if (!s.requestFullscreen) throw 0; await s.requestFullscreen(); } catch { fill(true); }
};
$("exit").onclick = () => fill(false);
addEventListener("popstate", () => { const v = pick(); if (v !== now) show(v); });

fetch("data/games.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(({ games }) => {
  game = games.find(g => g.id === Q().get("game")) || (Q().get("game") ? null : games[0]);
  if (!game) { $("msg").textContent = "그 게임을 찾지 못했어요. 게임 목록에서 골라 주세요."; return; }
  game.episodes ||= {}; if (!game.versions?.length) game.versions = [{ id: "main", url: game.url, shape: game.shape }];
  $("name").textContent = game.title; $("msg").hidden = true; $("page").hidden = false; timeline(); show(pick());
}).catch(() => { $("msg").textContent = "게임을 불러오지 못했어요. 새로고침해 주세요."; });
