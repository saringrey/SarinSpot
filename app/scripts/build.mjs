import * as esbuild from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const watch = process.argv.includes("--watch");

// Spicetify evaluates index.js and uses the top-level `render` as the page.
// React comes from Spotify itself (Spicetify.React), via src/react.js.
const options = {
  absWorkingDir: root,
  entryPoints: ["src/index.jsx"],
  outfile: "dist/index.js",
  bundle: true,
  format: "iife",
  globalName: "SarinSpotify",
  footer: { js: "var render = SarinSpotify.render;" },
  target: "es2020",
  jsx: "transform",
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  inject: ["src/react-shim.js"],
  loader: { ".css": "text" },
  minify: !watch,
  legalComments: "none",
  logLevel: "info",
};

if (watch) await (await esbuild.context(options)).watch();
else await esbuild.build(options);
