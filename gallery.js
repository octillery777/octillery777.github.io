// One section for every game in data/games.json: up to three cards, and all versions in a list that opens.

// The newest version, the one in the newest public video, and the next locked one or the first one. The same version never gets two cards;
// free places go to the newest of the other versions.
function picks(g) {
  const V = g.versions.filter(isOpen), next = (g.queue || []).map(ep => g.versions.find(v => v.locked && v.id === ep)).find(Boolean) || g.versions.find(v => v.locked), out = new Map(), add = (v, kind, label) => { if (v && !out.has(v.id) && out.size < 3) out.set(v.id, { v, kind, label }); };
  if (!V.length) return [{ v: next, kind: "locked", label: "출시 예정" }];
  if (V.length === 1 && !next) { add(V[0], "new", "바로 할 수 있어요"); return [...out.values()]; }
  const seen = V.filter(v => filmOf(g, v)).sort((a, b) => filmOf(g, b).date.localeCompare(filmOf(g, a).date))[0], ep = seen && g.episodes[epOf(seen)];
  add(newest(g), "new", "최신 버전");
  add(ep && V.find(v => v.id === ep.versions[0]), "aired", "영상 나온 버전");
  const first = next || (out.has(V[0].id) ? null : V[0]), room = 3 - out.size - (first ? 1 : 0);
  [...V].reverse().filter(v => !out.has(v.id) && v !== first).slice(0, room).forEach(v => add(v, "old", "이전 버전"));
  if (next) add(next, "locked", "출시 예정"); else add(first, "old", "첫 버전");
  return [...out.values()];
}

function picture(g, v) {
  if (v.locked) { const s = el("div", "shut"); s.append(lockIcon()); return s; }
  const i = el("img"); i.loading = "lazy"; i.decoding = "async"; i.alt = ""; i.width = 640; i.height = 360;
  if (v.id === "main") i.src = g.image;
  else { i.onerror = () => { i.onerror = null; i.src = g.image; }; i.src = `img/versions/${encodeURIComponent(g.id)}/${encodeURIComponent(v.id)}.jpg`; }
  return i;
}

const when = (g, v) => [g.episodes[epOf(v)] && `${g.episodes[epOf(v)].day}일차`, dots(v.date)].filter(Boolean).join(" · ");
const home = g => "game.html?game=" + encodeURIComponent(g.id);                       // without a version: always the newest one

function card(g, { v, kind, label }) {
  const a = el("a", "card " + kind), top = el("div", "shot"), box = el("div", "in");
  a.href = v === newest(g) ? home(g) : link(g, v);
  top.append(picture(g, v)); if (isOpen(v)) top.append(el("span", "go", "플레이 →"));
  if (v.locked) { box.append(el("p", "kind", label), el("h3", "", `${g.episodes[epOf(v)].day}일차`)); if (g.episodes[epOf(v)].publish_at) { const p = el("p", "when", `${due(g, epOf(v))} 공개 · `); p.append(countdown(g, epOf(v))); box.append(p); } else box.append(el("p", "when", "유튜브 영상이 올라가면 열려요")); a.append(top, box); return a; }
  box.append(el("p", "kind", (label === v.name && { new: "가장 최근", old: "가장 처음" }[kind] || label) + (kind !== "aired" && filmOf(g, v) ? " · 영상 있음" : "")), el("h3", "", v.name || g.title)); if (when(g, v)) box.append(el("p", "when", when(g, v)));
  a.append(top, box); return a;
}

function small(g, v) {
  const a = el("a", "mini"), box = el("div"); a.href = link(g, v);
  box.append(...(v.locked ? [el("b", "", "출시 예정"), el("span", "when", `${g.episodes[epOf(v)].day}일차` + (g.episodes[epOf(v)].publish_at ? ` · ${due(g, epOf(v))}` : ""))] : [el("b", "", v.name), el("span", "when", when(g, v))])); a.append(picture(g, v), box);
  if (v.locked) a.classList.add("locked"); else if (v === newest(g)) a.classList.add("new"); else if (filmOf(g, v)) a.classList.add("aired");
  return a;
}

function section(g, n) {
  const ready = g.versions.filter(isOpen).length, wait = g.versions.length - ready, s = el("section", "wrap round"), head = el("div", "head"), text = el("div"), cards = picks(g), grid = el("div", "cards n" + cards.length); s.id = g.id;
  text.append(el("h2", "", g.title), el("p", "", g.text)); head.append(el("span", "no", `게임 ${n}`), text);
  if (g.versions.length > 1 && ready) { const b = el("a", "ghost", "최신 버전 하기"); b.href = home(g); head.append(b); }
  grid.append(...cards.map(c => card(g, c))); s.append(head, grid);
  if (g.versions.length > cards.length) {
    const d = el("details", "all"), list = el("div", "minis"); list.append(...g.versions.map(v => small(g, v)));
    d.append(el("summary", "", [ready && `버전 ${ready}개`, wait && `출시 예정 ${wait}개`].filter(Boolean).join(", ") + " 모두 보기"), list); s.append(d);
  }
  return s;
}

function stats(G) {
  $("stats").replaceChildren();
  const all = G.flatMap(g => g.versions), ready = all.filter(isOpen).length;
  for (const [n, t] of [[G.length, "게임"], [ready, "버전"], [all.length - ready, "출시 예정"]]) if (n) { const d = el("div"); d.append(el("dd", "", String(n)), el("dt", "", t)); $("stats").append(d); }
}

function draw(G) {                                         // again whenever an episode opens; lists stay open
  const open = [...document.querySelectorAll("details[open]")].map(d => d.closest("section").id);
  $("games").replaceChildren(...G.map((g, i) => section(g, i + 1))); stats(G);
  for (const id of open) document.getElementById(id).querySelector("details")?.setAttribute("open", "");
}

games().then(G => {
  draw(G); watch(G, () => draw(G));
  $("jump").firstElementChild.append(...G.map((g, i) => { const a = el("a"); a.href = "#" + encodeURIComponent(g.id); a.append(el("b", "", `게임 ${i + 1}`), g.title); return a; })); $("jump").hidden = !G.length;
  $("msg").hidden = G.length > 0; $("msg").textContent = "아직 게임이 없어요.";
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
}).catch(() => { $("msg").textContent = "게임 목록을 불러오지 못했어요. 새로고침해 주세요."; });
