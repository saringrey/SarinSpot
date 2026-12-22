// Dev only: hot-swap dist/index.js into Spotify's already-applied copy of the
// app (no `spicetify apply`, no restart), then reload the page if Spotify was
// started with --remote-debugging-port=9229.
import { readFileSync, writeFileSync } from "node:fs";

const X = "/Applications/Spotify.app/Contents/Resources/Apps/xpui/spicetify-routes-sarinspotify.js";
const cur = readFileSync(X, "utf8");
const start = cur.indexOf("var SarinSpotify=");
const end = cur.lastIndexOf("\n}}]);");
if (start < 0 || end < 0) { console.error("Unexpected wrapper: run `npm run install-app` once instead."); process.exit(1); }
const code = readFileSync(new URL("../dist/index.js", import.meta.url), "utf8");
writeFileSync(X, cur.slice(0, start) + code + cur.slice(end));
console.log("[dev-push] swapped", X);

try {
  const list = await (await fetch("http://127.0.0.1:9229/json/list")).json();
  const page = list.find((t) => t.type === "page" && t.url.includes("xpui"));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.send(JSON.stringify({ id: 1, method: "Page.reload", params: { ignoreCache: true } }));
  await new Promise((r) => setTimeout(r, 300));
  console.log("[dev-push] reloaded Spotify");
} catch { console.log("[dev-push] reload Spotify yourself (Cmd+R needs devtools enabled)"); }
process.exit(0);
