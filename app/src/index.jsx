// sarinspotify — a full-window MilkDrop player for Spotify.
// Opening the sidebar entry takes over the whole window: the visuals and the
// current track own the center, browsing lives in a compact right pane, and
// every setting sits in a drawer you pull over it. "Spotify" goes back.
import css from "./styles.css";
import { settings, setPath, favorites, useStore } from "./store.js";
import { getEngine } from "./engine.js";
import { useTrack, usePalette } from "./spotify.js";
import { shortName } from "./presets.js";
import { Stage } from "./components/Stage.jsx";
import { NowPlaying } from "./components/NowPlaying.jsx";
import { Library } from "./components/Library.jsx";
import { Transport } from "./components/Transport.jsx";
import { Inspector } from "./components/Inspector.jsx";
import { Icon, I } from "./components/controls.jsx";

function useStyle() {
  React.useEffect(() => {
    const el = document.createElement("style");
    el.id = "sarinspotify-style";
    el.textContent = css;
    document.head.appendChild(el);
    document.documentElement.classList.add("ss-open");
    return () => { el.remove(); document.documentElement.classList.remove("ss-open"); };
  }, []);
}

function Resizer({ side, width }) {
  const start = React.useRef(null);
  return (
    <div className={"ss-resizer " + side}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, w: width }; e.currentTarget.classList.add("drag"); }}
      onPointerMove={(e) => { if (!start.current) return; const d = e.clientX - start.current.x; const lo = side === "left" ? 220 : 260; const hi = side === "left" ? 560 : 520; const w = Math.round(Math.max(lo, Math.min(hi, start.current.w + (side === "left" ? d : -d)))); setPath(side === "left" ? "ui.leftW" : "ui.rightW", w); }}
      onPointerUp={(e) => { start.current = null; e.currentTarget.classList.remove("drag"); }}
      onDoubleClick={() => setPath(side === "left" ? "ui.leftW" : "ui.rightW", 320)}
      title="Drag to resize · double-click to reset"
    />
  );
}

// With the SarinSpot theme, the visualizer lives inside the center pane.
const themeEmbedded = () => document.documentElement.dataset.sarinspotViz === "embedded" && !!document.querySelector(".Root__main-view");

function App() {
  useStyle();
  const s = useStore(settings);
  const { track, playing } = useTrack();
  const palette = usePalette(track?.uri);
  const engine = getEngine();
  const [current, setCurrent] = React.useState(engine.presetName || s.presets.current);
  const [status, setStatus] = React.useState(engine.bus.status);
  const [zen, setZen] = React.useState(false);
  const [idle, setIdle] = React.useState(false);
  const [full, setFull] = React.useState(() => !themeEmbedded());
  const [tune, setTune] = React.useState(false);
  const embedded = !full;
  const centerRef = React.useRef(null);
  const [rect, setRect] = React.useState(null);

  // Child effects (the Stage starting the engine) run before these, so read the
  // current values once after subscribing.
  React.useEffect(() => { const off = engine.onPreset(setCurrent); setCurrent(engine.presetName); return off; }, []);
  React.useEffect(() => { const off = engine.bus.onStatus(setStatus); setStatus(engine.bus.status); return off; }, []);

  // New track: MilkDrop title animation + optional preset change.
  const lastUri = React.useRef(track?.uri);
  React.useEffect(() => {
    if (!track?.uri || track.uri === lastUri.current) return;
    lastUri.current = track.uri;
    const st = settings.get();
    if (st.presets.cycleOnTrackChange) engine.next();
    if (st.ui.titleAnim) engine.titleAnim(`${track.artist} — ${track.title}`);
  }, [track?.uri]);

  // Framed mode: the stage follows the center cell.
  React.useLayoutEffect(() => {
    if (embedded || s.ui.backdrop || zen || !centerRef.current) { setRect(null); return; }
    const el = centerRef.current;
    const upd = () => { const r = el.getBoundingClientRect(); setRect({ left: r.left, top: r.top, width: r.width, height: r.height }); };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, [embedded, s.ui.backdrop, zen, s.ui.showRight]);

  // Zen: controls fade after idleHide seconds without mouse movement.
  React.useEffect(() => {
    if (!zen && !embedded) { setIdle(false); return; }
    let t;
    const wake = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), settings.get().ui.idleHide * 1000); };
    wake();
    window.addEventListener("pointermove", wake);
    return () => { clearTimeout(t); window.removeEventListener("pointermove", wake); };
  }, [zen, embedded]);

  const exit = () => { const H = Spicetify.Platform.History; H.length > 1 ? H.goBack() : H.push("/"); };
  const openTune = (tab) => { if (tab) setPath("tabs.inspector", tab); setTune(true); };

  // Keyboard (captured so Spotify's own shortcuts don't double-fire).
  React.useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      const map = {
        " ": () => Spicetify.Player.togglePlay(),
        ArrowRight: () => engine.step(1),
        ArrowLeft: () => engine.step(-1),
        r: () => engine.random(),
        s: () => { const n = engine.presetName; if (n) favorites.set((f) => (f.includes(n) ? f.filter((x) => x !== n) : [...f, n])); },
        z: () => (embedded ? setFull(true) : setZen((z) => !z)),
        t: () => setTune((v) => !v),
        "[": () => setPath("ui.showRight", !settings.get().ui.showRight),
        "]": () => setTune((v) => !v),
        Escape: () => (zen ? setZen(false) : tune ? setTune(false) : full && themeEmbedded() ? setFull(false) : exit()),
      };
      const f = map[k] || map[k.toLowerCase?.()];
      if (!f) return;
      e.preventDefault(); e.stopImmediatePropagation();
      f();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [zen, embedded, tune, full]);

  const u = s.ui;
  const accent = u.accentFromArt && palette ? palette.LIGHT_VIBRANT || palette.VIBRANT || u.accent : u.accent;
  const vars = { "--accent": accent, "--glass": u.glass, "--blur": `${u.blur}px`, "--radius": `${u.radius}px`, "--right-w": `${u.rightW}px`, fontSize: `${14 * u.scale}px` };
  const cols = u.showRight && !zen ? "1fr var(--right-w)" : "1fr";

  if (embedded) {
    return Spicetify.ReactDOM.createPortal(
      <div className={"ss-root embedded" + (idle && !tune ? " idle" : "")} style={vars}>
        <Stage s={s} track={track} palette={palette} rect={null} />
        <div className="ss-emb-bar">
          <button className="ss-icon-btn" onClick={() => engine.step(-1)} title="Previous preset (←)"><Icon d={I.left} size={16} /></button>
          <button className="ss-preset-pill" onClick={() => setTune(true)} title={current}>{current ? shortName(current) : "…"}</button>
          <button className="ss-icon-btn" onClick={() => engine.step(1)} title="Next preset (→)"><Icon d={I.right} size={16} /></button>
          <button className="ss-icon-btn" onClick={() => engine.random()} title="Random preset (R)"><Icon d={I.dice} size={16} /></button>
          <span className="ss-emb-sep" />
          <span className={"ss-dot " + status} title={status === "live" ? "Hearing Spotify" : "Audio bridge offline"} />
          <button className={"ss-icon-btn" + (tune ? " on" : "")} onClick={() => setTune(!tune)} title="Tune visuals (T)"><Icon d={I.sidebarR} size={16} /></button>
          <button className="ss-icon-btn" onClick={() => setFull(true)} title="Full window (Z)"><Icon d={I.zen} size={16} /></button>
        </div>
        {tune && <div className="ss-emb-drawer"><Inspector s={s} palette={palette} status={status} current={current} onClose={() => setTune(false)} /></div>}
      </div>,
      document.querySelector(".Root__main-view"),
    );
  }

  return Spicetify.ReactDOM.createPortal(
    <div className={"ss-root" + (zen ? " zen" : "") + (idle ? " idle" : "")} style={vars}>
      <Stage s={s} track={track} palette={palette} rect={rect} />
      <div className="ss-shell">
        <header className="ss-top">
          <button className="ss-back" onClick={() => (themeEmbedded() ? setFull(false) : exit())} title="Back (Esc)"><Icon d={I.back} size={16} /><span>{themeEmbedded() ? "Pane" : "Spotify"}</span></button>
          <div className="ss-brand"><span className="ss-logo" />sarin<b>spotify</b></div>
          <div className="ss-top-preset">
            <button className="ss-icon-btn" onClick={() => engine.step(-1)} title="Previous preset (←)"><Icon d={I.left} size={16} /></button>
            <button className="ss-preset-pill" onClick={() => openTune("presets")} title={current}>{current ? shortName(current) : "…"}</button>
            <button className="ss-icon-btn" onClick={() => engine.step(1)} title="Next preset (→)"><Icon d={I.right} size={16} /></button>
            <button className="ss-icon-btn" onClick={() => engine.random()} title="Random preset (R)"><Icon d={I.dice} size={16} /></button>
          </div>
          <div className="ss-top-right">
            <span className={"ss-dot " + status} title={status === "live" ? "Hearing Spotify" : "Audio bridge offline"} />
            <button className={"ss-icon-btn" + (u.showRight ? " on" : "")} onClick={() => setPath("ui.showRight", !u.showRight)} title="Browse pane ([)"><Icon d={I.sidebarR} size={16} /></button>
            <button className={"ss-icon-btn" + (tune ? " on" : "")} onClick={() => setTune(!tune)} title="Tune visuals (T)"><Icon d={I.tune} size={16} /></button>
            <button className="ss-icon-btn" onClick={() => setZen(true)} title="Zen mode (Z)"><Icon d={I.zen} size={16} /></button>
          </div>
        </header>
        <main className="ss-main" style={{ gridTemplateColumns: cols }}>
          <div className="ss-col center" ref={centerRef} onDoubleClick={() => setZen(true)}>
            {!zen && <NowPlaying track={track} playing={playing} />}
          </div>
          {u.showRight && !zen && (
            <div className="ss-col right">
              <Resizer side="right" width={u.rightW} />
              <Library s={s} track={track} playing={playing} compact />
            </div>
          )}
        </main>
        <footer className="ss-foot"><Transport playing={playing} /></footer>
      </div>
      {tune && !zen && (
        <div className="ss-drawer"><Inspector s={s} palette={palette} status={status} current={current} onClose={() => setTune(false)} /></div>
      )}
      {zen && (
        <div className="ss-zen-controls">
          <Transport playing={playing} compact />
          <button className="ss-icon-btn" onClick={() => setZen(false)} title="Leave zen (Esc)"><Icon d={I.zen} size={16} /></button>
        </div>
      )}
    </div>,
    document.body,
  );
}

export function render() {
  return <App />;
}
