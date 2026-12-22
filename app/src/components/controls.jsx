// Small, smooth form controls shared by the inspector.
import { setPath } from "../store.js";

export const Icon = ({ d, size = 18, fill = false, stroke = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {(Array.isArray(d) ? d : [d]).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

export const I = {
  back: "M15 18l-6-6 6-6",
  play: "M7 4.5v15l12.5-7.5z",
  pause: ["M7 4.5h3.5v15H7z", "M13.5 4.5H17v15h-3.5z"],
  next: ["M5 5l10 7-10 7z", "M18 5v14"],
  prev: ["M19 5L9 12l10 7z", "M6 5v14"],
  shuffle: ["M16 3h5v5", "M4 20L21 3", "M21 16v5h-5", "M15 15l6 6", "M4 4l5 5"],
  repeat: ["M17 1l4 4-4 4", "M3 11V9a4 4 0 0 1 4-4h14", "M7 23l-4-4 4-4", "M21 13v2a4 4 0 0 1-4 4H3"],
  heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z",
  dice: ["M4 4h16v16H4z", "M8.5 8.5h.01", "M15.5 15.5h.01", "M15.5 8.5h.01", "M8.5 15.5h.01", "M12 12h.01"],
  star: "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z",
  left: "M15 18l-6-6 6-6",
  right: "M9 18l6-6-6-6",
  zen: ["M8 3H5a2 2 0 0 0-2 2v3", "M21 8V5a2 2 0 0 0-2-2h-3", "M3 16v3a2 2 0 0 0 2 2h3", "M16 21h3a2 2 0 0 0 2-2v-3"],
  sidebarL: ["M3 4h18v16H3z", "M9 4v16"],
  sidebarR: ["M3 4h18v16H3z", "M15 4v16"],
  vol: ["M11 5L6 9H2v6h4l5 4z", "M15.5 8.5a5 5 0 0 1 0 7", "M19 5a10 10 0 0 1 0 14"],
  mute: ["M11 5L6 9H2v6h4l5 4z", "M23 9l-6 6", "M17 9l6 6"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.3-4.3"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.5 9a9 9 0 0 1 14.8-3.4L23 10", "M1 14l4.7 4.4A9 9 0 0 0 20.5 15"],
  copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
  save: ["M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z", "M17 21v-8H7v8", "M7 3v5h8"],
  undo: ["M3 7v6h6", "M21 17a9 9 0 0 0-15-6.7L3 13"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  tune: ["M3 7h11", "M18 7h3", "M3 17h6", "M13 17h8", "M16 4.5v5", "M11 14.5v5"],
};

export function Section({ title, children, right, open: open0 = true }) {
  const [open, setOpen] = React.useState(open0);
  return (
    <section className={"ss-section" + (open ? " open" : "")}>
      <header onClick={() => setOpen(!open)}>
        <span className="ss-chev">{open ? "▾" : "▸"}</span>
        <h3>{title}</h3>
        {right && <span className="ss-section-right" onClick={(e) => e.stopPropagation()}>{right}</span>}
      </header>
      {open && <div className="ss-section-body">{children}</div>}
    </section>
  );
}

export function Row({ label, hint, children }) {
  return (
    <div className="ss-row" title={hint || ""}>
      <label>{label}</label>
      <div className="ss-row-ctl">{children}</div>
    </div>
  );
}

/** Slider bound to a settings path. Double-click the value to type a number. */
export function Slider({ label, path, value, min, max, step = 0.01, unit = "", onChange, digits, hint }) {
  const [edit, setEdit] = React.useState(false);
  const set = (v) => (onChange ? onChange(v) : setPath(path, v));
  const pct = ((value - min) / (max - min)) * 100;
  const d = digits ?? (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
  return (
    <Row label={label} hint={hint}>
      <input className="ss-range" type="range" min={min} max={max} step={step} value={value} style={{ "--pct": `${Math.max(0, Math.min(100, pct))}%` }} onChange={(e) => set(Number(e.target.value))} />
      {edit ? (
        <input className="ss-num" autoFocus defaultValue={value} onBlur={(e) => { const v = Number(e.target.value); if (!isNaN(v)) set(v); setEdit(false); }} onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setEdit(false); }} />
      ) : (
        <span className="ss-val" onDoubleClick={() => setEdit(true)} title="Double-click to type">{Number(value).toFixed(d)}{unit}</span>
      )}
    </Row>
  );
}

export function Toggle({ label, path, value, onChange, hint }) {
  const set = (v) => (onChange ? onChange(v) : setPath(path, v));
  return (
    <Row label={label} hint={hint}>
      <button className={"ss-toggle" + (value ? " on" : "")} role="switch" aria-checked={!!value} onClick={() => set(!value)}><span /></button>
    </Row>
  );
}

export function Segmented({ label, path, value, options, onChange }) {
  const set = (v) => (onChange ? onChange(v) : setPath(path, v));
  const inner = (
    <div className="ss-seg">
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o];
        return <button key={v} className={value === v ? "on" : ""} onClick={() => set(v)}>{l}</button>;
      })}
    </div>
  );
  return label ? <Row label={label}>{inner}</Row> : inner;
}

export function Select({ label, path, value, options, onChange }) {
  const set = (v) => (onChange ? onChange(v) : setPath(path, v));
  return (
    <Row label={label}>
      <select className="ss-select" value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </Row>
  );
}

export function Color({ label, path, value, onChange, swatches }) {
  const set = (v) => (onChange ? onChange(v) : setPath(path, v));
  return (
    <Row label={label}>
      <div className="ss-color">
        {(swatches || []).filter(Boolean).slice(0, 5).map((c) => <button key={c} className="ss-swatch" style={{ background: c }} title={c} onClick={() => set(c)} />)}
        <label className="ss-swatch ss-swatch-pick" style={{ background: value }}>
          <input type="color" value={value} onChange={(e) => set(e.target.value)} />
        </label>
        <input className="ss-hex" value={value} onChange={(e) => /^#[0-9a-f]{6}$/i.test(e.target.value) && set(e.target.value)} />
      </div>
    </Row>
  );
}

export const Btn = ({ children, onClick, icon, title, primary, small, active, disabled }) => (
  <button className={"ss-btn" + (primary ? " primary" : "") + (small ? " small" : "") + (active ? " active" : "")} onClick={onClick} title={title} disabled={disabled}>
    {icon && <Icon d={icon} size={small ? 14 : 16} />}
    {children && <span>{children}</span>}
  </button>
);

/** Fixed-row-height virtual list: renders only what is on screen. */
export function VirtualList({ items, rowHeight, render, className, scrollToIndex }) {
  const ref = React.useRef(null);
  const [top, setTop] = React.useState(0);
  const [h, setH] = React.useState(600);
  React.useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  React.useEffect(() => {
    if (scrollToIndex == null || scrollToIndex < 0 || !ref.current) return;
    const el = ref.current, y = scrollToIndex * rowHeight;
    if (y < el.scrollTop || y > el.scrollTop + el.clientHeight - rowHeight) el.scrollTo({ top: y - el.clientHeight / 3, behavior: "smooth" });
  }, [scrollToIndex]);
  const first = Math.max(0, Math.floor(top / rowHeight) - 6);
  const last = Math.min(items.length, Math.ceil((top + h) / rowHeight) + 6);
  return (
    <div ref={ref} className={"ss-vlist " + (className || "")} onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
      <div style={{ height: items.length * rowHeight, position: "relative" }}>
        {items.slice(first, last).map((it, i) => (
          <div key={it.key ?? it.uri ?? it.name ?? first + i} className="ss-vrow" style={{ top: (first + i) * rowHeight, height: rowHeight }}>
            {render(it, first + i)}
          </div>
        ))}
      </div>
    </div>
  );
}
