import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { build } from "esbuild";

const root = process.cwd();
const out = `${root}/www`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const name of ["index.html", "local-core.html", "knowledge.js", "manifest.webmanifest", "icon.svg", "sw.js"]) {
  if (existsSync(`${root}/${name}`)) {
    await cp(`${root}/${name}`, `${out}/${name}`);
  }
}
for (const dir of ["training", "assets"]) {
  if (existsSync(`${root}/${dir}`)) {
    await cp(`${root}/${dir}`, `${out}/${dir}`, { recursive: true });
  }
}

await build({
  entryPoints: ["scripts/capacitor-plugins.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["safari15"],
  outfile: `${out}/capacitor-plugins.js`,
  minify: true,
  sourcemap: false,
});

console.log("PULSE AI: web interface and native Capacitor plugin bridge copied to www/");
