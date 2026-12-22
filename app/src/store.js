// Settings store: one object, persisted to localStorage, deep-merged over the
// defaults so new options appear for people with older saved settings.
const KEY = "sarinspotify:settings:v1";
const FAV_KEY = "sarinspotify:favorites:v1";
const MINE_KEY = "sarinspotify:mypresets:v1";

export const DEFAULTS = {
  presets: {
    current: null,
    blendTime: 2.7,
    autoCycle: true,
    cycleSeconds: 25,
    cycleOnTrackChange: true,
    favoritesOnly: false,
    shuffle: true,
    packs: { base: true, extra: true, extra2: true, md1: true, mine: true },
  },
  audio: { gain: 1.0, demoWhenOffline: true, bridgeUrl: "ws://127.0.0.1:8787/pcm" },
  perf: { resolution: 1.0, mesh: 48, fpsCap: 60, fxaa: false },
  art: {
    mode: "center", // off | center | corner | background
    size: 30, // % of the stage's short side
    opacity: 0.95,
    radius: 16,
    shadow: 0.55,
    pulse: 0.35, // beat-driven scale
    spin: 0, // degrees per second
    blend: "normal",
    corner: "bottom-left",
    bgBlur: 48,
    bgOpacity: 0.4,
    reflect: true,
    glow: 0.5,
  },
  color: {
    hue: 0,
    hueCycle: 0, // degrees per second
    saturate: 1,
    brightness: 1,
    contrast: 1,
    invert: false,
    tint: "#8b5cf6",
    tintAmount: 0,
    tintBlend: "color",
    tintFromArt: false,
    vignette: 0.35,
  },
  ui: {
    accent: "#a78bfa",
    accentFromArt: true,
    glass: 0.5,
    blur: 24,
    radius: 16,
    leftW: 320,
    rightW: 320,
    showLeft: true,
    showRight: true,
    backdrop: true,
    titleAnim: true,
    presetToast: true,
    idleHide: 3,
    scale: 1,
  },
  tabs: { library: "liked", inspector: "presets" },
};

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function merge(base, over) {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
  return out;
}

const read = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } };

function createStore(key, initial) {
  let state = initial;
  const subs = new Set();
  let saveT = 0;
  return {
    get: () => state,
    set(next) {
      state = typeof next === "function" ? next(state) : next;
      subs.forEach((f) => f(state));
      clearTimeout(saveT);
      saveT = setTimeout(() => write(key, state), 150);
    },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}

export const settings = createStore(KEY, merge(DEFAULTS, read(KEY, {})));
export const favorites = createStore(FAV_KEY, read(FAV_KEY, []));
export const myPresets = createStore(MINE_KEY, read(MINE_KEY, {}));

/** Set one value by dotted path, e.g. setPath("art.size", 40). */
export function setPath(path, value) {
  settings.set((s) => {
    const keys = path.split(".");
    const out = { ...s };
    let o = out;
    for (let i = 0; i < keys.length - 1; i++) { o[keys[i]] = { ...o[keys[i]] }; o = o[keys[i]]; }
    o[keys[keys.length - 1]] = value;
    return out;
  });
}

export const resetSettings = () => settings.set(merge(DEFAULTS, {}));
export const importSettings = (obj) => settings.set(merge(DEFAULTS, obj));

export function useStore(store) {
  const [v, setV] = React.useState(store.get());
  React.useEffect(() => store.subscribe(setV), [store]);
  return v;
}
