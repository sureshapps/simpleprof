-- SQLite / Turso. Safe to rerun after editing the profile.
CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY,
    content TEXT
);

CREATE TABLE IF NOT EXISTS subscribers (
    email TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS images (
    path TEXT PRIMARY KEY,
    photo BLOB
);

-- The app reads row 1. Sample photos are served from public/.
INSERT OR IGNORE INTO profile (id, content) VALUES (1, '{
  "Profile": {
    "Brand": "BioLinkRS",
    "Name": "Sofia Lane",
    "Verified": true,
    "Portrait image": "/portrait.webp",
    "Badge": "Digital Creator",
    "Tagline": "Travel  •  Lifestyle  •  Content Creator",
    "Bio": "Sharing places, outfits and daily moments that make life more beautiful. ✨",
    "Contact button": "Work With Me",
    "Contact URL": "mailto:hello@example.com",
    "Story button": "My Story",
    "Story": "Hi, I’m Sofia! I started documenting my travels to remember the little things — a quiet café, the color of the sea, a favorite outfit. Now I share those moments here along with my guides and editing tips."
  },
  "Colors": {
    "Background": "#100e32",
    "Wave": "#6241db",
    "Glow": "#d54cff",
    "Accent": "#823afa",
    "Highlight": "#f044e0",
    "Text": "#ffffff",
    "Card": "#f3efff",
    "Ink": "#191533"
  },
  "Social links": {
    "Instagram": "https://instagram.com/",
    "TikTok": "https://www.tiktok.com/",
    "YouTube": "https://youtube.com/",
    "Pinterest": "https://pinterest.com/",
    "Spotify": "https://open.spotify.com/",
    "X": "https://x.com/"
  },
  "Feature": {
    "Label": "Featured",
    "Title": "My Travel Diaries",
    "Subtitle": "Discover my favorite places around the world.",
    "Cover image": "/greece.webp",
    "URL": "",
    "Details": "Santorini, Greece\n\nWalk the cliffside path from Fira to Imerovigli in the morning, stop for lunch overlooking the caldera, and head to Oia for the last pink light over the blue domes."
  },
  "Link 1": {
    "Title": "Outfit Looks",
    "Subtitle": "Shop my style",
    "Icon": "ShoppingBag",
    "URL": "",
    "Details": "My island essentials are a breezy linen shirt, wide-leg trousers, leather sandals and a pair of tinted sunglasses."
  },
  "Link 2": {
    "Title": "Travel Guides",
    "Subtitle": "My favorite spots",
    "Icon": "Plane",
    "URL": "",
    "Details": "My Santorini favorites\n\nOia for golden hour, Ammoudi Bay for a seaside lunch and Perissa for a slow afternoon on the black sand."
  },
  "Link 3": {
    "Title": "Photo Presets",
    "Subtitle": "Edit like me",
    "Icon": "Camera",
    "URL": "",
    "Details": "For my golden hour look, warm up the white balance, soften highlights and lift the shadows. Add a little magenta to the sky."
  },
  "Music": {
    "Label": "Now Playing",
    "Title": "Good Days",
    "Artist": "SZA",
    "Album image": "/palms.webp",
    "URL": "https://open.spotify.com/track/3YJJjQPAbDT7mGpX3WtQ9A",
    "Audio URL": ""
  },
  "Newsletter": {
    "Title": "Join My Newsletter",
    "Subtitle": "Get exclusive tips, early access and more.",
    "Button": "Subscribe"
  },
  "Gallery": {
    "First image": "/portrait.webp",
    "Second image": "/greece.webp",
    "Third image": "/coffee.webp",
    "Fourth image": "/palms.webp"
  }
}');

-- Optional test subscriber for development only
-- INSERT OR IGNORE INTO subscribers (email) VALUES ('reader@example.com');
