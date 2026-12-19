// Makes the GitHub Pages version in dist/: the same page, with the server
// replaced by src/browser.ts.
import { build } from "esbuild";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
await build({ entryPoints: ["src/browser.ts"], outfile: "dist/api.js", bundle: true, format: "esm", target: "es2022" });

const here = "Your data is saved on this computer.";
const page = readFileSync("dist/index.html", "utf8");
if (!page.includes(here)) throw new Error("The data note was not found in index.html.");
writeFileSync("dist/index.html", page.replace(here,
  "Your data is saved in this browser only. Nobody else can see it, and clearing your browser data deletes it."));
console.log("Built dist/");
