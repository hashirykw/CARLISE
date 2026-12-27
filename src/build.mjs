// The live site (version 4). Run: npm run build
// Bundles the 3D scenes and scripts, then writes every page to the repository root.
import { build } from "esbuild"; import fs from "fs";
import { render, PAGES } from "./pages.mjs"; import { SITE } from "./data.mjs";
const o = { bundle: true, minify: true, target: "es2020", logLevel: "warning" };
fs.rmSync("js", { recursive: true, force: true });
await build({ ...o, entryPoints: ["hall", "bay", "range", "heal", "label", "globe"].map((s) => `src/scenes/${s}.js`), splitting: true, format: "esm", outdir: "js/3d", chunkNames: "chunk-[hash]" });
await build({ ...o, entryPoints: ["src/app.js"], format: "iife", outfile: "js/app.js" });
await build({ ...o, stdin: { contents: 'export {default} from "lenis"', resolveDir: process.cwd() }, format: "esm", outfile: "js/lenis.js" });
const css = await build({ ...o, entryPoints: ["src/v4.css"], write: false, external: ["../fonts/*", "../img/*"], target: "chrome111" }); fs.mkdirSync("css", { recursive: true }); fs.writeFileSync("css/site.css", css.outputFiles[0].text);
for (const [f, h] of render()) fs.writeFileSync("" + f, h);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.filter((p) => p.file !== "404.html").map((p) => `<url><loc>${SITE.url}/${p.file === "index.html" ? "" : p.file}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`);
