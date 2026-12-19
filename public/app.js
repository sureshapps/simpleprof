const main = document.querySelector("main"),
  dialog = document.querySelector("dialog"),
  section = document.querySelector("section");
const icon = (name) =>
  lucide.createElement(lucide[name] || lucide.Link).outerHTML;
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const openBox = (html) => {
  section.innerHTML = html;
  dialog.showModal();
};
dialog.querySelector("button").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
let lastProfile,
  requestId = 0,
  playing;
async function refresh() {
  const id = ++requestId;
  try {
    const response = await fetch("/api/profile", { cache: "no-store" });
    if (!response.ok) throw Error();
    const data = await response.json();
    const serialized = JSON.stringify(data);
    if (id !== requestId || serialized === lastProfile) return;
    playing?.pause();
    render(data);
    lastProfile = serialized;
  } catch {
    if (!lastProfile && id === requestId) {
      main.innerHTML =
        '<p>Could not load the profile.</p><button class="cta">Try again</button>';
      main.querySelector("button").onclick = refresh;
    }
  }
}
function render(data) {
  for (const [key, value] of Object.entries(data.Colors))
    document.documentElement.style.setProperty("--" + key, value);
  const { Profile: p, Feature: f, Music: m, Newsletter: n, Gallery: g } = data;
  document.title = p.Name + " | " + p.Brand;
  const links = [data["Link 1"], data["Link 2"], data["Link 3"]];
  const action = (item, content, cls) =>
    item.URL
      ? `<a class="${cls}" href="${esc(item.URL)}" target="_blank" rel="noopener">${content}</a>`
      : `<button class="${cls}" data-detail="${links.indexOf(item)}">${content}</button>`;
  main.innerHTML = `
<header><strong><svg viewBox="0 0 32 36" fill="none"><path d="M6 5V21a10 10 0 1 0 11-10" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg>${esc(p.Brand)}<sup>®</sup></strong><button class="glass" id="menu" aria-label="More options">${icon("Ellipsis")}</button></header>
<div class="hero">
<div class="portrait"><img alt="${esc(p.Name)}" src="${esc(p["Portrait image"])}"><svg class="rays" viewBox="0 0 60 60"><path d="M7 32L17 5 M20 41L44 16 M28 52L55 43" stroke="#ffdc53" stroke-width="6" stroke-linecap="round"/></svg>
${p.Badge ? `<div class="badge glass">${icon("Star")}${esc(p.Badge)}</div>` : ""}</div>
<div class="intro"><h1>${esc(p.Name)} ${p.Verified ? icon("BadgeCheck") : ""}</h1>
<div class="tag">${esc(p.Tagline)}</div><p>${esc(p.Bio)}</p></div>
<div class="buttons"><a class="cta" href="${esc(p["Contact URL"])}">${icon("Mail")}${esc(p["Contact button"])}${icon("ArrowRight")}</a><button class="white" id="story">${icon("User")}${esc(p["Story button"])}</button></div>
<nav class="glass">${Object.entries(data["Social links"])
    .filter(([, url]) => url)
    .map(
      ([name, url]) =>
        `<a class="${name}" href="${esc(url)}" target="_blank" rel="noopener"><img alt="${name}" src="/${name}.svg"></a>`,
    )
    .join("")}</nav>
</div>
<div class="grid">
${action(f, `<img src="${esc(f["Cover image"])}" alt=""><small>${icon("MapPin")}${esc(f.Label)}</small><b>${esc(f.Title)}</b><span>${esc(f.Subtitle)}</span><i>${icon("Play")}</i>`, "feature")}
${links.map((l) => action(l, `${icon(l.Icon)}<span><b>${esc(l.Title)}</b>${esc(l.Subtitle)}</span>${icon("ChevronRight")}`, "white link")).join("")}
</div>
${action(m["Audio URL"] ? { URL: "" } : m, `<img src="${esc(m["Album image"])}" alt=""><span>${esc(m.Label)}<b>${esc(m.Title)}</b>${esc(m.Artist)}</span><div class="bars">${Array.from({ length: 48 }, (_, i) => `<em style="height:${12 + Math.abs(Math.sin(i * 0.39)) * 75 * (1 - i / 60)}%"></em>`).join("")}</div><i class="white">${icon("Play")}</i>`, "music glass")}
<div class="news white"><i class="cta">${icon("Mail")}</i><span><b>${esc(n.Title)}</b>${esc(n.Subtitle)}</span><button class="cta" id="subscribe">${esc(n.Button)} ${icon("ArrowRight")}</button></div>
<div class="gallery">${Object.values(g)
    .map(
      (url, i) =>
        `<button aria-label="View photo ${i + 1}"><img alt="" src="${esc(url)}"></button>`,
    )
    .join("")}</div>`;
  const on = (selector, fn) => (main.querySelector(selector).onclick = fn);
  on("#story", () =>
    openBox(`<h2>${esc(p["Story button"])}</h2><p>${esc(p.Story)}</p>`),
  );
  main.querySelectorAll(".grid button").forEach(
    (btn) =>
      (btn.onclick = () => {
        const l = links[btn.dataset.detail] || f;
        openBox(
          `${l === f ? `<img src="${esc(f["Cover image"])}" alt="">` : ""}<h2>${esc(l.Title)}</h2><p>${esc(l.Details)}</p>`,
        );
      }),
  );
  main
    .querySelectorAll(".gallery button")
    .forEach((btn) => (btn.onclick = () => openBox(btn.innerHTML)));
  on("#menu", () => {
    openBox(
      `<h2>${esc(p.Name)}</h2><button class="cta" id="copy">Copy profile link</button><a href="/admin">Edit profile</a>`,
    );
    document.querySelector("#copy").onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(location.origin + "/");
        e.target.textContent = "Link copied!";
      } catch {
        section.textContent = location.origin + "/";
      }
    };
  });
  on("#subscribe", () => {
    openBox(
      `<h2>${esc(n.Title)}</h2><form><input type="email" required placeholder="Email address" aria-label="Email address"><button class="cta">${esc(n.Button)}</button><output></output></form>`,
    );
    section.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: section.querySelector("input").value }),
        });
        if (!res.ok) throw Error();
        section.textContent = "You're subscribed!";
      } catch {
        section.querySelector("output").textContent =
          "Could not subscribe. Please try again.";
      }
    };
  });
  if (m["Audio URL"] || !m.URL) {
    const audio = new Audio();
    playing = audio;
    audio.onpause = audio.onended = () =>
      (main.querySelector(".music i").innerHTML = icon("Play"));
    on(".music", async () => {
      if (!audio.paused) return audio.pause();
      try {
        audio.src = m["Audio URL"];
        await audio.play();
        main.querySelector(".music i").innerHTML = icon("Pause");
      } catch {
        openBox("Audio unavailable.");
      }
    });
  }
}
if ("BroadcastChannel" in window) {
  const channel = new BroadcastChannel("profile");
  channel.onmessage = refresh;
}
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refresh();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
refresh();

// Also pick up edits from a separate browser or device.
setInterval(() => {
  if (!document.hidden && !dialog.open) refresh();
}, 30000);
