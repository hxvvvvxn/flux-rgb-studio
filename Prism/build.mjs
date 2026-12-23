import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const result = read("index.html")
  .replace(
    /<link rel="stylesheet" href="(\w+\.css)"\s*\/?>/g,
    (_, name) => "<style>" + read(name) + "</style>",
  )
  .replace(
    /<script src="(\w+.js)"><\/script>/g,
    (_, name) => "<script>" + read(name) + "</script>",
  );
writeFileSync(new URL("Prism.html", import.meta.url), result);
