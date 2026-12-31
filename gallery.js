// One card for every game in data/games.json. A game with "versions" or a "url" opens in game.html.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const msg = document.getElementById("msg");
fetch("data/games.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(({ games }) => {
  for (const g of games) {
    const a = el("a", "card"), img = el("img"), box = el("div", "in");
    a.href = "game.html?game=" + encodeURIComponent(g.id); img.src = g.image; img.alt = "";
    box.append(el("h2", "", g.title), el("p", "", g.text));
    if (g.versions && g.versions.length > 1) box.append(el("p", "count", `첫 버전부터 최신 버전까지 ${g.versions.length}개`));
    box.append(el("span", "btn", "플레이하기")); a.append(img, box); document.getElementById("cards").append(a);
  }
  msg.hidden = games.length > 0; msg.textContent = "아직 게임이 없어요.";
}).catch(() => { msg.textContent = "게임 목록을 불러오지 못했어요. 새로고침해 주세요."; });
