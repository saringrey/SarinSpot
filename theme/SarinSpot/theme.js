// SarinSpot — Spicetify theme script.
// Splash screen, album-synced background + accent colors, top-bar actions
// (visualizer + settings), page transitions and the settings panel.
(function SarinSpot() {
  "use strict";
  if (window.__sarinspotTheme) return;
  window.__sarinspotTheme = true;

  const KEY = "sarinspot:theme:v1";
  // Background FX presets: every decay layer at once. "custom" = hand-tuned.
  const FX_PRESETS = {
    off:    { scan: false, scanAmt: 0.15, roll: false, grid: false, gridAmt: 0.3, dither: false, ditherAmt: 0.2, grain: 0, vignette: false, vignetteAmt: 0.5, flicker: false, glitchOnChange: false, chroma: false, hoverGlitch: false },
    subtle: { scan: true, scanAmt: 0.07, roll: false, grid: false, gridAmt: 0.25, dither: false, ditherAmt: 0.12, grain: 0.025, vignette: true, vignetteAmt: 0.38, flicker: false, glitchOnChange: true, chroma: false, hoverGlitch: false },
    decay:  { scan: true, scanAmt: 0.15, roll: true, grid: false, gridAmt: 0.25, dither: true, ditherAmt: 0.12, grain: 0.05, vignette: true, vignetteAmt: 0.5, flicker: false, glitchOnChange: true, chroma: true, hoverGlitch: true },
    max:    { scan: true, scanAmt: 0.26, roll: true, grid: true, gridAmt: 0.28, dither: true, ditherAmt: 0.22, grain: 0.08, vignette: true, vignetteAmt: 0.65, flicker: true, glitchOnChange: true, chroma: true, hoverGlitch: true },
  };
  const FX_KEYS = Object.keys(FX_PRESETS.off);
  const DEFAULTS = {
    v: 6,
    // top bar
    topH: 37, topGap: 10, topAutohide: true, topDelay: 0.8,
    // style
    design: "cyber", palette: "album", accent: "#39ff14", corners: "chamfer", chamfer: 8, hud: 0.55,
    serif: true, wordmark: true, paneTint: "neutral",
    // background FX
    fxPreset: "subtle", ...FX_PRESETS.subtle, glitchSpeed: 1,
    centerGlow: 0.55, glowAnim: true, glowSpeed: 14,
    // background
    bgMode: "album", bgBlur: 72, bgDim: 0.5, bgSat: 1.45, bgMotion: true, bgReact: false,
    // shader layer (WebGL) over the background
    shader: "none", shaderAmt: 0.55, shaderSpeed: 1, shaderScale: 0.5,
    // layout
    gap: 20, margin: 18, radius: 8, tilt: 9, persp: 1100, paneA: 0.52, paneBlur: 30, borderA: 0.09, glow: 0,
    // player
    slimPlayer: true, playerH: 44, playerArt: 32, playSize: 32, playerPadX: 10, playerW: 100, playerLift: 0, hideBadges: true,
    playerStyle: "console", playerColor: "#141417", playerTint: 0.12, playerEdge: true, playerHud: true,
    pbStyle: "accent", pbG1: "#22d3ee", pbG2: "#a855f7", pbHead: true,
    barColor: "accent", barThick: 6, barSegmented: true, seg: 5, barFlow: true, barGlint: true, barGlow: 0.5,
    // panes
    compactLib: true, libImg: 38, npvClean: false, npvCanvas: true, npvPan: true,
    // extras
    shortcuts: true, announce: false, ambientInfo: true, quickAmbient: true,
    // motion
    motion: true, speed: 1, stagger: true, lift: true, float: true, pageAnim: true, pageStyle: "scan", titleType: true, bootCrt: true,
    // splash & visualizer
    splash: true, splashMin: 1.8, splashArt: true,
    vizButton: true, vizShimmer: true, vizMode: "embedded", quickPalette: true, quickFx: true,
  };
  // v3 calmed the defaults; saves from before get those values once.
  const V3 = { gap: 20, margin: 18, radius: 8, chamfer: 8, hud: 0.55, centerGlow: 0.55, glowSpeed: 14, glow: 0, playerH: 44, playerArt: 32, barThick: 6, playerColor: "#141417", fxPreset: "subtle", ...FX_PRESETS.subtle };
  const migrate = (c) => {
    // Older saves used accentMode; map it onto the palette setting.
    if (c.accentMode && !c.palette) c.palette = c.accentMode === "custom" ? "custom" : "album"; delete c.accentMode;
    if (Object.keys(c).length && (c.v || 0) < 3) Object.assign(c, V3, { v: 3 });
    // v4: slim auto-hiding top bar, accent from the album by default.
    if (Object.keys(c).length && (c.v || 0) < 4) Object.assign(c, { palette: "album", topH: 34, topGap: 10, topAutohide: true, v: 4 });
    // v5: a slightly taller top bar.
    if (Object.keys(c).length && (c.v || 0) < 5) { if (c.topH === 34) c.topH = 37; c.v = 5; }
    // v6: calmer FX presets; saves on a named preset pick up the new values.
    if (Object.keys(c).length && (c.v || 0) < 6) { if (FX_PRESETS[c.fxPreset]) Object.assign(c, FX_PRESETS[c.fxPreset]); c.v = 6; }
    return c;
  };
  const load = () => { try { return { ...DEFAULTS, ...migrate(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return { ...DEFAULTS }; } };
  let cfg = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} };
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v; else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  // The current track. Spicetify.Player.data can stay empty when Spotify starts
  // hidden, so fall back to the player's own state.
  const track = () => window.Spicetify?.Player?.data?.item || window.Spicetify?.Platform?.PlayerAPI?._state?.item || null;
  const imgUrl = (u) => (!u ? "" : u.startsWith("spotify:image:") ? "https://i.scdn.co/image/" + u.slice(14) : u);

  // ---------------------------------------------------------------- splash --
  let splash = null, splashStart = performance.now();
  function makeSplash() {
    if (!cfg.splash) return;
    html.classList.add("ss-booting");
    const word = (w, off) => el("span", { class: "w" }, [...w].map((c, i) => el("span", { class: "l", style: `--i:${off + i}` }, c)));
    splash = el("div", { id: "sarinspot-splash" },
      el("div", { class: "sss-art" }),
      el("div", { class: "sss-blob a" }), el("div", { class: "sss-blob b" }), el("div", { class: "sss-blob c" }),
      el("div", { class: "sss-vignette" }),
      el("div", { class: "sss-center" },
        el("div", { class: "sss-ring" }, el("img", { alt: "" })),
        el("h1", {}, word("sarin", 0), word("spot", 5)),
        el("div", { class: "sss-track" }),
        el("div", { class: "sss-bar" }, el("i")),
      ),
    );
    html.appendChild(splash);
  }
  function splashTrack() {
    if (!splash || !cfg.splashArt) return;
    const m = track()?.metadata;
    if (!m) return;
    const art = imgUrl(m.image_xlarge_url || m.image_large_url || m.image_url);
    if (art) {
      const a = $(".sss-art", splash), r = $(".sss-ring img", splash);
      const pre = new Image();
      pre.onload = () => { a.style.backgroundImage = `url("${art}")`; a.classList.add("on"); r.src = art; r.classList.add("on"); };
      pre.src = art;
    }
    const t = $(".sss-track", splash);
    t.replaceChildren(el("b", {}, m.title || ""), m.artist_name ? ` — ${m.artist_name}` : "");
    t.classList.add("on");
  }
  function endSplash() {
    const finish = () => {
      html.classList.remove("ss-booting");
      if (cfg.motion) { html.classList.add("ss-enter"); setTimeout(() => html.classList.remove("ss-enter"), 2200); }
      if (!splash) return;
      splash.classList.add("out");
      setTimeout(() => { splash?.remove(); splash = null; }, 1200);
    };
    const wait = Math.max(0, cfg.splashMin * 1000 - (performance.now() - splashStart));
    setTimeout(finish, splash ? wait : 0);
  }
  makeSplash();
  // Never strand the UI behind the splash.
  setTimeout(() => { if (splash || html.classList.contains("ss-booting")) endSplash(); }, 12000);

  // ------------------------------------------------------------ background --
  let bg, layers = [], layerIdx = 0, lastArt = "";
  function makeBackground() {
    bg = el("div", { id: "sarinspot-bg" },
      el("div", { class: "ssbg-drift" }, el("div", { class: "ssbg-layer" }), el("div", { class: "ssbg-layer" })),
      el("div", { class: "ssbg-blob a" }), el("div", { class: "ssbg-blob b" }), el("div", { class: "ssbg-blob c" }),
      el("div", { class: "ssbg-dim" }), el("div", { class: "ssbg-grid" }), el("div", { class: "ssbg-dither" }), el("div", { class: "ssbg-grain" }), el("div", { class: "ssbg-vig" }));
    document.body.prepend(bg);
    // Scanlines, rolling bar and flicker sit above the UI (pointer-events: none).
    document.body.append(el("div", { id: "sarinspot-fx" }, el("div", { class: "fx-scan" }), el("div", { class: "fx-roll" }), el("div", { class: "fx-flicker" })));
    layers = [...bg.querySelectorAll(".ssbg-layer")];
  }
  function setBgArt(art) {
    if (!art || art === lastArt) return;
    lastArt = art;
    const img = new Image();
    img.onload = () => {
      const next = layers[(layerIdx + 1) % 2], cur = layers[layerIdx];
      next.style.backgroundImage = `url("${art}")`;
      requestAnimationFrame(() => { next.classList.add("on"); cur.classList.remove("on"); });
      layerIdx = (layerIdx + 1) % 2;
    };
    img.src = art;
  }

  // --------------------------------------------------------- album colors --
  const hexToRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  // Keep the accent readable on dark glass: lift dark colors toward white.
  const brighten = (rgb, min = 0.58) => { let c = rgb.slice(); for (let i = 0; i < 12 && lum(c) < min; i++) c = c.map((v) => Math.round(v + (255 - v) * 0.18)); return c; };
  // RGB <-> HSL, for picking and normalizing the album accent.
  const toHsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6; }
    return [h, s, l];
  };
  const fromHsl = ([h, s, l]) => {
    if (!s) return [l, l, l].map((v) => Math.round(v * 255));
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
  };
  // The most colorful swatch of the cover (saturation, weighted toward mid
  // lightness), brought to a readable lightness without washing it out.
  // Returns [accent, deep] or null. Gray covers give a soft neutral.
  const colorfulness = ([, s, l]) => s * (1 - Math.abs(l - 0.5) * 1.6);
  function normalize([h, s, l]) {
    if (s < 0.18) return [fromHsl([h, s, 0.8]), fromHsl([h, s, 0.16])];
    return [fromHsl([h, Math.max(s, 0.62), Math.min(0.68, Math.max(0.58, l))]), fromHsl([h, Math.min(s, 0.7), 0.2])];
  }
  function albumAccent(p) {
    const c = [p.VIBRANT, p.LIGHT_VIBRANT, p.DARK_VIBRANT, p.PROMINENT, p.DESATURATED, p.VIBRANT_NON_ALARMING].map(hexToRgb).filter(Boolean).map(toHsl);
    return c.length ? normalize(c.sort((a, b) => colorfulness(b) - colorfulness(a))[0]) : null;
  }
  // Fallback when Spicetify's color extractor returns nothing: read the cover's
  // pixels, bucket them by hue weighted by colorfulness, take the heaviest hue.
  const coverCache = new Map();
  function coverAccent(url) {
    if (!url) return Promise.resolve(null);
    if (coverCache.has(url)) return Promise.resolve(coverCache.get(url));
    return new Promise((done) => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onerror = () => done(null);
      img.onload = () => {
        try {
          const N = 40, cv = document.createElement("canvas"); cv.width = cv.height = N;
          const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, N, N);
          const d = cx.getImageData(0, 0, N, N).data, B = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
          let gr = [0, 0, 0, 0];
          for (let i = 0; i < d.length; i += 4) {
            const rgb = [d[i], d[i + 1], d[i + 2]], hsl = toHsl(rgb), w = colorfulness(hsl);
            gr = [gr[0] + rgb[0], gr[1] + rgb[1], gr[2] + rgb[2], gr[3] + 1];
            if (w < 0.12) continue;
            const b = B[Math.floor(hsl[0] * 24) % 24]; b[0] += rgb[0] * w; b[1] += rgb[1] * w; b[2] += rgb[2] * w; b[3] += w;
          }
          const best = B.sort((a, b) => b[3] - a[3])[0];
          const rgb = best[3] > N * N * 0.01 ? best.slice(0, 3).map((v) => v / best[3]) : gr.slice(0, 3).map((v) => v / gr[3]);
          const out = normalize(toHsl(rgb));
          coverCache.set(url, out); done(out);
        } catch { done(null); }
      };
      img.src = url;
    });
  }
  let palette = null, albumCols = null;
  async function updatePalette(uri) {
    try { palette = uri ? await Spicetify.colorExtractor(uri) : null; } catch { palette = null; }
    albumCols = palette ? albumAccent(palette) : null;
    if (!albumCols) {
      const m = track()?.metadata;
      albumCols = await coverAccent(imgUrl(m?.image_url || m?.image_large_url || m?.image_xlarge_url));
    }
    applyColors();
  }
  // Fixed palettes: [accent, deep, counter-accent].
  const PALETTES = {
    toxic: ["#39ff14", "#06260a", "#ff00e5"], bloodmoon: ["#ff2a4d", "#2a0008", "#ff7a1a"], ice: ["#22e5ff", "#061a3a", "#8b5cff"],
    vapor: ["#ff71ce", "#2b1055", "#01cdfe"], decay: ["#c6ff3b", "#1a1f05", "#ff2bd6"], cyberdeath: ["#e8e8e8", "#120000", "#ff0033"],
    gold: ["#ffd23f", "#2a1d00", "#ff5e3a"], mono: ["#e6e6e6", "#141414", "#8a8a8a"],
  };
  function applyColors() {
    let a1, a2, a3;
    if (PALETTES[cfg.palette]) {
      [a1, a2, a3] = PALETTES[cfg.palette].map(hexToRgb);
    } else if (cfg.palette === "album") {
      [a1, a2] = albumCols || [[196, 181, 253], [46, 16, 101]];
      a3 = a1;
    } else {
      a1 = hexToRgb(cfg.accent) || [196, 181, 253];
      a2 = a1.map((v) => Math.round(v * 0.35));
      a3 = [a1[2], a1[0], a1[1]];
    }
    const s = html.style;
    s.setProperty("--ss-accent", `rgb(${a1})`);
    s.setProperty("--ss-accent-rgb", a1.join(", "));
    s.setProperty("--ss-accent2-rgb", a2.join(", "));
    s.setProperty("--ss-accent3-rgb", a3.join(", "));
    // Spotify's own accent (buttons, active rows, toggles).
    const hex = "#" + a1.map((v) => v.toString(16).padStart(2, "0")).join("");
    s.setProperty("--spice-button", hex); s.setProperty("--spice-rgb-button", a1.join(","));
    s.setProperty("--spice-button-active", hex); s.setProperty("--spice-rgb-button-active", a1.join(","));
    const tint = cfg.paneTint === "album" ? a2.map((v) => Math.round(v * 0.45)) : cfg.paneTint === "black" ? [4, 4, 6] : [14, 12, 20];
    s.setProperty("--ss-pane-rgb", tint.join(", "));
    glTarget = [...a1, ...a2].map((v) => v / 255);
  }

  // ------------------------------------------------------- apply settings --
  function applyConfig() {
    const s = html.style;
    const px = (k, v) => s.setProperty(k, v + "px");
    px("--ss-gap", cfg.gap); px("--ss-margin", cfg.margin); px("--ss-radius", cfg.radius);
    px("--ss-pane-blur", cfg.paneBlur); px("--ss-bg-blur", cfg.bgBlur);
    s.setProperty("--ss-tilt", cfg.tilt + "deg"); px("--ss-persp", cfg.persp);
    px("--ss-chamfer", cfg.chamfer); s.setProperty("--ss-hud", cfg.hud);
    s.setProperty("--ss-scan", cfg.scanAmt); s.setProperty("--ss-grid", cfg.gridAmt); s.setProperty("--ss-dither", cfg.ditherAmt); s.setProperty("--ss-glitch", cfg.glitchSpeed);
    s.setProperty("--ss-center-glow", cfg.centerGlow); s.setProperty("--ss-glow-speed", cfg.glowSpeed + "s");
    px("--ss-player-h", cfg.playerH); px("--ss-player-art", cfg.playerArt); px("--ss-bar-thick", cfg.barThick); px("--ss-seg", cfg.seg); px("--ss-lib-img", cfg.libImg);
    px("--ss-bar-h", cfg.topH); px("--ss-ctl", cfg.topH - 4); px("--ss-top-gap", cfg.topGap);
    px("--ss-play-size", cfg.playSize); px("--ss-player-padx", cfg.playerPadX); px("--ss-player-lift", cfg.playerLift);
    s.setProperty("--ss-player-w", cfg.playerW + "%"); s.setProperty("--ss-player-bg", cfg.playerColor); s.setProperty("--ss-player-tint", cfg.playerTint);
    s.setProperty("--ss-bar-glow", cfg.barGlow); s.setProperty("--ss-vignette", cfg.vignetteAmt);
    s.setProperty("--ss-pane-a", cfg.paneA); s.setProperty("--ss-border-a", cfg.borderA); s.setProperty("--ss-glow", cfg.glow);
    s.setProperty("--ss-bg-dim", cfg.bgDim); s.setProperty("--ss-bg-sat", cfg.bgSat); s.setProperty("--ss-grain", cfg.grain);
    s.setProperty("--ss-speed", cfg.speed);
    const cls = html.classList;
    cls.remove("ss-player-console", "ss-player-accent", "ss-player-glass"); cls.add("ss-player-" + cfg.playerStyle);
    cls.toggle("ss-top-autohide", cfg.topAutohide); if (!cfg.topAutohide) cls.remove("ss-top-show");
    if (window.Spicetify?.Platform) windowButtons();
    cls.toggle("ss-player-edge", cfg.playerEdge); cls.toggle("ss-player-art-off", !cfg.playerArt); cls.toggle("ss-player-hud", cfg.playerHud);
    cls.toggle("ss-bar-white", cfg.barColor === "white"); cls.toggle("ss-bar-flow", cfg.barFlow && cfg.motion); cls.toggle("ss-bar-glint", cfg.barGlint && cfg.motion);
    cls.toggle("ss-fx-roll", cfg.roll); cls.toggle("ss-fx-vignette", cfg.vignette); cls.toggle("ss-fx-flicker", cfg.flicker && cfg.motion);
    cls.toggle("ss-chroma", cfg.chroma); cls.toggle("ss-hover-glitch", cfg.hoverGlitch);
    cls.toggle("ss-viz-shimmer", cfg.vizShimmer && cfg.motion); cls.toggle("ss-title-type", cfg.titleType && cfg.motion); cls.toggle("ss-crt", cfg.bootCrt);
    // progress bar style
    for (const n of PB_STYLES) cls.toggle("ss-pb-" + n, cfg.pbStyle === n);
    cls.toggle("ss-pbx", cfg.pbStyle !== "accent"); cls.toggle("ss-pb-nohead", !cfg.pbHead);
    s.setProperty("--ss-pb-g1", cfg.pbG1); s.setProperty("--ss-pb-g2", cfg.pbG2);
    // right pane, extras
    cls.toggle("ss-npv-canvas", cfg.npvCanvas); cls.toggle("ss-npv-pan", cfg.npvPan && cfg.motion);
    const qa = $(".sarinspot-actions .qamb"); if (qa) qa.style.display = cfg.quickAmbient ? "" : "none";
    cls.remove("ss-bg-album", "ss-bg-aurora", "ss-bg-solid"); cls.add("ss-bg-" + cfg.bgMode);
    cls.toggle("ss-bg-static", !cfg.bgMotion || !cfg.motion);
    cls.toggle("ss-serif", cfg.serif && cfg.design !== "cyber");
    cls.toggle("ss-cyber", cfg.design === "cyber");
    cls.toggle("ss-corners-round", cfg.corners === "round");
    cls.toggle("ss-fx-scan", cfg.scan); cls.toggle("ss-fx-grid", cfg.grid); cls.toggle("ss-fx-dither", cfg.dither);
    cls.toggle("ss-glow-static", !cfg.glowAnim || !cfg.motion);
    cls.toggle("ss-slim-player", cfg.slimPlayer); cls.toggle("ss-hide-badges", cfg.hideBadges);
    cls.toggle("ss-bar-segmented", cfg.barSegmented);
    cls.toggle("ss-compact-lib", cfg.compactLib); cls.toggle("ss-npv-clean", cfg.npvClean);
    cls.toggle("ss-tilt-off", !cfg.tilt);
    cls.toggle("ss-no-wordmark", !cfg.wordmark);
    cls.toggle("ss-motion-off", !cfg.motion);
    cls.toggle("ss-stagger", cfg.motion && cfg.stagger);
    cls.toggle("ss-lift", cfg.motion && cfg.lift);
    cls.toggle("ss-float", cfg.motion && cfg.float);
    html.dataset.sarinspotViz = cfg.vizMode;
    applyColors();
    react(cfg.bgReact);
    if (bg) shaderApply();
    const a = $(".sarinspot-actions .ss-viz-wrap"); if (a) a.style.display = cfg.vizButton ? "" : "none";
    const qp = $(".sarinspot-actions .qpal"); if (qp) qp.style.display = cfg.quickPalette ? "" : "none";
    const qf = $(".sarinspot-actions .qfx"); if (qf) { qf.style.display = cfg.quickFx ? "" : "none"; qf.classList.toggle("on", cfg.fxPreset !== "off"); }
    document.querySelectorAll(".ssx-fxp button").forEach((b) => b.classList.toggle("on", b.dataset.v === cfg.fxPreset));
  }

  // -------------------------------------------- music-reactive background --
  // Uses the local audio bridge (ws://127.0.0.1:8787/pcm) when enabled.
  let ws = null, energy = 0, raf = 0, wsTimer = 0, level = 0;
  function react(on) {
    if (!on) { clearTimeout(wsTimer); ws?.close(); ws = null; cancelAnimationFrame(raf); raf = 0; html.style.setProperty("--ss-energy", 0); return; }
    if (ws) return;
    const connect = () => {
      if (!cfg.bgReact) return;
      ws = new WebSocket("ws://127.0.0.1:8787/pcm"); ws.binaryType = "arraybuffer";
      ws.onmessage = (e) => {
        if (typeof e.data === "string") return;
        const u = new Uint8Array(e.data); let sum = 0;
        for (let i = 0; i < 1024; i++) { const v = (u[i] + u[i + 1024] - 256) / 256; sum += v * v; }
        level = Math.min(1, Math.sqrt(sum / 1024) * 2.4);
      };
      ws.onclose = () => { ws = null; if (cfg.bgReact) wsTimer = setTimeout(connect, 3000); };
    };
    connect();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      energy += (level - energy) * (level > energy ? 0.35 : 0.06);
      html.style.setProperty("--ss-energy", energy.toFixed(3));
    };
    tick();
  }

  // ------------------------------------------------------- top-bar actions --
  // Built with DOM calls: Spotify enforces Trusted Types, so no innerHTML.
  const SVG = "http://www.w3.org/2000/svg";
  function svgIcon(parts) {
    const s = document.createElementNS(SVG, "svg");
    for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" })) s.setAttribute(k, v);
    for (const [tag, attrs] of parts) { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); s.append(n); }
    return s;
  }
  const ICON = {
    hex: () => svgIcon([["path", { d: "M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" }], ["path", { d: "M12 8l3.5 2v4L12 16l-3.5-2v-4z" }]]),
    amb: () => svgIcon([["path", { d: "M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" }], ["circle", { cx: "12", cy: "12", r: "2.6" }]]),
    fx: () => svgIcon([["path", { d: "M3 6h18M3 10h18M3 14h18M3 18h18", "stroke-opacity": ".55" }], ["path", { d: "M7 4l-2 16M17 4l2 16" }]]),
    gear: () => svgIcon([["path", { d: "M4 7h10M18 7h2M4 17h4M12 17h8" }], ["circle", { cx: "16", cy: "7", r: "2.2" }], ["circle", { cx: "10", cy: "17", r: "2.2" }]]),
  };
  const vizRoute = "/sarinspotify";
  let returnTo = "/";
  const onViz = () => (Spicetify.Platform?.History?.location?.pathname || "").startsWith(vizRoute);
  function toggleViz() {
    const H = Spicetify.Platform.History;
    if (onViz()) H.push(returnTo || "/");
    else { returnTo = H.location.pathname + (H.location.search || ""); H.push(vizRoute); }
  }
  function mountActions() {
    const section = $(".main-globalNav-searchSection .main-globalNav-searchContainer") || $(".main-globalNav-searchContainer");
    if (!section || $(".sarinspot-actions", section)) return;
    const vizBtn = el("button", { class: "sarinspot-btn viz", "aria-label": "Toggle Sarin visualizer", title: "Sarin visualizer", onclick: toggleViz },
      el("span", { class: "ss-bars" }, el("i"), el("i"), el("i"), el("i")), el("span", { class: "lbl" }, "Visualize"));
    const setBtn = el("button", { class: "sarinspot-btn settings", "data-tip": "Theme settings", "aria-label": "SarinSpot settings", onclick: openSettings }, ICON.gear());
    // Quick buttons: cycle palettes, toggle the digital-decay effects.
    const palBtn = el("button", { class: "sarinspot-btn quick qpal", "data-tip": "Next accent", "aria-label": "Cycle color palette", onclick: cyclePalette }, ICON.hex());
    const fxBtn = el("button", { class: "sarinspot-btn quick qfx", "data-tip": "Background FX", "aria-label": "Cycle background effects", onclick: cycleFx }, ICON.fx());
    // The wrapper carries the Visualize button's outer glow (the button itself is clipped).
    const ambBtn = el("button", { class: "sarinspot-btn quick qamb", "data-tip": "Ambient mode", "aria-label": "Ambient mode", onclick: () => ambient(true) }, ICON.amb());
    const wrap = el("div", { class: "sarinspot-actions" }, el("span", { class: "ss-viz-wrap" }, vizBtn), palBtn, fxBtn, ambBtn, setBtn);
    ambBtn.style.display = cfg.quickAmbient ? "" : "none";
    palBtn.style.display = cfg.quickPalette ? "" : "none";
    fxBtn.style.display = cfg.quickFx ? "" : "none";
    fxBtn.classList.toggle("on", cfg.fxPreset !== "off");
    const input = $(".main-globalNav-searchInputSection", section);
    if (input) input.after(wrap); else section.append(wrap);
    vizBtn.parentElement.style.display = cfg.vizButton ? "" : "none";
    syncVizBtn();
  }
  const PAL_ORDER = ["album", "toxic", "bloodmoon", "ice", "vapor", "decay", "cyberdeath", "gold", "mono"];
  function cyclePalette() {
    const i = PAL_ORDER.indexOf(cfg.palette);
    set("palette", PAL_ORDER[(i + 1) % PAL_ORDER.length]);
    glitch();
    toast("ACCENT // " + cfg.palette.toUpperCase());
  }
  function setFxPreset(name) {
    if (FX_PRESETS[name]) Object.assign(cfg, FX_PRESETS[name]);
    cfg.fxPreset = name; save(); applyConfig();
  }
  const FX_ORDER = ["off", "subtle", "decay", "max"];
  function cycleFx() {
    setFxPreset(FX_ORDER[(FX_ORDER.indexOf(cfg.fxPreset) + 1) % FX_ORDER.length]);
    glitch();
    toast("BACKGROUND FX // " + cfg.fxPreset.toUpperCase());
  }
  function glitch() {
    if (!cfg.motion) return;
    html.classList.remove("ss-glitching"); void html.offsetWidth; html.classList.add("ss-glitching");
    setTimeout(() => html.classList.remove("ss-glitching"), 520);
  }
  let toastT = 0;
  function toast(text) {
    let t = $("#sarinspot-toast");
    if (!t) { t = el("div", { id: "sarinspot-toast" }); document.body.append(t); }
    t.classList.remove("on"); void t.offsetWidth; t.classList.add("on");
    // Typed out like a terminal line.
    clearInterval(t._type); let i = 0;
    if (cfg.motion) { t.textContent = ""; t._type = setInterval(() => { t.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t._type); }, 18); }
    else t.textContent = text;
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1800);
  }
  function mountWordmark() {
    // Sits right after the back/forward buttons, before the custom-app icons.
    const btns = $(".main-globalNav-historyButtons");
    if (!btns || $(".sarinspot-wordmark")) return;
    btns.after(el("div", { class: "sarinspot-wordmark", title: "SarinSpot" }, el("span", { class: "ss-mark" }), el("span", { class: "ss-word" }, "sarin", el("b", {}, " spot"))));
  }
  function syncVizBtn() { $(".sarinspot-actions .viz")?.classList.toggle("on", onViz()); }

  // ------------------------------------------------------------- settings --
  // Declarative schema: every control is one line, rendering and search are generic.
  const pct = (v) => Math.round(v * 100) + "%";
  const S = (k, label, min, max, step, unit = "", fmt, hint) => ({ t: "slider", k, label, min, max, step, unit, fmt, hint });
  const T = (k, label, hint) => ({ t: "toggle", k, label, hint });
  const G = (k, label, opts, hint) => ({ t: "seg", k, label, opts, hint });
  const C = (k, label, hint, swatches) => ({ t: "color", k, label, hint, swatches });
  const SCHEMA = [
    { id: "style", ic: "◆", label: "Style", groups: [
      { title: "Looks", custom: "looks" },
      { title: "Design language", items: [
        G("design", "Language", [["cyber", "Terminal"], ["glass", "Glass"]], "Terminal: notched corners, mono labels, one accent"),
        G("corners", "Corners", [["chamfer", "Notched"], ["round", "Round"]]),
        S("chamfer", "Notch size", 0, 20, 1, "px"),
        S("hud", "Corner brackets", 0, 1, 0.05, "", pct, "The L-marks on each pane"),
        T("serif", "Serif titles (Glass)", "Glass language only"),
        T("wordmark", "Wordmark", "“sarin spot” in the top bar"),
      ]},
      { title: "Color", items: [
        G("palette", "Accent", [["album", "Album"], ["toxic", "Toxic"], ["bloodmoon", "Bloodmoon"], ["ice", "Ice"], ["vapor", "Vapor"], ["decay", "Decay"], ["cyberdeath", "Cyberdeath"], ["gold", "Gold"], ["mono", "Mono"], ["custom", "Custom"]], "One accent color; Album follows the current cover"),
        C("accent", "Custom accent", "Picking one switches the accent to Custom", "album"),
        G("paneTint", "Pane tint", [["neutral", "Neutral"], ["album", "Deep"], ["black", "Black"]]),
      ]},
    ]},
    { id: "bg", ic: "◎", label: "Background", groups: [
      { title: "Source", items: [
        G("bgMode", "Source", [["album", "Album art"], ["aurora", "Aurora"], ["solid", "Solid"]]),
        S("bgBlur", "Blur", 0, 160, 1, "px"), S("bgDim", "Dim", 0, 0.95, 0.01, "", pct), S("bgSat", "Saturation", 0, 3, 0.05, "×"),
        T("bgMotion", "Drift", "Slow Ken Burns motion"),
        T("bgReact", "React to music", "Pulses with Spotify's audio via the local audio bridge"),
      ]},
      { title: "Shader", custom: "shader" },
      { title: "", items: [
        S("shaderAmt", "Shader strength", 0, 1, 0.05, "", pct), S("shaderSpeed", "Shader speed", 0, 3, 0.05, "×"),
        S("shaderScale", "Shader resolution", 0.25, 1, 0.05, "", pct, "Lower is lighter on the GPU"),
      ]},
    ]},
    { id: "fx", ic: "▓", label: "Background FX", groups: [
      { title: "Preset", custom: "fx" },
      { title: "Layers", items: [
        T("scan", "Scanlines", "Fine CRT lines over everything"), S("scanAmt", "Scanline strength", 0, 1, 0.05, "", pct),
        T("roll", "Rolling scan bar", "A soft band that sweeps down the screen"),
        T("grid", "Grid floor", "Retro horizon grid behind the panes"), S("gridAmt", "Grid strength", 0, 1, 0.05, "", pct),
        T("dither", "Dither", "Pixel dither over the background"), S("ditherAmt", "Dither strength", 0, 1, 0.05, "", pct),
        S("grain", "Film grain", 0, 0.3, 0.01, "", pct),
        T("vignette", "Vignette", "Darkens the window edges"), S("vignetteAmt", "Vignette strength", 0, 1, 0.05, "", pct),
        T("flicker", "CRT flicker", "Very faint brightness flutter"),
      ]},
      { title: "Glitch", items: [
        T("glitchOnChange", "Glitch on track change"), S("glitchSpeed", "Glitch speed", 0.3, 3, 0.1, "×"),
        T("hoverGlitch", "Glitch on hover", "Icons jitter when hovered"),
        T("chroma", "Chromatic split", "Red/cyan fringe on titles and glitches"),
      ]},
    ]},
    { id: "layout", ic: "▦", label: "Layout", groups: [
      { title: "Top bar", items: [
        S("topH", "Height", 28, 48, 1, "px"), S("topGap", "Space below", 0, 24, 1, "px"),
        T("topAutohide", "Auto-hide", "Slides away; bring it back at the top edge"), S("topDelay", "Hide after", 0.2, 3, 0.1, "s"),
      ]},
      { title: "Spacing", items: [ S("gap", "Gap between panes", 0, 48, 1, "px"), S("margin", "Outer margin", 0, 48, 1, "px"), S("radius", "Corner radius", 0, 40, 1, "px") ]},
      { title: "Depth", items: [ S("tilt", "Side pane tilt", 0, 20, 0.5, "°", null, "Left and right panes turn toward the center"), S("persp", "Perspective", 500, 3000, 50, "px", null, "Lower = stronger depth") ]},
      { title: "Glass", items: [ S("paneA", "Glass opacity", 0, 1, 0.01, "", pct), S("paneBlur", "Glass blur", 0, 80, 1, "px"), S("borderA", "Border", 0, 0.4, 0.01, "", pct), S("glow", "Side pane glow", 0, 1, 0.01, "", pct) ]},
      { title: "Center pane", items: [ S("centerGlow", "Edge light", 0, 1.5, 0.05, "", pct), T("glowAnim", "Moving edge light"), S("glowSpeed", "Orbit time", 2, 30, 1, "s") ]},
    ]},
    { id: "player", ic: "▶", label: "Player", groups: [
      { title: "Surface", items: [
        G("playerStyle", "Style", [["console", "Console"], ["accent", "Accent"], ["glass", "Glass"]], "Console: solid strip that stands apart from the panes"),
        C("playerColor", "Console color", "Background of the Console style", ["#141417", "#1c1c20", "#050506", "#170c0e", "#0b1411"]),
        S("playerTint", "Accent tint", 0, 0.5, 0.01, "", pct, "Accent style only"),
        T("playerEdge", "Signal edge", "Accent line along the top; runs while playing"),
        T("playerHud", "Corner brackets"),
      ]},
      { title: "Size", items: [
        S("playerH", "Bar height", 32, 96, 1, "px"), S("playerArt", "Cover size", 0, 72, 1, "px", null, "0 hides the cover"),
        S("playSize", "Play button", 24, 48, 1, "px"), S("playerPadX", "Inner padding", 0, 32, 1, "px"),
        T("slimPlayer", "Single row", "Controls and progress on one line"),
      ]},
      { title: "Placement", items: [
        S("playerW", "Width", 40, 100, 1, "%", null, "Narrower floats it in the middle"),
        S("playerLift", "Bottom offset", 0, 32, 1, "px"),
      ]},
      { title: "Progress bar", custom: "pb" },
      { title: "Playback bar", items: [
        C("pbG1", "Gradient start", "Gradient style", ["#22d3ee", "#f472b6", "#a3e635", "#fbbf24", "#f4f4f5"]),
        C("pbG2", "Gradient end", "Gradient style", ["#a855f7", "#6366f1", "#10b981", "#ef4444", "#71717a"]),
        T("pbHead", "Playhead marker", "Light cycle (Tron) or pulse (Wave) at the current position"),
        G("barColor", "Color", [["accent", "Accent"], ["white", "White"]], "Accent style"),
        S("barThick", "Thickness", 2, 16, 1, "px"), T("barSegmented", "Segmented", "Terminal language only"), S("seg", "Segment width", 2, 16, 1, "px"),
        T("barFlow", "Flowing stripes", "While playing"), T("barGlint", "Scanning glint", "While playing"), S("barGlow", "Glow", 0, 1, 0.05, "", pct),
      ]},
      { title: "Details", items: [ T("hideBadges", "Hide quality badge", "e.g. “Lossless” under the artist") ]},
    ]},
    { id: "panes", ic: "▤", label: "Panes", groups: [
      { title: "Library (left)", items: [ T("compactLib", "Compact rows"), S("libImg", "Cover size", 24, 56, 1, "px") ]},
      { title: "Now Playing (right)", items: [
        T("npvCanvas", "Canvas only", "Just the track's Canvas video, or its cover when it has none"),
        T("npvPan", "Cover drift", "Slowly pans across the cover when there's no Canvas"),
        T("npvClean", "Hide header", "With Canvas only off: removes the context title row"),
      ]},
    ]},
    { id: "motion", ic: "≋", label: "Motion", groups: [
      { title: "Motion", items: [
        T("motion", "Animations", "Off = a completely still UI"), S("speed", "Speed", 0.4, 2.5, 0.05, "×"),
        T("bootCrt", "CRT power-on", "Panes switch on like a monitor at launch"),
        T("pageAnim", "Page transitions"), G("pageStyle", "Transition", [["scan", "Scan"], ["fade", "Fade"], ["glitch", "Glitch"]]),
        T("titleType", "Typed titles", "Page titles type themselves in"),
        T("stagger", "List cascade"), T("lift", "Hover lift"), T("float", "Floating cover art"),
      ]},
    ]},
    { id: "splash", ic: "✦", label: "Splash", groups: [
      { title: "Splash screen", items: [ T("splash", "Show on launch"), S("splashMin", "Minimum time", 0.5, 5, 0.1, "s"), T("splashArt", "Album art", "Use the current song's cover") ]},
      { title: "", custom: "splash" },
    ]},
    { id: "viz", ic: "∿", label: "Visualizer", groups: [
      { title: "Top bar", items: [
        T("vizButton", "Visualize button"), T("vizShimmer", "Shimmer", "Light sweep and glow on the Visualize button"),
        T("quickPalette", "Accent button", "Cycles accent colors"), T("quickFx", "FX button", "Cycles Background FX presets"),
        G("vizMode", "Visualizer opens", [["embedded", "Center pane"], ["fullscreen", "Full window"]]),
      ]},
      { title: "", custom: "viz" },
    ]},
    { id: "extras", ic: "✧", label: "Extras", groups: [
      { title: "Ambient mode", custom: "ambient" },
      { title: "", items: [ T("quickAmbient", "Ambient button", "In the top bar"), T("ambientInfo", "Track readout", "Cover, title and time in ambient mode") ]},
      { title: "Shortcuts", items: [ T("shortcuts", "Keyboard shortcuts") ]},
      { title: "", custom: "keys" },
      { title: "Tracks", items: [ T("announce", "Announce tracks", "A terminal toast with each new song") ]},
    ]},
    { id: "backup", ic: "⇅", label: "Backup", groups: [ { title: "Backup", custom: "backup" } ] },
  ];
  const LOOKS = {
    Terminal: { design: "cyber", palette: "album", bgMode: "album", bgDim: 0.6, fxPreset: "subtle", tilt: 6, centerGlow: 0.55, paneTint: "neutral", corners: "chamfer", playerStyle: "console" },
    Phosphor: { design: "cyber", palette: "toxic", bgMode: "solid", bgDim: 0.8, fxPreset: "decay", tilt: 6, centerGlow: 0.6, paneTint: "black", corners: "chamfer", playerStyle: "console" },
    Cyberdeath: { design: "cyber", palette: "cyberdeath", bgMode: "album", bgDim: 0.72, fxPreset: "decay", tilt: 8, centerGlow: 0.7, paneTint: "black", corners: "chamfer", playerStyle: "accent" },
    "Digital Decay": { design: "cyber", palette: "decay", bgMode: "album", bgDim: 0.55, fxPreset: "max", tilt: 8, centerGlow: 0.6, paneTint: "neutral", corners: "chamfer", playerStyle: "console" },
    Velvet: { design: "glass", palette: "album", bgMode: "album", bgDim: 0.5, fxPreset: "off", tilt: 4, centerGlow: 0.35, paneTint: "neutral", corners: "round", serif: true, playerStyle: "glass" },
    Obsidian: { design: "glass", palette: "mono", bgMode: "solid", bgDim: 0.8, fxPreset: "off", tilt: 0, centerGlow: 0.25, paneTint: "black", corners: "round", playerStyle: "console" },
  };
  const LOOK_SW = { Terminal: "linear-gradient(135deg,#09090b 40%,#3f3f46 75%,#e4e4e7)", Phosphor: "linear-gradient(135deg,#050605 45%,#0f2a10 75%,#39ff14)", Cyberdeath: "linear-gradient(135deg,#000 45%,#2a0006 75%,#ff0033)", "Digital Decay": "linear-gradient(135deg,#0b0d04 45%,#2a3108 75%,#c6ff3b)", Velvet: "linear-gradient(135deg,#1a1626 40%,#4c1d95 75%,#c4b5fd)", Obsidian: "linear-gradient(135deg,#000 45%,#18181b 75%,#71717a)" };
  const FX_SW = { off: "#09090b", subtle: "repeating-linear-gradient(#18181b 0 1px,#09090b 1px 4px)", decay: "repeating-linear-gradient(#27272a 0 1px,#09090b 1px 3px), radial-gradient(#3f3f46,#09090b)", max: "repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 1px,transparent 1px 10px), repeating-linear-gradient(#3f3f46 0 1px,#09090b 1px 3px)" };
  const SHADER_INFO = { none: ["None", "Album art only."], starfield: ["Starfield", "Stars streaming past."], dither: ["Dither", "Bayer-dithered clouds."], nebula: ["Nebula", "Slow, warped color."], topo: ["Topo", "Drifting contour lines."], rain: ["Rain", "Falling glyph columns."], tunnel: ["Tunnel", "Wireframe flythrough."] };
  const PB_INFO = { accent: ["Accent", "Segmented, in the accent."], gradient: ["Gradient", "Two colors you pick."], album: ["Album art", "A strip of the cover."], cat: ["Cat", "Walks along with the song."], tron: ["Tron", "A light cycle and its trail."], wave: ["Wave", "An oscilloscope line."] };
  const FX_INFO = { off: "Clean. No overlays.", subtle: "Faint scanlines, grain, vignette.", decay: "Scan bar, dither, flicker, chroma.", max: "Everything, plus the grid floor." };

  function set(k, v) { cfg[k] = v; if (FX_KEYS.includes(k)) cfg.fxPreset = "custom"; save(); applyConfig(); }
  function control(it, rerender) {
    const row = (ctl) => el("div", { class: "ssx-row" }, el("label", {}, it.label, it.hint ? el("small", {}, it.hint) : null), el("div", { class: "ssx-ctl" }, ctl));
    if (it.t === "slider") {
      const val = el("span", { class: "ssx-val" });
      const r = el("input", { class: "ssx-range", type: "range", min: it.min, max: it.max, step: it.step, value: cfg[it.k] });
      const upd = () => { const v = Number(r.value); r.style.setProperty("--pct", ((v - it.min) / (it.max - it.min)) * 100 + "%"); val.textContent = (it.fmt ? it.fmt(v) : v) + it.unit; };
      r.addEventListener("input", () => { set(it.k, Number(r.value)); upd(); });
      upd();
      return row([r, val]);
    }
    if (it.t === "toggle") { const b = el("button", { class: "ssx-toggle" + (cfg[it.k] ? " on" : ""), role: "switch", onclick: () => { set(it.k, !cfg[it.k]); b.classList.toggle("on", cfg[it.k]); } }); return row(b); }
    if (it.t === "seg") {
      const w = el("div", { class: "ssx-seg" });
      for (const [v, l] of it.opts) w.append(el("button", { class: cfg[it.k] === v ? "on" : "", onclick: (e) => { set(it.k, v); [...w.children].forEach((c) => c.classList.toggle("on", c === e.currentTarget)); if (it.k === "design" || it.k === "palette") glitch(); } }, l));
      return row(w);
    }
    if (it.t === "color") {
      const isAccent = it.k === "accent";
      const pick = (c) => { set(it.k, c); if (isAccent) set("palette", "custom"); picker.style.background = c; };
      const toHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
      const sw = it.swatches === "album" ? (palette ? [palette.LIGHT_VIBRANT, palette.VIBRANT, palette.PROMINENT].filter(Boolean) : albumCols ? [toHex(albumCols[0])] : []) : it.swatches || [];
      const picker = el("label", { class: "ssx-sw", style: `background:${cfg[it.k]}` }, el("input", { type: "color", value: cfg[it.k], oninput: (e) => pick(e.target.value) }));
      return row(el("div", { class: "ssx-color" }, sw.map((c) => el("button", { class: "ssx-sw", style: `background:${c}`, title: c, onclick: () => pick(c) })), picker));
    }
  }
  function custom(kind, rerender) {
    if (kind === "looks") return el("div", { class: "ssx-presets" }, Object.keys(LOOKS).map((n) => el("button", { class: "ssx-preset", onclick: () => { Object.assign(cfg, LOOKS[n], FX_PRESETS[LOOKS[n].fxPreset] || {}); save(); applyConfig(); glitch(); rerender(); } }, el("i", { style: `background:${LOOK_SW[n]}` }), el("span", {}, n))));
    if (kind === "fx") return el("div", { class: "ssx-presets ssx-fxp" }, [...FX_ORDER, "custom"].map((n) => el("button", { class: "ssx-preset" + (cfg.fxPreset === n ? " on" : ""), "data-v": n,
      onclick: () => { if (n !== "custom") { setFxPreset(n); glitch(); rerender(); } } },
      el("i", { style: `background:${FX_SW[n] || "repeating-linear-gradient(45deg,#18181b 0 4px,#09090b 4px 8px)"}` }), el("span", {}, n[0].toUpperCase() + n.slice(1), el("small", {}, FX_INFO[n] || "Hand-tuned below.")))));
    if (kind === "shader") return el("div", { class: "ssx-presets ssx-shp" }, SHADER_ORDER.map((n) => el("button", { class: "ssx-preset" + (cfg.shader === n ? " on" : ""),
      onclick: () => { set("shader", n); rerender(); } }, el("i", { class: "sh-" + n }), el("span", {}, SHADER_INFO[n][0], el("small", {}, SHADER_INFO[n][1])))));
    if (kind === "pb") return el("div", { class: "ssx-presets ssx-pbp" }, PB_STYLES.map((n) => el("button", { class: "ssx-preset" + (cfg.pbStyle === n ? " on" : ""),
      onclick: () => { set("pbStyle", n); rerender(); } }, el("i", { class: "pb-" + n }, el("b")), el("span", {}, PB_INFO[n][0], el("small", {}, PB_INFO[n][1])))));
    if (kind === "ambient") return el("div", {}, el("p", { class: "ssx-note" }, "Hides the whole UI and leaves the background, shader and a small track readout. Any key or click brings everything back."),
      el("div", { class: "ssx-btns" }, el("button", { class: "ssx-btn primary", onclick: () => setTimeout(() => ambient(true), 280) }, "Enter ambient mode")));
    if (kind === "keys") return el("div", { class: "ssx-keys" }, [["⌥ V", "Visualizer"], ["⌥ A", "Ambient mode"], ["⌥ F", "Next FX preset"], ["⌥ S", "Next shader"], ["⌥ P", "Next progress bar"], ["⌥ ,", "Settings"]]
      .map(([k, l]) => el("div", { class: "ssx-key" }, el("kbd", {}, k), el("span", {}, l))));
    if (kind === "splash") return el("div", { class: "ssx-btns" }, el("button", { class: "ssx-btn primary", onclick: () => { closeSettings(); setTimeout(previewSplash, 300); } }, "Preview splash"));
    if (kind === "viz") return el("div", {}, el("p", { class: "ssx-note" }, "The visualizer is the sarinspotify app. Its own settings (presets, album art, colors, editor) are in its Tune panel."),
      el("div", { class: "ssx-btns" }, el("button", { class: "ssx-btn primary", onclick: () => { closeSettings(); if (!onViz()) toggleViz(); } }, "Open visualizer")));
    if (kind === "backup") {
      const ta = el("textarea", { class: "ssx-text", spellcheck: "false", placeholder: "Export puts your settings here (and on the clipboard). Paste settings and press Import." });
      return el("div", {}, el("div", { class: "ssx-btns" },
        el("button", { class: "ssx-btn", onclick: () => { ta.value = JSON.stringify(cfg, null, 2); navigator.clipboard?.writeText(ta.value); } }, "Export"),
        el("button", { class: "ssx-btn", onclick: () => { try { cfg = { ...DEFAULTS, ...migrate(JSON.parse(ta.value)) }; save(); applyConfig(); rerender(); } catch (e) { ta.value = "Invalid JSON: " + e.message; } } }, "Import"),
        el("button", { class: "ssx-btn danger", onclick: () => { if (confirm("Reset all SarinSpot settings?")) { cfg = { ...DEFAULTS }; save(); applyConfig(); rerender(); } } }, "Reset all")), ta);
    }
  }
  function renderTab(id, body, query) {
    const rerender = () => renderTab(id, body, query);
    body.replaceChildren();
    const q = (query || "").trim().toLowerCase();
    if (q) {
      // Search: every matching control across all tabs, grouped by tab.
      let n = 0;
      for (const tab of SCHEMA) for (const grp of tab.groups) {
        const hits = (grp.items || []).filter((it) => (it.label + " " + (it.hint || "") + " " + grp.title + " " + tab.label).toLowerCase().includes(q));
        if (!hits.length) continue;
        n += hits.length;
        body.append(el("div", { class: "ssx-group ssx-hit" }, el("h3", {}, tab.label + " · " + grp.title), hits.map((it) => control(it, rerender))));
      }
      if (!n) body.append(el("div", { class: "ssx-empty" }, "No settings match “" + query + "”."));
      return;
    }
    const tab = SCHEMA.find((t) => t.id === id);
    for (const grp of tab.groups) body.append(el("div", { class: "ssx-group" }, grp.title ? el("h3", {}, grp.title) : null, grp.custom ? custom(grp.custom, rerender) : grp.items.map((it) => control(it, rerender))));
    // Rows cascade in one after another.
    body.querySelectorAll(".ssx-row, .ssx-group h3, .ssx-preset").forEach((n, i) => n.style.setProperty("--r", Math.min(i, 24)));
  }

  let settingsEl = null;
  function openSettings() {
    if (settingsEl) return;
    const body = el("div", { class: "ssx-body" });
    const rail = el("div", { class: "ssx-rail" });
    let cur = "style";
    const search = el("input", { placeholder: "Search settings", oninput: () => renderTab(cur, body, search.value) });
    rail.append(el("label", { class: "ssx-search" }, "⌕", search));
    for (const tab of SCHEMA) {
      rail.append(el("button", { class: "ssx-tab" + (tab.id === cur ? " on" : ""), onclick: (e) => { cur = tab.id; search.value = ""; [...rail.querySelectorAll(".ssx-tab")].forEach((c) => c.classList.toggle("on", c === e.currentTarget)); renderTab(tab.id, body); } }, el("span", { class: "ic" }, tab.ic), tab.label));
    }
    settingsEl = el("div", { id: "sarinspot-settings", onclick: (e) => { if (e.target === settingsEl) closeSettings(); } },
      el("div", { class: "ssx-panel" },
        el("div", { class: "ssx-head" }, el("h2", {}, "SarinSpot", el("small", {}, "// system config")), el("button", { class: "ssx-x", "aria-label": "Close", onclick: closeSettings }, "×")),
        rail, body));
    renderTab(cur, body);
    document.body.append(settingsEl);
    document.addEventListener("keydown", escClose, true);
    setTimeout(() => search.focus(), 50);
  }
  function escClose(e) { if (e.key === "Escape") { e.stopImmediatePropagation(); closeSettings(); } }
  function closeSettings() {
    if (!settingsEl) return;
    const n = settingsEl; settingsEl = null;
    document.removeEventListener("keydown", escClose, true);
    n.classList.add("closing");
    setTimeout(() => n.remove(), 260);
  }
  function previewSplash() {
    const keep = cfg.splash; cfg.splash = true; splashStart = performance.now(); makeSplash(); cfg.splash = keep;
    html.classList.remove("ss-booting"); splashTrack(); endSplash();
  }

  // ------------------------------------------------------- page transitions --
  function animatePage() {
    if (!cfg.motion || !cfg.pageAnim) return;
    setTimeout(() => {
      const n = $(".Root__main-view .main-view-container__scroll-node-child") || $(".Root__main-view .main-view-container");
      if (!n) return;
      const ms = 560 / cfg.speed, ease = "cubic-bezier(.2,.8,.2,1)";
      if (cfg.pageStyle === "scan") {
        // Content is revealed top-down behind a bright scan line.
        n.animate([{ clipPath: "inset(0 0 100% 0)", opacity: 0.4 }, { clipPath: "inset(0 0 0% 0)", opacity: 1 }], { duration: ms, easing: ease });
        const pane = $(".Root__main-view");
        if (pane) {
          const line = el("div", { class: "ss-scanline" }); pane.append(line);
          line.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${pane.clientHeight}px)`, opacity: 0.2 }], { duration: ms, easing: ease }).onfinish = () => line.remove();
        }
      } else if (cfg.pageStyle === "glitch") {
        n.animate([{ opacity: 0, transform: "translateX(-6px)", filter: "brightness(1.8)" }, { opacity: 1, transform: "translateX(4px)", offset: 0.3 }, { transform: "translateX(-2px)", offset: 0.55 }, { opacity: 1, transform: "none", filter: "none" }], { duration: ms * 0.7, easing: "steps(6, end)" });
      } else {
        n.animate([{ opacity: 0, transform: "translateY(12px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "none" }], { duration: ms, easing: ease });
      }
    }, 30);
  }

  // ------------------------------------------------------------- shaders --
  // A WebGL layer between the album art and the overlays, tinted with the
  // accent. Rendered at a fraction of the window size, capped at 30 fps and
  // paused while the window is hidden. Reacts to music when the bridge is on.
  const GL_HEAD = `precision mediump float;
uniform vec2 R; uniform float T, E; uniform vec3 A, B;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
`;
  const SHADERS = {
    // Stars stream toward the viewer in four depth layers.
    starfield: { blend: "screen", src: `void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; vec3 c=vec3(0.); float t=T*.035;
  for(int k=0;k<4;k++){ float i=float(k)*.25; float d=fract(i+t); float s=mix(16.,1.4,d);
    float fade=smoothstep(0.,.3,d)*smoothstep(1.,.82,d);
    vec2 p=uv*s+i*97.31; vec2 g=floor(p), f=fract(p)-.5; float n=h21(g);
    vec2 o=vec2(n,fract(n*34.7))-.5; float dd=length(f-o*.7);
    float tw=.65+.35*sin(T*(1.+n*3.)+n*40.);
    float st=smoothstep(.06+.03*E,0.,dd)*step(.45,fract(n*91.7))*tw;
    c+=st*fade*mix(vec3(1.),A,step(.72,fract(n*13.1))); }
  c+=A*.05*fbm(uv*1.5+t*2.)*(1.+E);
  gl_FragColor=vec4(c,1.);}` },
    // Ordered (Bayer) dither of a slow cloud between the deep and accent color.
    dither: { blend: "normal", pixel: true, src: `
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
void main(){ vec2 q=floor(gl_FragCoord.xy/2.); vec2 uv=q*2./R.y;
  float v=fbm(uv*1.4+vec2(T*.02,-T*.015)); v=smoothstep(.22,.82,v)+E*.2;
  float l=clamp(floor(v*4.+b8(q))/4.,0.,1.);
  gl_FragColor=vec4(mix(B*.3,A*.85,l),1.);}` },
    // Domain-warped clouds.
    nebula: { blend: "normal", src: `void main(){ vec2 uv=gl_FragCoord.xy/R.y; float t=T*.05;
  vec2 p=uv*2.; p+=vec2(fbm(p+t),fbm(p-t+5.2))*1.5;
  float v=fbm(p+vec2(t*.5,0.));
  vec3 c=mix(B*.35,A*.8,smoothstep(.3,.85,v)); c+=A*pow(v,5.)*.9*(1.+E);
  gl_FragColor=vec4(c,1.);}` },
    // Contour lines of a drifting height field, every fourth one brighter.
    topo: { blend: "screen", src: `void main(){ vec2 uv=gl_FragCoord.xy/R.y; float t=T*.015;
  float v=(fbm(uv*1.6+vec2(t,-t*.6))+.06*sin(T*.1))*18.;
#ifdef GL_OES_standard_derivatives
  float w=fwidth(v)*1.1;
#else
  float w=.05;
#endif
  float d=min(fract(v),1.-fract(v)); float ln=1.-smoothstep(0.,w,d);
  float major=step(mod(floor(v+.5),4.),.5);
  gl_FragColor=vec4(mix(A*.55,A+.2,major)*ln*(.45+.55*major)*(1.+E*.8),1.);}` },
    // Falling columns of blocky glyphs.
    rain: { blend: "screen", src: `void main(){ vec2 p=gl_FragCoord.xy; float cw=9.; float col=floor(p.x/cw);
  float live=step(.3,h21(vec2(col,5.)));
  float sp=.35+h21(vec2(col,3.))*.9; float head=fract(T*sp*.08+h21(vec2(col,9.)));
  float yy=1.-p.y/R.y; float d=fract(head-yy); float tr=exp(-d*6.)*live;
  vec2 cell=vec2(col,floor(p.y/cw)); vec2 lc=fract(p/cw);
  vec2 g=floor(lc*vec2(3.,4.)); float on=step(.42,h21(g+cell*7.13+floor(T*2.5*(.3+h21(cell)))));
  on*=step(.14,lc.x)*step(lc.x,.86)*step(.1,lc.y)*step(lc.y,.9);
  vec3 c=A*tr*on+vec3(.85)*on*live*smoothstep(.012,0.,d);
  gl_FragColor=vec4(c*(1.+E),1.);}` },
    // A wireframe tunnel.
    tunnel: { blend: "screen", src: `void main(){ vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; float r=length(uv)+1e-3, a=atan(uv.y,uv.x);
  float z=.3/r+T*.22*(1.+E); float u=a/6.2832+.5;
  float fz=fract(z*4.), fu=fract(u*24.);
  float ring=1.-smoothstep(0.,.07,min(fz,1.-fz)); float spoke=1.-smoothstep(0.,.05,min(fu,1.-fu));
  float g=max(ring,spoke*.6)*smoothstep(.03,.45,r);
  vec3 c=A*g*.75+B*.25*fbm(vec2(u*12.,z));
  gl_FragColor=vec4(c,1.);}` },
  };
  const SHADER_ORDER = ["none", ...Object.keys(SHADERS)];
  let gl = null, glCv = null, glProg = null, glU = {}, glRaf = 0, glLast = 0, glTime = 0;
  let glTarget = [0.77, 0.71, 0.99, 0.18, 0.06, 0.4], glCol = null;
  const glProgs = {};
  function shaderStop() { cancelAnimationFrame(glRaf); glRaf = 0; if (glCv) glCv.style.display = "none"; }
  function shaderSetup() {
    if (glCv) return !!gl;
    glCv = el("canvas", { class: "ssbg-shader" });
    ($(".ssbg-dim", bg) || bg.lastChild).after(glCv);
    gl = glCv.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return false;
    gl.getExtension("OES_standard_derivatives");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    glCv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); shaderStop(); });
    return true;
  }
  function compile(src) {
    const mk = (type, code) => { const sh = gl.createShader(type); gl.shaderSource(sh, code); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, "attribute vec2 P;void main(){gl_Position=vec4(P,0.,1.);}"));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, "#extension GL_OES_standard_derivatives : enable\n" + GL_HEAD + src));
    gl.bindAttribLocation(p, 0, "P"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function shaderApply() {
    const sh = SHADERS[cfg.shader];
    html.dataset.ssShader = sh ? cfg.shader : "none";
    if (!sh) { shaderStop(); return; }
    if (!shaderSetup()) return;
    try { glProg = glProgs[cfg.shader] ||= compile(sh.src); } catch (e) { console.error("[SarinSpot] shader", cfg.shader, e); shaderStop(); return; }
    gl.useProgram(glProg);
    glU = Object.fromEntries(["R", "T", "E", "A", "B"].map((k) => [k, gl.getUniformLocation(glProg, k)]));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    Object.assign(glCv.style, { display: "", mixBlendMode: sh.blend, opacity: cfg.shaderAmt });
    glCv.classList.toggle("px", !!sh.pixel);
    glLast = 0;
    if (!glRaf) glRaf = requestAnimationFrame(shaderFrame);
  }
  function shaderFrame(now) {
    glRaf = requestAnimationFrame(shaderFrame);
    if (document.hidden || now - glLast < 32) return;
    const dt = glLast ? Math.min(0.1, (now - glLast) / 1000) : 0; glLast = now;
    glTime += dt * cfg.shaderSpeed;
    glCol = glCol ? glCol.map((v, i) => v + (glTarget[i] - v) * 0.06) : glTarget.slice();
    const w = Math.max(1, Math.round(innerWidth * cfg.shaderScale)), h = Math.max(1, Math.round(innerHeight * cfg.shaderScale));
    if (glCv.width !== w || glCv.height !== h) { glCv.width = w; glCv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(glU.R, w, h); gl.uniform1f(glU.T, glTime + 40); gl.uniform1f(glU.E, energy);
    gl.uniform3f(glU.A, glCol[0], glCol[1], glCol[2]); gl.uniform3f(glU.B, glCol[3], glCol[4], glCol[5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Animations off: one still frame (after the colors settle).
    if (!cfg.motion && Math.abs(glCol[0] - glTarget[0]) < 0.002) { cancelAnimationFrame(glRaf); glRaf = 0; }
  }
  function cycleShader() {
    set("shader", SHADER_ORDER[(SHADER_ORDER.indexOf(cfg.shader) + 1) % SHADER_ORDER.length]);
    toast("SHADER // " + cfg.shader.toUpperCase());
  }

  // ---------------------------------------------------------- progress bar --
  const PB_STYLES = ["accent", "gradient", "album", "cat", "tron", "wave"];
  // A 16×8 pixel cat, two walking frames side by side; drawn as a CSS mask so
  // it takes the theme's colors.
  const CAT_TOP = ["............#..#", "#...........####", "#...........##.#", ".#..############", "..##############", "...############."];
  const CAT = [[...CAT_TOP, "...#.#.....#.#..", "...#.#.....#.#.."], [...CAT_TOP, "....##.....##...", "...#..#...#..#.."]];
  function catSprite() {
    let r = "";
    CAT.forEach((f, i) => f.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") r += `<rect x='${x + i * 16}' y='${y}' width='1' height='1'/>`; })));
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='8' shape-rendering='crispEdges'>${r}</svg>`)}")`;
  }
  function cyclePb() {
    set("pbStyle", PB_STYLES[(PB_STYLES.indexOf(cfg.pbStyle) + 1) % PB_STYLES.length]);
    toast("PROGRESS // " + cfg.pbStyle.toUpperCase());
  }

  // ------------------------------------------- right pane: just the Canvas --
  // Spotify's Now Playing view stays mounted but hidden, except its Canvas
  // video, which the CSS stretches over the whole pane (Spotify decodes Canvas
  // itself, so it can't be copied into another element). Under it sits the
  // cover, slowly panning, for tracks without a Canvas.
  let npv = null, npvArt = "";
  function mountNpv() {
    const rs = $(".Root__right-sidebar");
    if (!rs) return;
    if (!npv) npv = el("div", { id: "sarinspot-npv", "aria-hidden": "true" }, el("div", { class: "cv-art" }), el("div", { class: "cv-shade" }));
    if (npv.parentElement !== rs) rs.append(npv);
  }
  function syncNpv() {
    // A few Canvases are still images: show those in place of the cover.
    const cu = track()?.metadata?.["canvas.url"] || "";
    if (/\.(jpe?g|png|webp|gif)(\?|$)/i.test(cu)) npvCover(cu);
  }
  function npvCover(art) {
    if (!npv) mountNpv();
    if (!npv || !art || art === npvArt) return;
    npvArt = art;
    const a = $(".cv-art", npv), img = new Image();
    img.onload = () => { a.style.backgroundImage = `url("${art}")`; a.classList.add("in"); if (cfg.motion) a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: "ease-out" }); };
    img.src = art;
  }

  // ----------------------------------------------------------- ambient mode --
  // Everything but the background fades out; a terminal readout of the track
  // sits in the corner. Any key or click returns.
  let amb = null, ambT = 0, ambIdle = 0;
  const fmtT = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function ambientFill() {
    if (!amb) return;
    const m = track()?.metadata || {};
    const art = imgUrl(m.image_xlarge_url || m.image_large_url || m.image_url);
    const img = $(".amb-art", amb);
    if (art && img.dataset.src !== art) { img.dataset.src = art; img.style.backgroundImage = `url("${art}")`; }
    $(".amb-title", amb).textContent = m.title || "";
    $(".amb-artist", amb).textContent = [m.artist_name, m.album_title].filter(Boolean).join("  //  ");
  }
  function ambientTick() {
    if (!amb) return;
    let p = 0, d = 0; try { p = Spicetify.Player.getProgress(); d = Spicetify.Player.getDuration(); } catch {}
    $(".amb-bar i", amb).style.width = (d ? (p / d) * 100 : 0) + "%";
    $(".amb-time", amb).textContent = fmtT(p) + " / " + fmtT(d);
  }
  function ambientKey(e) {
    if (e.altKey && e.code === "KeyA") return; // the shortcut handler toggles it
    if (["Shift", "Meta", "Control", "Alt"].includes(e.key)) return;
    e.preventDefault(); e.stopImmediatePropagation(); ambient(false);
  }
  function ambientWake() {
    html.classList.add("ss-ambient-awake"); clearTimeout(ambIdle);
    ambIdle = setTimeout(() => html.classList.remove("ss-ambient-awake"), 1800);
  }
  function ambient(on = !amb) {
    if (on === !!amb) return;
    if (on) {
      closeSettings();
      amb = el("div", { id: "sarinspot-ambient", onclick: () => ambient(false) },
        el("div", { class: "amb-card" }, el("div", { class: "amb-art" }),
          el("div", { class: "amb-meta" }, el("small", {}, "NOW PLAYING"), el("div", { class: "amb-title" }), el("div", { class: "amb-artist" }),
            el("div", { class: "amb-bar" }, el("i")), el("div", { class: "amb-time" }))),
        el("div", { class: "amb-hint" }, "any key or click to return"));
      amb.classList.toggle("no-info", !cfg.ambientInfo);
      document.body.append(amb);
      html.classList.add("ss-ambient");
      ambientFill(); ambientTick(); ambT = setInterval(ambientTick, 500);
      document.addEventListener("keydown", ambientKey, true);
      document.addEventListener("mousemove", ambientWake, { passive: true });
      windowButtons(false);
    } else {
      const n = amb; amb = null;
      clearInterval(ambT); clearTimeout(ambIdle);
      document.removeEventListener("keydown", ambientKey, true);
      document.removeEventListener("mousemove", ambientWake);
      html.classList.remove("ss-ambient", "ss-ambient-awake");
      n.classList.add("out"); setTimeout(() => n.remove(), 700);
      windowButtons();
    }
  }

  // ------------------------------------------------------- keyboard shortcuts --
  const SHORTCUTS = { KeyV: () => toggleViz(), KeyA: () => ambient(), KeyF: () => { cycleFx(); }, KeyS: () => cycleShader(), KeyP: () => cyclePb(), Comma: () => (settingsEl ? closeSettings() : openSettings()) };
  function onShortcut(e) {
    if (!cfg.shortcuts || !e.altKey || e.metaKey || e.ctrlKey || !SHORTCUTS[e.code]) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && e.code !== "Comma") return;
    e.preventDefault(); e.stopPropagation();
    SHORTCUTS[e.code]();
  }

  // ------------------------------------------------- macOS window buttons --
  // Spotify centers the native window buttons in a "titlebar" whose height
  // it sets to 64 × zoom. Re-center them on our bar, and with auto-hide only
  // show them while the bar is out. They sit ~2 CSS px above the center of
  // that height, so aim a little low.
  const WB = { inset: 6, pad: 14, lift: 0.7 };
  const zoom = () => { const z = parseFloat(getComputedStyle(document.querySelector(".Root") || html).getPropertyValue("--zoom-level")); return z > 0 ? z / 100 : 1; };
  let wbShown = null, wbT = 0;
  function windowButtons(show) {
    const C = Spicetify.Platform?.ControlMessageAPI;
    if (!C?.setTitlebarHeight) return;
    const center = cfg.topAutohide ? WB.inset + (cfg.topH + WB.pad) / 2 : cfg.margin * 0.55 + cfg.topH / 2;
    C.setTitlebarHeight(Math.round(2 * (center + WB.lift) * zoom())).catch?.(() => {});
    const want = show ?? (!cfg.topAutohide || html.classList.contains("ss-top-show"));
    clearTimeout(wbT);
    const apply = () => { if (wbShown === want) return; wbShown = want; C._updateUiClient?.setButtonsVisibility?.({ showButtons: want })?.catch?.(() => {}); };
    // Appear once the bar has mostly slid in; disappear right away.
    if (want) wbT = setTimeout(apply, cfg.motion ? 160 : 0); else apply();
  }

  // ------------------------------------------------------- auto-hide top bar --
  // Reveal when the pointer reaches the top edge (or the search field gets
  // focus); hide once the pointer has moved well below the bar.
  function autohide() {
    const hot = el("div", { id: "sarinspot-tophot", "aria-hidden": "true" });
    document.body.append(hot);
    let showT = 0, hideT = 0;
    const nav = () => $("#global-nav-bar");
    const shown = () => html.classList.contains("ss-top-show");
    const show = () => { clearTimeout(hideT); hideT = 0; html.classList.add("ss-top-show"); windowButtons(true); };
    const hide = () => {
      const n = nav();
      if (n && (n.contains(document.activeElement) || n.matches(":hover"))) return;
      html.classList.remove("ss-top-show"); windowButtons(false);
    };
    const laterHide = () => { if (!hideT) hideT = setTimeout(() => { hideT = 0; hide(); }, cfg.topDelay * 1000); };
    document.addEventListener("mousemove", (e) => {
      if (!cfg.topAutohide) return;
      if (e.clientY <= 10) { if (!showT && !shown()) showT = setTimeout(() => { showT = 0; show(); }, 90); return; }
      clearTimeout(showT); showT = 0;
      if (!shown()) return;
      const b = nav()?.getBoundingClientRect();
      if (b && e.clientY > b.bottom + 28) laterHide(); else { clearTimeout(hideT); hideT = 0; }
    }, { passive: true });
    hot.addEventListener("mouseenter", () => cfg.topAutohide && show());
    document.addEventListener("focusin", (e) => { if (cfg.topAutohide && nav()?.contains(e.target)) show(); });
    document.addEventListener("focusout", (e) => { if (cfg.topAutohide && nav()?.contains(e.target)) laterHide(); });
  }

  // ------------------------------------------------------------------ boot --
  let lastUri = null;
  function onTrack() {
    const d = { item: track() }, m = d.item?.metadata;
    const art = m && imgUrl(m.image_xlarge_url || m.image_large_url || m.image_url);
    if (art) { setBgArt(art); npvCover(art); html.style.setProperty("--ss-cover", `url("${imgUrl(m.image_url) || art}")`); }
    updatePalette(d?.item?.uri);
    splashTrack(); ambientFill(); syncNpv();
    const changed = d?.item?.uri && d.item.uri !== lastUri;
    if (cfg.glitchOnChange && !splash && changed) glitch();
    if (cfg.announce && !splash && changed && lastUri && m?.title) toast("▶ " + m.title.toUpperCase() + (m.artist_name ? "  //  " + m.artist_name : ""));
    lastUri = d?.item?.uri;
  }
  const isPlaying = () => { const st = Spicetify.Platform?.PlayerAPI?._state; if (st && "isPaused" in st) return !st.isPaused; try { return !!Spicetify.Player.isPlaying(); } catch { return false; } };
  function onPlayPause() {
    const p = isPlaying();
    html.classList.toggle("ss-playing", p);
  }

  function init() {
    makeBackground();
    html.style.setProperty("--ss-cat", catSprite());
    applyConfig();
    onTrack(); onPlayPause();
    Spicetify.Player.addEventListener("songchange", onTrack);
    Spicetify.Player.addEventListener("onplaypause", onPlayPause);
    // Belt and braces: the events above can go quiet while Spotify is hidden.
    setInterval(() => { if (track()?.uri !== lastUri) onTrack(); if (isPlaying() !== html.classList.contains("ss-playing")) onPlayPause(); }, 1500);
    mountActions(); mountWordmark(); autohide(); mountNpv();
    document.addEventListener("keydown", onShortcut, true);
    // Spotify sets its own titlebar height on start and on zoom changes; reclaim it.
    windowButtons(); setTimeout(() => windowButtons(), 2500);
    let rz = 0; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => windowButtons(), 400); });
    // Spotify re-renders (and on a cold start replaces) the whole top bar, so
    // watch the page and re-mount into whatever search bar is current.
    let pending = false;
    const ensure = () => {
      pending = false;
      const c = $(".main-globalNav-searchContainer");
      if (c && !c.querySelector(".sarinspot-actions")) { document.querySelectorAll(".sarinspot-actions").forEach((n) => n.remove()); mountActions(); }
      // CoverFlux (Marketplace extension) keeps a full-width window-drag strip at
      // the top of the page even while hidden, after the top bar in page order,
      // which can swallow clicks on the top bar. Disarm it only while hidden.
      const cf = document.getElementById("coverflux"), cfDrag = cf?.querySelector(".cf-drag");
      if (cfDrag) {
        const hidden = getComputedStyle(cf).visibility === "hidden" || getComputedStyle(cf).display === "none";
        cfDrag.style.setProperty("-webkit-app-region", hidden ? "no-drag" : "");
        cfDrag.style.setProperty("app-region", hidden ? "no-drag" : "");
      }
      const h = $(".main-globalNav-historyButtons");
      if (h && !h.parentElement.querySelector(".sarinspot-wordmark")) { document.querySelectorAll(".sarinspot-wordmark").forEach((n) => n.remove()); mountWordmark(); }
      // The right pane is re-created when it is closed and reopened.
      const rs = $(".Root__right-sidebar");
      if (rs && (!npv || npv.parentElement !== rs)) { mountNpv(); if (npvArt) { const a = npvArt; npvArt = ""; npvCover(a); } }
    };
    new MutationObserver(() => { if (!pending) { pending = true; requestAnimationFrame(ensure); } })
      .observe(document.body, { childList: true, subtree: true });
    ensure();
    Spicetify.Platform.History.listen(() => { syncVizBtn(); animatePage(); });
    window.SarinSpot = { open: openSettings, toggleVisualizer: toggleViz, ambient, config: () => ({ ...cfg }), set, glitch };
    // Wait for real content before revealing.
    const ready = () => !!$(".Root__main-view .main-view-container__scroll-node-child, .Root__main-view section, .Root__main-view main");
    const t0 = performance.now();
    (function waitReady() { if (ready() || performance.now() - t0 > 8000) endSplash(); else setTimeout(waitReady, 120); })();
  }

  (function waitSpicetify() {
    const S = window.Spicetify;
    const t = performance.now() - splashStart;
    if (S?.Player?.addEventListener && (S.Player.data || (S.Platform?.PlayerAPI && t > 2500)) && S?.Platform?.History && S?.colorExtractor && document.body && $(".Root__main-view")) {
      try { init(); } catch (e) { console.error("[SarinSpot]", e); endSplash(); }
    } else {
      if (track()) splashTrack();
      setTimeout(waitSpicetify, 80);
    }
  })();
})();
