// Dev only: copy user.css + theme.js into Spotify's applied copy (no `spicetify
// apply`), then reload Spotify if it was started with --remote-debugging-port=9229.
import { copyFileSync } from "node:fs";

const X = "/Applications/Spotify.app/Contents/Resources/Apps/xpui";
const src = new URL("./SarinSpot/", import.meta.url).pathname;
copyFileSync(src + "user.css", X + "/user.css");
copyFileSync(src + "theme.js", X + "/extensions/theme.js");
console.log("[dev-push] copied user.css + theme.js");
try {
  const list = await (await fetch("http://127.0.0.1:9229/json/list")).json();
  const page = list.find((t) => t.type === "page" && t.url.includes("xpui"));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.send(JSON.stringify({ id: 1, method: "Page.reload", params: { ignoreCache: true } }));
  await new Promise((r) => setTimeout(r, 300));
  console.log("[dev-push] reloaded Spotify");
} catch { console.log("[dev-push] restart Spotify to see changes"); }
process.exit(0);
