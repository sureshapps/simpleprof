export function parseReelLink(value) {
  if (typeof value !== "string" || value.length > 2048) return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const [section, segment] = url.pathname.split("/").filter(Boolean);
  if (["youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
    const id =
      host === "youtu.be"
        ? section
        : section === "watch"
          ? url.searchParams.get("v")
          : ["shorts", "embed", "live"].includes(section)
            ? segment
            : "";
    if (id && /^[\w-]{11}$/.test(id))
      return {
        provider: "YouTube",
        id,
        url: "https://www.youtube.com/watch?v=" + id,
      };
  }
  if (
    host === "instagram.com" &&
    ["reel", "reels", "p"].includes(section) &&
    segment &&
    /^[\w-]{1,32}$/.test(segment)
  ) {
    const type = section === "p" ? "p" : "reel";
    return {
      provider: "Instagram",
      id: type + "/" + segment,
      url: `https://www.instagram.com/${type}/${segment}/`,
    };
  }
  if (
    host === "tiktok.com" &&
    /^\/@[\w.-]+\/video\/\d{1,25}\/?$/.test(url.pathname)
  ) {
    const id = url.pathname.split("/")[3];
    return {
      provider: "TikTok",
      id,
      url: "https://www.tiktok.com" + url.pathname,
    };
  }
  if (
    (["vm.tiktok.com", "vt.tiktok.com"].includes(host) &&
      /^\/[\w-]+\/?$/.test(url.pathname)) ||
    (host === "tiktok.com" && /^\/t\/[\w-]+\/?$/.test(url.pathname))
  ) {
    return { provider: "TikTok", id: "", url: url.origin + url.pathname };
  }
  return null;
}
