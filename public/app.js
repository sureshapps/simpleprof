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
  requestId = 0;
async function refresh() {
  const id = ++requestId;
  try {
    const response = await fetch("/api/profile", { cache: "no-store" });
    if (!response.ok) throw Error();
    const data = await response.json();
    const serialized = JSON.stringify(data);
    if (id !== requestId || serialized === lastProfile) return;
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
dialog.addEventListener("close", () => section.replaceChildren());
function render(data) {
  for (const [key, value] of Object.entries(data.Colors))
    document.documentElement.style.setProperty("--" + key, value);
  const {
    Profile: p,
    Feature: f,
    Music: m,
    Video: v,
    Newsletter: n,
    Gallery: g,
  } = data;
  document.title = p.Name + " | " + p.Brand;
  const action = (key, html, cls) => {
    const url = data[key].URL;
    return url
      ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${html}</a>`
      : `<button class="${cls}" data-detail="${key}">${html}</button>`;
  };
  const card = (id, compact = false) => {
    const key = "Link " + id,
      l = data[key];
    return action(
      key,
      `${icon(l.Icon)}<span><b>${esc(l.Title)}</b>${compact ? "" : esc(l.Subtitle)}</span>${icon("ChevronRight")}`,
      compact ? "glass shortcut" : "glass link",
    );
  };
  const verified = p.Verified ? icon("BadgeCheck") : "";
  const subscribeForm = `<form class="subscribe"><input type="email" required aria-label="Email address" placeholder="Your email address…"><button class="cta">${esc(n.Button)} ${icon("ArrowRight")}</button><output role="status"></output></form>`;
  main.innerHTML = `
 <header><strong><svg viewBox="0 0 32 36" fill="none"><defs><linearGradient id="logo" x2=".6" y2="1"><stop stop-color="var(--Glow)"/><stop offset="1" stop-color="var(--Accent)"/></linearGradient></defs><path d="M6 5V21a10 10 0 1 0 11-10" stroke="url(#logo)" stroke-width="10" stroke-linecap="round"/></svg>${esc(p.Brand)}<sup>®</sup></strong>
 <button id="share" class="glass" aria-label="Share profile">${icon("Share2")}</button>
 <button id="more" class="glass" aria-label="More options">${icon("Ellipsis")}</button></header>
 <div class="hero">
 <div class="portrait"><i></i><img src="${esc(p["Portrait image"])}" alt="${esc(p.Name)}">${verified}</div>
 <h1>${esc(p.Name)} ${verified}</h1>
 <div class="tag">${esc(p.Tagline)}</div><p>${esc(p.Bio)}</p>
 <nav aria-label="Social media">${Object.entries(data["Social links"])
   .filter(([, url]) => url)
   .map(
     ([name, url]) =>
       `<a class="${name}" href="${esc(url)}" target="_blank" rel="noopener"><img alt="${name}" src="/${name}.svg"></a>`,
   )
   .join("")}</nav></div>
 <div class="shortcuts">${[2, 1, 3, 4].map((id) => card(id, true)).join("")}</div>
 ${action("Feature", `<img src="${esc(f["Cover image"])}" alt=""><small>${icon("Star")} ${esc(f.Label)}</small><b>${esc(f.Title)}</b><span>${esc(f.Subtitle)}</span><em class="cta">${esc(f.Button)} ${icon("ArrowRight")}</em>`, "feature")}
 <div class="grid">
 <div class="links">${[5, 6, 7].map((id) => card(id)).join("")}</div>
 <button class="video" aria-label="Play ${esc(v.Title)}"><img src="${esc(v["Poster image"])}" alt=""><i>${icon("Play")}</i><small>${icon("Play")} ${esc(v.Duration)}</small></button></div>
 <div class="gallery">${Object.values(g)
   .map(
     (url, i) =>
       `<button aria-label="View photo ${i + 1}"><img alt="" src="${esc(url)}"></button>`,
   )
   .join("")}</div>
 <div class="news glass"><i class="cta">${icon("Mail")}</i><span><b>${esc(n.Title)}</b>${esc(n.Subtitle)}</span>${subscribeForm}<button id="subscribe" class="cta">${esc(n.Button)} ${icon("ArrowRight")}</button></div>`;
  const on = (selector, fn) => (main.querySelector(selector).onclick = fn);
  on("#share", async () => {
    const url = location.origin + "/";
    if (navigator.share) {
      try {
        await navigator.share({ url, title: document.title });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    openBox(
      `<h2>Share profile</h2><input readonly aria-label="Profile link" value="${esc(url)}"><button class="cta">Copy link</button>`,
    );
    section.querySelector("button").onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(url);
        e.target.textContent = "Copied!";
      } catch {
        section.querySelector("input").select();
        e.target.textContent = "Copy selected text";
      }
    };
  });
  on("#more", () => {
    openBox(`<h2>${esc(p.Name)}</h2><p>${esc(p.Badge)}</p>
 <button class="glass">${icon("User")}${esc(p["Story button"])}</button>
 ${p["Contact URL"] ? `<a class="glass" href="${esc(p["Contact URL"])}">${icon("Mail")}${esc(p["Contact button"])}</a>` : ""}
 <p>${esc(m.Label)}</p><div class="music"><img src="${esc(m["Album image"])}" alt=""><span><b>${esc(m.Title)}</b>${esc(m.Artist)}</span>${m.URL ? `<a class="cta" aria-label="Open music" target="_blank" rel="noopener" href="${esc(m.URL)}">${icon("Music")}</a>` : ""}</div>
 ${m["Audio URL"] ? `<audio controls src="${esc(m["Audio URL"])}"></audio>` : ""}`);
    section.querySelector("button").onclick = () =>
      openBox(`<h2>${esc(p["Story button"])}</h2><p>${esc(p.Story)}</p>`);
  });
  on(".video", () =>
    openBox(
      `<h2>${esc(v.Title)}</h2><video autoplay controls playsinline poster="${esc(v["Poster image"])}" src="${esc(v["Video URL"] || "/diary.mp4")}"></video>`,
    ),
  );
  main.querySelectorAll("[data-detail]").forEach(
    (btn) =>
      (btn.onclick = () => {
        const item = data[btn.dataset.detail];
        openBox(
          `${item === f ? `<img src="${esc(f["Cover image"])}" alt="">` : ""}<h2>${esc(item.Title)}</h2><p>${esc(item.Details)}</p>${item === data["Link 4"] ? subscribeForm : ""}`,
        );
      }),
  );
  main
    .querySelectorAll(".gallery button")
    .forEach((btn) => (btn.onclick = () => openBox(btn.innerHTML)));
  on("#subscribe", () => openBox(`<h2>${esc(n.Title)}</h2>${subscribeForm}`));
}
document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.matches(".subscribe")) return;
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.querySelector("input").value.trim() }),
    });
    if (!res.ok) throw Error();
    form.textContent = "You're subscribed!";
  } catch {
    button.disabled = false;
    form.querySelector("output").textContent =
      "Could not subscribe. Please try again.";
  }
});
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
