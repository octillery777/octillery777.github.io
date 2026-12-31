// The address is explained at link() in common.js.
const Q = () => new URLSearchParams(location.search);
let game, now;

function pick() {
  const q = Q(), ep = game.episodes[q.get("ep")], id = q.get("v");
  return game.versions.find(v => v.id === id) || (ep && game.versions.find(v => v.id === ep.versions[0])) || newest(game);
}

const soonText = v => game.episodes[epOf(v)].publish_at ? `출시 예정 · ${due(game, epOf(v))} 공개` : "출시 예정";
const groupOf = v => epOf(v) || v.id;
const go = v => { if (v !== now) { history.pushState(null, "", link(game, v)); show(v); } };
function choice(cls, v, ...inside) {                       // a real link, so it can also be opened in a new tab
  const a = el("a", cls); a.href = link(game, v); a.append(...inside);
  a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(v); };
  return a;
}
const center = (box, a) => { if (a) box.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - box.getBoundingClientRect().left - box.clientWidth / 2; };

function days() {                                          // first row: one entry for every day
  const line = $("line"); line.replaceChildren(); line.hidden = game.versions.length < 2; let last;
  for (const v of game.versions) {
    if (groupOf(v) === last) continue; last = groupOf(v);
    const e = game.episodes[epOf(v)], a = choice("day", v, e ? `${e.day}일차` : v.name); a.dataset.day = last;
    if (v.locked) { a.classList.add("locked"); const t = soonText(v); a.title = t; a.setAttribute("aria-label", `${e.day}일차, ${t}`); }
    if (e?.video) { a.classList.add("aired"); a.title = "영상이 나온 날"; }
    line.append(a);
  }
}

function tabs(v) {                                         // second row: the versions of that day
  $("tabs").replaceChildren(...game.versions.filter(x => groupOf(x) === groupOf(v)).map(x => { const a = choice("ver", x, x.locked ? soonText(x) : x.name || game.title); a.dataset.v = x.id; a.setAttribute("aria-current", x === v); return a; }));
  $("date").textContent = dots(v.date) + (game.versions.length > 1 && isOpen(v) && v === newest(game) ? " · 최신" : "");
  for (const d of document.querySelectorAll(".day")) d.setAttribute("aria-current", d.dataset.day === groupOf(v));
  center($("line"), document.querySelector('.day[aria-current="true"]')); center($("tabs"), document.querySelector('.ver[aria-current="true"]'));
}

function film(v) {
  const box = $("video"), ep = game.episodes[epOf(v)], y = ep && ep.video; box.replaceChildren();
  $("film").hidden = !ep; $("about").classList.toggle("one", !ep);
  if (!ep) return;
  if (!y) { const s = el("div", "soon"); s.append(el("b", "", "영상 공개 예정"), `${ep.day}일차 영상에서 이 버전 이야기를 들려줄게요.`); box.append(s); return; }
  const b = el("button", "film"); b.type = "button"; b.setAttribute("aria-label", `영상 재생: ${y.title}`);
  if (y.thumb) { const i = el("img"); i.loading = "lazy"; i.src = y.thumb; i.alt = ""; b.append(i); }
  b.append(el("span", "go", "▶ 영상 보기"));
  b.onclick = () => {                                      // YouTube is only contacted after this click
    const d = el("div", "film"), f = el("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(y.id)}?autoplay=1&playsinline=1&rel=0`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = y.title; d.append(f); b.replaceWith(d);
  };
  const a = el("a", "ghost", "유튜브에서 보기 ↗"); a.href = `https://www.youtube.com/shorts/${encodeURIComponent(y.id)}`; a.target = "_blank"; a.rel = "noopener";
  const side = el("div"); side.append(el("p", "title", y.title), a); box.append(b, side);
}

function locked(v) {                                       // no game and no hint about it until the video is public
  const s = $("screen"), box = el("div", "soonbox"), row = el("div", "row"), n = newest(game), day = `${game.episodes[epOf(v)].day}일차`;
  s.className = "screen shut"; s.querySelector("iframe")?.remove();
  box.append(lockIcon(), el("p", "when", day), el("h2", "", soonText(v)));
  if (game.episodes[epOf(v)].publish_at) { const p = el("p", "", "열릴 때까지 "); p.append(countdown(game, epOf(v))); box.append(p, el("p", "", "시간이 되면 이 화면이 바로 게임으로 바뀌어요.")); }
  else box.append(el("p", "", "유튜브 영상이 올라가면 바로 플레이할 수 있어요."));
  if (isOpen(n)) row.append(choice("ghost", n, "지금 되는 버전 하기"));
  const y = el("a", "ghost", "유튜브 ↗"); y.href = "https://www.youtube.com/@11gamelab"; y.target = "_blank"; y.rel = "noopener"; row.append(y);
  box.append(row); s.append(box); document.title = [`${day} 출시 예정`, game.title, "일일겜랩"].join(" · "); scrollTo(0, 0);
}

function show(v) {
  now = v; const s = $("screen"); s.querySelector(".soonbox")?.remove(); fill(false);
  for (const id of ["full", "more", "about"]) $(id).hidden = !!v.locked;
  s.querySelector(".wait").hidden = !!v.locked; tabs(v);
  if (v.locked) return locked(v);
  const f = el("iframe");
  s.className = "screen " + (v.shape || "tall"); s.querySelector("iframe")?.remove();      // a new frame, so the browser's back button is not filled with game pages
  f.src = v.url; f.title = `${game.title} ${v.name || ""}`; f.allow = "autoplay; fullscreen; gamepad"; f.allowFullscreen = true; f.onload = () => f.focus({ preventScroll: true }); s.append(f);
  document.title = [v.name, game.title, "일일겜랩"].filter(Boolean).join(" · ");
  film(v);
  $("more").textContent = epOf(v) ? "▶ 이 버전의 영상과 바뀐 점 ↓" : v.changes ? "이 버전에서 바뀐 점 ↓" : "게임 소개 ↓";
  $("newsh").textContent = v.changes ? "이 버전에서 일어난 일" : "게임 소개"; $("when").textContent = [v.name, dots(v.date)].filter(Boolean).join(" · ");
  $("news").replaceChildren(...(v.changes || [game.text]).map(t => el("li", "", t)));
}

// Between the game and what is below it. Smooth, unless the visitor asked their device for less motion.
const smooth = () => ({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });
$("more").onclick = () => { $("about").focus({ preventScroll: true }); $("about").scrollIntoView({ ...smooth(), block: "start" }); };
$("up").onclick = () => { scrollTo({ top: 0, ...smooth() }); $("screen").querySelector("iframe")?.focus({ preventScroll: true }); };

let hide; const say = t => { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(hide); hide = setTimeout(() => $("toast").classList.remove("on"), 2200); };
$("copy").onclick = async () => {
  if (!now) return;
  try { await navigator.clipboard.writeText(new URL(link(game, now), location.href).href); say("이 버전의 링크를 복사했어요."); }
  catch { say("복사하지 못했어요. 주소창의 주소를 복사해 주세요."); }
};

function fill(on) { document.documentElement.classList.toggle("filled", on); }
$("full").onclick = async () => {                          // iPhones cannot put a page element in full screen, so the game fills the page there
  const s = $("screen");
  try { if (!s.requestFullscreen) throw 0; await s.requestFullscreen(); } catch { fill(true); }
};
$("exit").onclick = () => fill(false);
addEventListener("popstate", () => { const v = pick(); if (v !== now) show(v); });

games().then(G => {
  game = G.find(g => g.id === Q().get("game")) || (Q().get("game") ? null : G[0]);
  if (!game) { $("msg").textContent = "그 게임을 찾지 못했어요. 게임 목록에서 골라 주세요."; $("copy").hidden = true; return; }
  $("name").textContent = game.title; $("msg").hidden = true; $("page").hidden = false; days(); show(pick());
  watch(G, () => {                                         // a game that is being played goes on; a locked page turns into the game
    days(); if (game.versions.includes(now)) tabs(now); else show(pick());
    say("새 버전이 열렸어요.");
  });
}).catch(() => { $("msg").textContent = "게임을 불러오지 못했어요. 새로고침해 주세요."; });
