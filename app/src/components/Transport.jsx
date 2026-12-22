// Bottom bar: transport controls and volume. The track and its seek bar live in
// the center now-playing card; zen's compact bar gets a seek bar too.
import { fmtTime } from "../spotify.js";
import { Icon, I } from "./controls.jsx";

const P = () => Spicetify.Player;

export function Progress() {
  const bar = React.useRef(null), fill = React.useRef(null), cur = React.useRef(null), dur = React.useRef(null);
  const drag = React.useRef(null);
  React.useEffect(() => {
    let raf;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const d = P().getDuration?.() || 0;
      const p = drag.current != null ? drag.current * d : P().getProgress?.() || 0;
      const f = d ? Math.min(1, p / d) : 0;
      if (fill.current) fill.current.style.transform = `scaleX(${f})`;
      if (bar.current) bar.current.style.setProperty("--p", `${f * 100}%`);
      if (cur.current) cur.current.textContent = fmtTime(p);
      if (dur.current) dur.current.textContent = fmtTime(d);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  const frac = (e) => { const r = bar.current.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = frac(e);
  };
  const move = (e) => { if (drag.current != null) drag.current = frac(e); };
  const up = (e) => { if (drag.current == null) return; const f = frac(e); drag.current = null; P().seek(Math.round(f * (P().getDuration() || 0))); };
  return (
    <div className="ss-progress">
      <span ref={cur} className="ss-time" />
      <div ref={bar} className="ss-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <div className="ss-bar-track"><div ref={fill} className="ss-bar-fill" /></div>
        <div className="ss-bar-knob" />
      </div>
      <span ref={dur} className="ss-time" />
    </div>
  );
}

function Volume() {
  const [v, setV] = React.useState(() => P().getVolume?.() ?? 1);
  const [prev, setPrev] = React.useState(0.7);
  React.useEffect(() => { const t = setInterval(() => setV(P().getVolume?.() ?? 1), 1500); return () => clearInterval(t); }, []);
  const set = (x) => { setV(x); P().setVolume(x); };
  return (
    <div className="ss-volume">
      <button className="ss-icon-btn" onClick={() => (v > 0 ? (setPrev(v), set(0)) : set(prev || 0.7))} title={v > 0 ? "Mute" : "Unmute"}><Icon d={v > 0 ? I.vol : I.mute} size={17} /></button>
      <input className="ss-range" type="range" min={0} max={1} step={0.01} value={v} style={{ "--pct": `${v * 100}%` }} onChange={(e) => set(Number(e.target.value))} />
    </div>
  );
}

export function Transport({ playing, compact }) {
  const [, force] = React.useReducer((x) => x + 1, 0);
  const shuffle = P().getShuffle?.(), repeat = P().getRepeat?.() ?? 0;
  const act = (f) => () => { f(); setTimeout(force, 120); };
  return (
    <div className={"ss-transport" + (compact ? " compact" : "")}>
      <div className="ss-transport-main">
        {compact && <Progress />}
        <div className="ss-buttons">
          <button className={"ss-icon-btn" + (shuffle ? " on" : "")} onClick={act(() => P().toggleShuffle())} title="Shuffle"><Icon d={I.shuffle} size={16} /></button>
          <button className="ss-icon-btn" onClick={() => P().back()} title="Previous"><Icon d={I.prev} size={18} fill /></button>
          <button className="ss-play" onClick={() => P().togglePlay()} title={playing ? "Pause" : "Play"}><Icon d={playing ? I.pause : I.play} size={18} fill /></button>
          <button className="ss-icon-btn" onClick={() => P().next()} title="Next"><Icon d={I.next} size={18} fill /></button>
          <button className={"ss-icon-btn" + (repeat ? " on" : "")} onClick={act(() => P().toggleRepeat())} title={["Repeat off", "Repeat all", "Repeat one"][repeat]}>
            <Icon d={I.repeat} size={16} />{repeat === 2 && <span className="ss-one">1</span>}
          </button>
        </div>
      </div>
      <div className="ss-right"><Volume /></div>
    </div>
  );
}
