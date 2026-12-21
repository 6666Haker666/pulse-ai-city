import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";

const root = process.cwd();
const out = `${root}/www`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of ["index.html", "local-core.html", "manifest.webmanifest", "icon.svg", "sw.js"]) {
  if (existsSync(`${root}/${name}`)) await cp(`${root}/${name}`, `${out}/${name}`);
}
for (const dir of ["training", "assets"]) {
  if (existsSync(`${root}/${dir}`)) await cp(`${root}/${dir}`, `${out}/${dir}`, { recursive: true });
}
console.log("PULSE AI: web interface copied to www/");
