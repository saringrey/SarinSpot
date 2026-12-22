// Copies the built app into Spicetify's CustomApps folder, registers it
// (keeping every other custom app), and runs `spicetify apply`.
//   node scripts/install.mjs [--no-apply]
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = "sarinspotify";
const root = fileURLToPath(new URL("..", import.meta.url));
const bin = "spicetify";

const cfg = execFileSync(bin, ["-c"], { encoding: "utf8" }).replace(/\x1b\[[0-9;]*m/g, "").trim().split("\n").pop();
const dest = join(dirname(cfg), "CustomApps", APP);
if (!existsSync(join(root, "dist", "index.js"))) { console.error("dist/index.js missing: run npm run build"); process.exit(1); }
mkdirSync(dest, { recursive: true });
copyFileSync(join(root, "dist", "index.js"), join(dest, "index.js"));
copyFileSync(join(root, "manifest.json"), join(dest, "manifest.json"));
console.log(`[install] copied to ${dest}`);

const apps = (readFileSync(cfg, "utf8").match(/^custom_apps\s*=\s*(.*)$/m)?.[1] ?? "").split("|").map((s) => s.trim()).filter(Boolean);
if (!apps.includes(APP)) execFileSync(bin, ["config", "custom_apps", APP], { stdio: "inherit" });

if (!process.argv.includes("--no-apply")) execFileSync(bin, ["apply"], { stdio: "inherit" });
