// Engine: butterchurn on a canvas, fed by the bridge, plus the per-frame work
// that must not go through React (color filter, art pulse, hue cycling).
import butterchurnModule from "butterchurn";
import { PcmBus, LevelSource } from "./audio.js";
import { allPresets, clonePreset } from "./presets.js";
import { settings, favorites } from "./store.js";

const butterchurn = butterchurnModule.createVisualizer ? butterchurnModule : butterchurnModule.default;

export class Engine {
  constructor() {
    const s = settings.get();
    this.canvas = document.createElement("canvas");
    this.canvas.className = "ss-canvas";
    this.bus = new PcmBus(s.audio.bridgeUrl);
    this.src = new LevelSource(this.bus);
    this.w = 800; this.h = 600;
    this.viz = butterchurn.createVisualizer(null, this.canvas, this.vizOpts(s));
    this.running = false;
    this.last = 0; this.lastDraw = 0;
    this.fps = 0; this.fpsAcc = 0; this.fpsN = 0;
    this.hueT = 0;
    this.history = [];
    this.presetName = null;
    this.presetListeners = new Set();
    this.cycleT = 0;
    this.pulseEls = new Set(); // elements that get --ss-pulse / --ss-energy
    this.unsub = settings.subscribe((n) => this.onSettings(n));
    this.prev = s;
    this.applyFilter(s, 0);
  }

  // Butterchurn draws its final pass into a (width x height) viewport, so it is
  // given the canvas size in DEVICE pixels, with pixelRatio 1.
  devSize(s) {
    const pr = (window.devicePixelRatio || 1) * s.perf.resolution;
    return [Math.max(2, Math.round(this.w * pr)), Math.max(2, Math.round(this.h * pr))];
  }

  vizOpts(s) {
    const [width, height] = this.devSize(s);
    return { width, height, pixelRatio: 1, textureRatio: 1, meshWidth: s.perf.mesh, meshHeight: Math.round(s.perf.mesh * 0.75), outputFXAA: s.perf.fxaa };
  }

  onPreset(f) { this.presetListeners.add(f); return () => this.presetListeners.delete(f); }

  onSettings(s) {
    const p = this.prev; this.prev = s;
    if (p.perf !== s.perf) this.resize(this.w, this.h, true);
    if (p.audio.bridgeUrl !== s.audio.bridgeUrl) this.bus.setUrl(s.audio.bridgeUrl);
  }

  resize(w, h, force) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (!force && w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    const s = settings.get();
    const [dw, dh] = this.devSize(s);
    this.canvas.width = dw; this.canvas.height = dh;
    this.viz.setRendererSize(dw, dh, this.vizOpts(s));
  }

  // --- presets ---------------------------------------------------------------
  pool() {
    const s = settings.get().presets;
    const favs = new Set(favorites.get());
    return [...allPresets().values()].filter((p) => s.packs[p.pack] !== false && (!s.favoritesOnly || favs.has(p.name)));
  }

  load(name, blend = settings.get().presets.blendTime, { record = true } = {}) {
    const entry = allPresets().get(name);
    if (!entry) return false;
    try { this.viz.loadPreset(clonePreset(entry.preset), blend); } catch (e) { console.error("[sarinspotify] preset failed", name, e); return false; }
    if (record && this.presetName && this.presetName !== name) { this.history.push(this.presetName); if (this.history.length > 100) this.history.shift(); }
    this.presetName = name;
    this.cycleT = 0;
    settings.set((st) => ({ ...st, presets: { ...st.presets, current: name } }));
    this.presetListeners.forEach((f) => f(name));
    return true;
  }

  /** Loads an edited preset object directly (editor live preview). */
  loadObject(obj, blend = 0) {
    this.viz.loadPreset(clonePreset(obj), blend);
  }

  random() {
    const pool = this.pool().filter((p) => p.name !== this.presetName);
    if (pool.length) this.load(pool[(Math.random() * pool.length) | 0].name);
  }

  step(dir) {
    if (dir < 0 && this.history.length) return this.load(this.history.pop(), undefined, { record: false });
    const pool = this.pool().map((p) => p.name).sort((a, b) => a.localeCompare(b));
    if (!pool.length) return;
    const i = pool.indexOf(this.presetName);
    this.load(pool[(i + (dir < 0 ? -1 : 1) + pool.length) % pool.length]);
  }

  next() { settings.get().presets.shuffle ? this.random() : this.step(1); }

  // --- loop ------------------------------------------------------------------
  start() {
    if (this.running) return;
    this.running = true;
    if (!this.presetName) {
      const cur = settings.get().presets.current;
      if (!(cur && this.load(cur, 0))) this.random();
    }
    this.last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const s = settings.get();
      const cap = s.perf.fpsCap;
      if (cap && now - this.lastDraw < 1000 / cap - 2) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now; this.lastDraw = now;
      const playing = Spicetify.Player.isPlaying?.() ?? true;
      const levels = this.src.update(s.audio.gain, s.audio.demoWhenOffline, playing, dt);
      try { this.viz.render({ audioLevels: levels }); } catch (e) { console.error("[sarinspotify] render", e); this.random(); }
      this.applyFilter(s, dt);
      const pulse = this.src.beat, energy = Math.min(1, this.src.energy * 3);
      for (const el of this.pulseEls) { el.style.setProperty("--ss-pulse", pulse.toFixed(3)); el.style.setProperty("--ss-energy", energy.toFixed(3)); }
      if (s.presets.autoCycle && playing) {
        this.cycleT += dt;
        if (this.cycleT > s.presets.cycleSeconds) this.next();
      }
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc >= 1) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  applyFilter(s, dt) {
    const c = s.color;
    this.hueT = (this.hueT + c.hueCycle * dt) % 360;
    const f = `hue-rotate(${(c.hue + this.hueT).toFixed(1)}deg) saturate(${c.saturate}) brightness(${c.brightness}) contrast(${c.contrast})${c.invert ? " invert(1)" : ""}`;
    if (f !== this._f) { this.canvas.style.filter = f; this._f = f; }
  }

  titleAnim(text) { try { this.viz.launchSongTitleAnim(text); } catch { /* ignore */ } }
}

let engine = null;
export const getEngine = () => {
  if (!engine) { engine = new Engine(); window.__sarinspotify = engine; } // DevTools handle
  return engine;
};
