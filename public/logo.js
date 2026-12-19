function logoPath(value) {
  // Previous editors prefixed bare image filenames with https://.
  const local = value.match(
    /^(?:https:\/\/|\/)?(?:public\/)?([\w-]+\.(?:png|webp|jpe?g))\/?$/i,
  );
  return local ? "/" + local[1] : value;
}

// Both the editor and the public header must be able to decode the saved image.
async function loadProfileLogo(path) {
  path = logoPath(path);
  const image = new Image();
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.src = path;
  try {
    await image.decode();
  } catch (error) {
    if (!path.startsWith("/images/")) throw error;
    // Use the API route if the static image route failed or returned HTML.
    image.src = "/api" + path;
    await image.decode();
  }
  return image;
}
