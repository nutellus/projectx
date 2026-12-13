import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("bundle/" + path, "utf8");
const html = read("index.html")
  .replace(
    /<script type="module" crossorigin src="\/(.*?)"><\/script>/,
    (_, path) => '<script type="module">' + read(path) + "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="\/(.*?)">/,
    (_, path) => "<style>" + read(path) + "</style>",
  );
if (!html.includes("data:image/webp") || html.includes('="/assets/'))
  throw Error("Missing inline resources");
writeFileSync("bundle/Eldoria.html", html + "\n<!--\n" + read("FONTS.txt") + "\n-->");
