import { copyFileSync } from "node:fs";
copyFileSync("node_modules/lucide/dist/umd/lucide.min.js", "public/icons.js");
copyFileSync(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  "public/font.woff2",
);
copyFileSync(
  "node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2",
  "public/serif.woff2",
);
