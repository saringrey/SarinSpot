// Live MilkDrop preset editor: every base value, every equation, every shader,
// and the raw JSON. Changes preview live; save keeps them as your own preset.
import { getEngine } from "../engine.js";
import { allPresets, clonePreset, shortName } from "../presets.js";
import { myPresets, useStore } from "../store.js";
import { Section, Btn, I } from "./controls.jsx";

const CODE = [
  ["init_eqs_str", "Init equations", "Run once when the preset loads."],
  ["frame_eqs_str", "Per-frame equations", "Run every frame: bass, mid, treb, time, q1..q32…"],
  ["pixel_eqs_str", "Per-vertex equations", "Run per mesh point: x, y, rad, ang, zoom, rot…"],
  ["warp", "Warp shader", "HLSL-ish warp shader (MilkDrop 2)."],
  ["comp", "Composite shader", "Final composite shader (MilkDrop 2)."],
];

// Scrub a number by dragging the label left/right (shift = fine).
function NumField({ k, value, onChange }) {
  const start = React.useRef(null);
  const step = Math.abs(value) >= 10 ? 0.5 : Math.abs(value) >= 1 ? 0.02 : 0.002;
  return (
    <div className="ss-num-row">
      <label
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, v: value }; }}
        onPointerMove={(e) => { if (!start.current) return; const d = (e.clientX - start.current.x) * step * (e.shiftKey ? 0.1 : 1); onChange(+(start.current.v + d).toFixed(5)); }}
        onPointerUp={() => (start.current = null)}
        title="Drag to scrub · Shift for fine"
      >{k}</label>
      <input className="ss-num" type="number" step={step} value={value} onChange={(e) => e.target.value !== "" && onChange(Number(e.target.value))} />
    </div>
  );
}

export function PresetEditor({ current }) {
  const engine = getEngine();
  const mine = useStore(myPresets);
  const [draft, setDraft] = React.useState(null);
  const [dirty, setDirty] = React.useState(false);
  const [filter, setFilter] = React.useState("");
  const [json, setJson] = React.useState("");
  const [err, setErr] = React.useState(null);
  const [saveName, setSaveName] = React.useState("");
  const applyT = React.useRef(0);

  const reset = React.useCallback(() => {
    const e = allPresets().get(current);
    if (!e) return setDraft(null);
    const d = clonePreset(e.preset);
    d.baseVals = { ...(engine.viz.baseValsDefaults || {}), ...(d.baseVals || {}) };
    setDraft(d); setDirty(false); setErr(null);
    setSaveName(e.pack === "mine" ? current : `${current} (edit)`);
    setJson(JSON.stringify(clonePreset(e.preset), null, 2));
  }, [current]);
  React.useEffect(reset, [current]);

  const apply = (d, now) => {
    clearTimeout(applyT.current);
    const run = () => { try { engine.loadObject(d, 0); setErr(null); } catch (e) { setErr(String(e.message || e)); } };
    now ? run() : (applyT.current = setTimeout(run, 120));
  };
  const update = (fn) => { setDraft((d) => { const n = fn(clonePreset(d)); apply(n); return n; }); setDirty(true); };

  if (!draft) return <div className="ss-empty">Pick a preset to edit it.</div>;

  const keys = Object.keys(draft.baseVals).filter((k) => k !== "rating" && k.toLowerCase().includes(filter.toLowerCase())).sort();
  const save = () => {
    const name = saveName.trim();
    if (!name) return;
    myPresets.set((m) => ({ ...m, [name]: clonePreset(draft) }));
    setDirty(false);
    setTimeout(() => engine.load(name, 0), 0);
  };

  return (
    <div className="ss-editor">
      <div className="ss-editor-head">
        <div className="ss-editor-name" title={current}>{shortName(current)}{dirty && <span className="ss-dirty"> · edited</span>}</div>
        <div className="ss-btnrow">
          <Btn small icon={I.undo} onClick={() => { reset(); engine.load(current, 0, { record: false }); }} title="Discard edits">Revert</Btn>
          <Btn small icon={I.copy} onClick={() => navigator.clipboard?.writeText(JSON.stringify(clonePreset(draft), null, 2))} title="Copy preset JSON">Copy</Btn>
        </div>
        <div className="ss-save">
          <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Preset name" />
          <Btn small primary icon={I.save} onClick={save}>Save</Btn>
          {mine[current] && <Btn small icon={I.trash} title="Delete this saved preset" onClick={() => { myPresets.set((m) => { const n = { ...m }; delete n[current]; return n; }); engine.random(); }} />}
        </div>
        {err && <div className="ss-error">{err}</div>}
      </div>

      <Section title={`Base values (${keys.length})`}>
        <input className="ss-filter" placeholder="Filter: zoom, rot, decay, wave_…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <div className="ss-num-grid">
          {keys.map((k) => <NumField key={k} k={k} value={draft.baseVals[k]} onChange={(v) => update((d) => { d.baseVals[k] = v; return d; })} />)}
        </div>
      </Section>

      {CODE.map(([k, title, hint]) => (
        <Section key={k} title={title} open={false}>
          <div className="ss-hint">{hint}</div>
          <textarea className="ss-code" spellCheck={false} value={draft[k] || ""} onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, [k]: v })); setDirty(true); }} />
          <Btn small primary onClick={() => apply(draft, true)}>Apply</Btn>
        </Section>
      ))}

      <Section title={`Custom waves & shapes`} open={false}>
        <div className="ss-hint">Each wave/shape's base values and equations, as JSON.</div>
        <textarea className="ss-code" spellCheck={false} defaultValue={JSON.stringify({ waves: draft.waves || [], shapes: draft.shapes || [] }, null, 2)} key={current + "ws"}
          onBlur={(e) => { try { const o = JSON.parse(e.target.value); update((d) => ({ ...d, waves: o.waves, shapes: o.shapes })); } catch (x) { setErr("Waves/shapes JSON: " + x.message); } }} />
      </Section>

      <Section title="Raw preset JSON" open={false}>
        <div className="ss-hint">Paste any butterchurn preset JSON here and apply it.</div>
        <textarea className="ss-code" spellCheck={false} value={json} onChange={(e) => setJson(e.target.value)} />
        <Btn small primary onClick={() => { try { const o = JSON.parse(json); o.baseVals = { ...(engine.viz.baseValsDefaults || {}), ...(o.baseVals || {}) }; setDraft(o); setDirty(true); apply(o, true); } catch (x) { setErr("JSON: " + x.message); } }}>Apply JSON</Btn>
      </Section>
    </div>
  );
}
