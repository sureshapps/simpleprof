let reelObserver;

function stopReelPlayback(page) {
  for (const frame of page.querySelectorAll(".reel-player iframe")) {
    frame.remove();
  }
}

async function loadReels(page, refresh) {
  if (page.dataset.loading || (page.dataset.loaded && !refresh)) return;
  page.dataset.loading = "true";
  const feed = page.querySelector(".reels-feed");
  try {
    const response = await fetch("/api/reels", { cache: "no-store" });
    if (!response.ok) throw Error("Could not load reels.");
    const reels = await response.json();
    if (
      !page.isConnected ||
      (page.hidden && document.querySelector("main").dataset.page !== "reels")
    )
      return;
    reelObserver?.disconnect();
    feed.replaceChildren();
    if (!reels.length) {
      const empty = document.createElement("p");
      empty.className = "reel-status";
      empty.textContent = "No reels yet.";
      feed.append(empty);
    }
    for (const [index, reel] of reels.entries()) {
      feed.append(makeReel(reel, index, reels.length));
    }
    reelObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.5) stopReelPlayback(entry.target);
        }
      },
      { root: feed, threshold: 0.5 },
    );
    for (const slide of feed.children) reelObserver.observe(slide);
    page.dataset.loaded = "true";
    feed.scrollTop = 0;
  } catch {
    const retry = document.createElement("button");
    retry.className = "reel-status";
    retry.textContent = "Could not load reels. Try again";
    retry.onclick = () => loadReels(page, true);
    feed.replaceChildren(retry);
  } finally {
    delete page.dataset.loading;
  }
}

function makeReel(reel, index, total) {
  const slide = document.createElement("section");
  slide.className = "reel-slide";
  slide.setAttribute("aria-label", `Reel ${index + 1} of ${total}`);
  const player = document.createElement("div");
  player.className = "reel-player";

  let embed;
  if (reel.provider === "YouTube")
    embed =
      "https://www.youtube-nocookie.com/embed/" +
      reel.id +
      "?autoplay=1&playsinline=1";
  if (reel.provider === "Instagram")
    embed = "https://www.instagram.com/" + reel.id + "/embed/";
  if (reel.provider === "TikTok" && reel.id)
    embed = "https://www.tiktok.com/player/v1/" + reel.id + "?autoplay=1";
  if (embed) {
    const play = document.createElement("button");
    play.className = "reel-play";
    play.textContent = "▶ Play " + reel.provider;
    play.onclick = () => {
      stopReelPlayback(slide.parentElement);
      const frame = document.createElement("iframe");
      frame.src = embed;
      frame.title = reel.provider + " video player";
      frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
      frame.allowFullscreen = true;
      player.append(frame);
    };
    player.append(play);
  }
  if (reel.provider === "YouTube") {
    const poster = document.createElement("img");
    poster.className = "reel-poster";
    poster.alt = "";
    poster.loading = index === 0 ? "eager" : "lazy";
    poster.src = "https://i.ytimg.com/vi/" + reel.id + "/hqdefault.jpg";
    poster.onerror = () => poster.remove();
    player.prepend(poster);
  }
  const actions = document.createElement("div");
  actions.className = "reel-actions";
  const external = document.createElement("a");
  external.href = reel.url;
  external.target = "_blank";
  external.rel = "noopener";
  external.textContent = "Open in " + reel.provider;
  actions.append(external);
  for (const [direction, symbol, label] of [
    [-1, "↑", "Previous reel"],
    [1, "↓", "Next reel"],
  ]) {
    const button = document.createElement("button");
    button.textContent = symbol;
    button.setAttribute("aria-label", label);
    button.disabled = index + direction < 0 || index + direction >= total;
    button.onclick = () => {
      const feed = slide.parentElement;
      const next = feed.children[index + direction];
      feed.scrollTo({
        top: next.offsetTop,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    };
    actions.append(button);
  }
  slide.append(player, actions);
  return slide;
}
