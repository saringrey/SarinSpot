// The visual stage: MilkDrop canvas + album art layers + color overlays + toasts.
import { getEngine } from "../engine.js";
import { shortName } from "../presets.js";

export function Stage({ s, track, palette, rect }) {
  const host = React.useRef(null);
  const root = React.useRef(null);
  const engine = getEngine();
  const [toast, setToast] = React.useState(null);

  // Mount the persistent canvas, keep it sized, run the loop while visible.
  React.useEffect(() => {
    host.current.appendChild(engine.canvas);
    const ro = new ResizeObserver(() => engine.resize(host.current.clientWidth, host.current.clientHeight));
    ro.observe(host.current);
    engine.pulseEls.add(root.current);
    engine.start();
    return () => { ro.disconnect(); engine.pulseEls.delete(root.current); engine.stop(); };
  }, []);

  // Preset name toast.
  React.useEffect(() => engine.onPreset((name) => {
    if (!s.ui.presetToast) return;
    setToast({ name, k: Date.now() });
  }), [s.ui.presetToast]);
  React.useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  const a = s.art, c = s.color;
  const tint = c.tintFromArt && palette ? palette.VIBRANT || palette.PROMINENT || c.tint : c.tint;
  const style = rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { inset: 0 };
  const cornerPos = { "top-left": { top: "6%", left: "5%" }, "top-right": { top: "6%", right: "5%" }, "bottom-left": { bottom: "6%", left: "5%" }, "bottom-right": { bottom: "6%", right: "5%" } }[a.corner] || {};
  const artVars = { "--art-size": `${a.size}`, "--art-radius": `${a.radius}px`, "--art-opacity": a.opacity, "--art-shadow": a.shadow, "--art-pulse": a.pulse, "--art-glow": a.glow, "--art-spin": a.spin ? `${360 / Math.abs(a.spin)}s` : "0s", "--art-dir": a.spin < 0 ? "reverse" : "normal", mixBlendMode: a.blend };

  return (
    <div ref={root} className={"ss-stage" + (rect ? " framed" : "")} style={style}>
      {track?.art && a.mode === "background" && (
        <div className="ss-art-bg" style={{ backgroundImage: `url(${track.art})`, filter: `blur(${a.bgBlur}px) saturate(1.3)`, opacity: a.bgOpacity }} />
      )}
      <div ref={host} className="ss-canvas-host" style={a.mode === "background" ? { mixBlendMode: "screen" } : null} />
      {c.tintAmount > 0 && <div className="ss-tint" style={{ background: tint, opacity: c.tintAmount, mixBlendMode: c.tintBlend }} />}
      {c.vignette > 0 && <div className="ss-vignette" style={{ "--v": c.vignette }} />}
      {track?.art && (a.mode === "center" || a.mode === "corner") && (
        <div className={"ss-art ss-art-" + a.mode} style={{ ...artVars, ...(a.mode === "corner" ? cornerPos : null) }}>
          <div className="ss-art-spin">
            <img key={track.art} src={track.art} alt="" draggable={false} />
          </div>
          {a.reflect && <img className="ss-art-reflect" src={track.art} alt="" draggable={false} />}
        </div>
      )}
      {toast && <div key={toast.k} className="ss-toast">{shortName(toast.name)}</div>}
    </div>
  );
}
