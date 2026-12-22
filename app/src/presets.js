// MilkDrop presets (butterchurn-presets packs) + the user's own saved presets.
import base from "butterchurn-presets/lib/butterchurnPresets.min.js";
import extra from "butterchurn-presets/lib/butterchurnPresetsExtra.min.js";
import extra2 from "butterchurn-presets/lib/butterchurnPresetsExtra2.min.js";
import md1 from "butterchurn-presets/lib/butterchurnPresetsMD1.min.js";
import { myPresets } from "./store.js";

const get = (m) => (m.getPresets ? m.getPresets() : m.default?.getPresets ? m.default.getPresets() : m);

export const PACKS = [
  { id: "base", label: "Classic" },
  { id: "extra", label: "Extra" },
  { id: "extra2", label: "Extra II" },
  { id: "md1", label: "MilkDrop 1" },
  { id: "mine", label: "Mine" },
];

const builtIn = new Map(); // name -> { name, pack, preset }
for (const [pack, mod] of [["base", base], ["extra", extra], ["extra2", extra2], ["md1", md1]]) {
  for (const [name, preset] of Object.entries(get(mod))) if (!builtIn.has(name)) builtIn.set(name, { name, pack, preset });
}

/** All presets, built-in first then the user's (theirs win on a name clash). */
export function allPresets() {
  const out = new Map(builtIn);
  for (const [name, preset] of Object.entries(myPresets.get())) out.set(name, { name, pack: "mine", preset });
  return out;
}

/** Plain, serializable copy: butterchurn adds compiled functions to presets it loads. */
export function clonePreset(p) {
  const keep = ["baseVals", "shapes", "waves", "init_eqs_str", "frame_eqs_str", "pixel_eqs_str", "warp", "comp"];
  const o = {};
  for (const k of keep) if (p[k] !== undefined) o[k] = p[k];
  return JSON.parse(JSON.stringify(o));
}

export const shortName = (name) => name.replace(/\s+-\s+/g, " – ");
