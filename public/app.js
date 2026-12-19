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
async function showLogo(path) {
  const fallback = main.querySelector("header strong .default-logo");
  if (!path || !fallback || fallback.dataset.loading) return;
  fallback.dataset.loading = "true";
  try {
    const image = await loadProfileLogo(path);
    fallback.replaceWith(image);
  } catch {
    // Leave the original mark visible and retry on the next profile refresh.
    delete fallback.dataset.loading;
  }
}
async function refresh() {
  const id = ++requestId;
  try {
    const response = await fetch("/api/profile", { cache: "no-store" });
    if (!response.ok) throw Error();
    const data = await response.json();
    const serialized = JSON.stringify(data);
    if (id !== requestId) return;
    if (serialized !== lastProfile) {
      render(data);
      lastProfile = serialized;
    }
    showLogo(data.Profile["Logo image"]);
  } catch {
    if (!lastProfile && id === requestId) {
      main.innerHTML =
        '<p>Could not load the profile.</p><button class="cta">Try again</button>';
      main.querySelector("button").onclick = refresh;
    }
  }
}
dialog.addEventListener("close", () => section.replaceChildren());
const pages = [
  ["personal", "Personal", "UserRound"],
  ["profession", "Work", "BriefcaseBusiness"],
  ["reels", "Reels", "Clapperboard"],
  ["social", "Social", "UsersRound"],
  ["journey", "Places", "MapPinned"],
];
const screenView = document.querySelector(".screen");
function showPage(navigating) {
  if (!main.querySelector("article")) return;
  const [slug, label] =
    pages.find(([key]) => location.pathname === "/" + key) || pages[0];
  const previousPage = main.dataset.page;
  main.dataset.page = slug;
  if (slug === "reels")
    loadReels(main.querySelector("#reels"), previousPage !== slug);
  else if (previousPage === "reels")
    stopReelPlayback(main.querySelector("#reels"));
  for (const page of main.querySelectorAll("article")) {
    page.hidden = page.id !== slug;
    if (page.hidden) page.querySelector("audio")?.pause();
  }
  for (const link of document.querySelectorAll(".tabbar a")) {
    if (link.pathname === "/" + slug) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title =
    label + " | " + main.querySelector(".hero h1").textContent.trim();
  if (navigating) {
    dialog.close();
    screenView.scrollTop = 0;
    const heading = main.querySelector("article:not([hidden]) h1");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}
window.addEventListener("popstate", () => showPage(true));
// WebKit also exposes multi-touch zoom as a gesture event.
document.addEventListener("gesturestart", (event) => event.preventDefault(), {
  passive: false,
});
document.addEventListener(
  "touchmove",
  (event) => {
    if (event.touches.length > 1) event.preventDefault();
  },
  { passive: false },
);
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

  const portrait = p["Portrait image"]?.trim() || "/avatar.webp";
  const action = (key, html, cls) => {
    const url = data[key].URL;
    return url
      ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${html}</a>`
      : `<button class="${cls}" data-detail="${key}">${html}</button>`;
  };
  const card = (id) => {
    const key = "Link " + id,
      l = data[key];
    return action(
      key,
      `${icon(l.Icon)}<span><b>${esc(l.Title)}</b>${esc(l.Subtitle)}</span>${icon("ChevronRight")}`,
      "glass link",
    );
  };
  const verified = p.Verified ? icon("BadgeCheck") : "";
  const subscribeForm = `<form class="subscribe"><input type="email" required aria-label="Email address" placeholder="Your email address…"><button class="cta">${esc(n.Button)} ${icon("ArrowRight")}</button><output role="status"></output></form>`;
  const scenery = document.querySelector(".scenery");
  const bg = p["Background image"];
  scenery.style.backgroundImage = bg
    ? "linear-gradient(#eff5ffcc,#eff5ff66),url(" + JSON.stringify(bg) + ")"
    : "";
  scenery.classList.toggle("custom", Boolean(bg));
  const contact = p["Contact URL"]
    ? `<a class="cta contact" href="${esc(p["Contact URL"])}">${icon("Mail")}${esc(p["Contact button"])}${icon("ArrowUpRight")}</a>`
    : "";
  const music = `<div class="music"><img src="${esc(m["Album image"])}" alt=""><span>${esc(m.Label)}<b>${esc(m.Title)}</b>${esc(m.Artist)}</span>${m.URL ? `<a class="cta" aria-label="Open music" target="_blank" rel="noopener" href="${esc(m.URL)}">${icon("Music")}</a>` : ""}</div>
 ${m["Audio URL"] ? `<audio controls src="${esc(m["Audio URL"])}"></audio>` : ""}`;
  const personalImages = data["Personal images"] ?? {};
  const cover = personalImages["Cover image"] || "/personal-cover.webp";
  const storyPortrait =
    personalImages["Story portrait image"] || "/story-portrait.webp";
  const storyBackground = personalImages["Story background image"];
  main.innerHTML = `
 <header><strong><img class="default-logo" src="/header-logo.webp" alt="">${esc(p.Brand)}<sup>®</sup></strong>
 <button id="share" class="glass" aria-label="Share profile">${icon("Share2")}</button>
 <button id="more" class="glass" aria-label="More options">${icon("Ellipsis")}</button></header>
 <article id="personal">
 <div class="hero">
 <div class="personal-cover" aria-hidden="true">
   <img src="${esc(cover)}" alt="" fetchpriority="high">
   <span class="flight-trail">${icon("Plane")}</span>
 </div>
 <div class="portrait"><i></i><picture><img src="${esc(portrait)}" alt="${esc(p.Name)}"></picture>${verified}</div>
 <h1>${esc(p.Name)} ${verified}</h1>
 <div class="tag">${esc(p.Tagline)}</div><p>${esc(p.Bio)}</p>
 </div>
 <div class="panel liquid-glass story-card">
 <div class="story-banner">
   <div class="story-banner-sky" aria-hidden="true">${storyBackground ? `<img src="${esc(storyBackground)}" alt="">` : ""}</div>
   <div class="story-banner-heading">
     <span>Behind the lens</span>
     <h2>${esc(p["Story button"])}</h2>
   </div>
   <img class="story-banner-portrait" src="${esc(storyPortrait)}" alt="">
   <div class="story-banner-blur" aria-hidden="true"></div>
 </div>
 <p>${esc(p.Story)}</p></div>
 ${data.Charts ? profileCharts(data.Charts) : ""}
 <div class="panel liquid-glass">${music}</div>
 </article>
 <article id="profession">
 <div class="page-title"><h1>Profession</h1></div>
 <div class="work liquid-glass"><img src="${esc(portrait)}" alt=""><div><h2>${esc(p.Name)} ${verified}</h2><p>${esc(p.Badge)}</p>${contact}</div></div>
 <div class="services">${[1, 3, 6, 4].map((id) => card(id)).join("")}</div>
 </article>
 <article id="reels">
 <h1 class="sr-only">Reels</h1>
 <div class="reels-feed" role="region" aria-label="Reels feed" tabindex="0"><p class="reel-status" role="status">Loading reels…</p></div>
 </article>
 <article id="social">
 <div class="page-title"><h1>Connect</h1></div>
 <nav class="networks" aria-label="Social media">${Object.entries(
   data["Social links"],
 )
   .filter(([, url]) => url)
   .map(
     ([name, url]) =>
       `<a class="glass" href="${esc(url)}" target="_blank" rel="noopener"><i class="${name}"><img alt="" src="/${name}.svg"></i>${name}${icon("ArrowUpRight")}</a>`,
   )
   .join("")}</nav>

 ${card(7)}
 <div class="panel liquid-glass"><h2>${esc(n.Title)}</h2><p>${esc(n.Subtitle)}</p>${subscribeForm}</div>
 </article>
 <article id="journey">
 <div class="page-title"><h1>Journey</h1></div>
 ${action("Feature", `<img src="${esc(f["Cover image"])}" alt=""><small>${icon("Star")} ${esc(f.Label)}</small><b>${esc(f.Title)}</b><span>${esc(f.Subtitle)}</span><em class="cta">${esc(f.Button)} ${icon("ArrowRight")}</em>`, "feature")}
 <div class="grid">
 <div class="links">${[2, 5].map((id) => card(id)).join("")}</div>
 <button class="video" aria-label="Play ${esc(v.Title)}"><img src="${esc(v["Poster image"])}" alt=""><i>${icon("Play")}</i><small>${icon("Play")} ${esc(v.Duration)}</small></button></div>
 <div class="gallery">${Object.values(g)
   .map(
     (url, i) =>
       `<button aria-label="View photo ${i + 1}"><img alt="" src="${esc(url)}"></button>`,
   )
   .join("")}</div>
 </article>`;
  if (portrait !== "/avatar.webp") {
    for (const img of main.querySelectorAll(".portrait img, .work img")) {
      img.addEventListener(
        "error",
        () => {
          img.src = "/avatar.webp";
        },
        { once: true },
      );
    }
  }
  const bar = document.querySelector(".tabbar");
  bar.innerHTML = pages
    .map(
      ([slug, label, glyph]) =>
        `<a href="/${slug}"><span class="tab-icon">${icon(glyph)}</span><span class="tab-label">${label}</span></a>`,
    )
    .join("");
  bar.hidden = false;
  bar.onclick = (event) => {
    const link = event.target.closest("a");
    if (
      !link ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (location.pathname !== link.pathname)
      history.pushState(null, "", link.pathname);
    showPage(true);
  };
  showPage(false);
  observeProfileCharts(main);
  enableStoryGlass(main.querySelector(".story-card"));
  enableStoryBanner(main.querySelector(".story-banner"));
  const on = (selector, fn) => (main.querySelector(selector).onclick = fn);
  on("#share", async () => {
    const url = location.origin + location.pathname;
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
 ${contact}<br>${music}`);
    section.querySelector("button").onclick = () =>
      openBox(`<h2>${esc(p["Story button"])}</h2><p>${esc(p.Story)}</p>`);
  });
  on(".video", () =>
    openBox(
      `<h2>${esc(v.Title)}</h2><video autoplay controls playsinline poster="${esc(v["Poster image"])}" src="${esc(v["Video URL"] || "/diary.mp4")}"></video>`,
    ),
  );
  function connectDetails(parent) {
    parent.querySelectorAll("[data-detail]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const item = data[btn.dataset.detail];
          openBox(
            `${item === f ? `<img src="${esc(f["Cover image"])}" alt="">` : ""}<h2>${esc(item.Title)}</h2><p>${esc(item.Details)}</p>${item === data["Link 4"] ? subscribeForm : ""}`,
          );
        }),
    );
  }
  connectDetails(main);
  function showPhoto(index) {
    const urls = Object.values(g);
    openBox(
      `<img src="${esc(urls[index])}" alt="Gallery photo ${index + 1}"><div class="photo-controls"><button aria-label="Previous photo">${icon("ChevronLeft")}</button>${index + 1} / ${urls.length}<button aria-label="Next photo">${icon("ChevronRight")}</button></div>`,
    );
    const [prev, next] = section.querySelectorAll("button");
    prev.onclick = () => showPhoto((index + urls.length - 1) % urls.length);
    next.onclick = () => showPhoto((index + 1) % urls.length);
  }
  main
    .querySelectorAll(".gallery button")
    .forEach((btn, i) => (btn.onclick = () => showPhoto(i)));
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

function enableStoryGlass(card) {
  const motion = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  const properties = ["--shine-x", "--shine-y", "--tilt-x", "--tilt-y"];
  card.addEventListener("pointermove", (event) => {
    if (!motion.matches || event.pointerType !== "mouse") return;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - left) / width));
    const y = Math.max(0, Math.min(1, (event.clientY - top) / height));
    card.style.setProperty("--shine-x", x * 100 + "%");
    card.style.setProperty("--shine-y", y * 100 + "%");
    card.style.setProperty("--tilt-x", (y - 0.5) * -8 + "deg");
    card.style.setProperty("--tilt-y", (x - 0.5) * 8 + "deg");
  });
  card.addEventListener("pointerleave", () => {
    for (const property of properties) card.style.removeProperty(property);
  });
}

const storyMotion = matchMedia("(prefers-reduced-motion: no-preference)");
const storyTouch = matchMedia("(pointer: coarse)");
let storyMotionOrigin;

function setStoryBannerPosition(banner, x, y) {
  banner.style.setProperty("--banner-x", Math.max(-1, Math.min(1, x)));
  banner.style.setProperty("--banner-y", Math.max(-1, Math.min(1, y)));
}

function enableStoryBanner(banner) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  banner.addEventListener("pointermove", (event) => {
    if (!motion.matches || event.pointerType !== "mouse") return;
    const { left, top, width, height } = banner.getBoundingClientRect();
    setStoryBannerPosition(
      banner,
      (2 * (event.clientX - left)) / width - 1,
      (2 * (event.clientY - top)) / height - 1,
    );
  });
  banner.addEventListener("pointerleave", () =>
    setStoryBannerPosition(banner, 0, 0),
  );
}

screenView.addEventListener(
  "scroll",
  () => {
    if (!storyTouch.matches || !storyMotion.matches || storyMotionOrigin)
      return;
    const banner = main.querySelector("#personal:not([hidden]) .story-banner");
    if (!banner) return;
    const { top, bottom, height } = banner.getBoundingClientRect();
    const viewport = screenView.getBoundingClientRect();
    if (bottom < viewport.top || top > viewport.bottom) return;
    const progress =
      (viewport.top + viewport.height / 2 - top - height / 2) /
      (viewport.height / 2);
    setStoryBannerPosition(banner, 0, progress);
  },
  { passive: true },
);

window.addEventListener("deviceorientation", ({ beta, gamma }) => {
  if (!storyTouch.matches || !storyMotion.matches) return;
  const banner = main.querySelector("#personal:not([hidden]) .story-banner");
  if (!banner || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  storyMotionOrigin ??= { beta, gamma };
  const pitch = (beta - storyMotionOrigin.beta) / 24;
  const roll = (gamma - storyMotionOrigin.gamma) / 24;
  const landscape = matchMedia("(orientation: landscape)").matches;
  setStoryBannerPosition(
    banner,
    landscape ? pitch : roll,
    landscape ? -roll : pitch,
  );
});
