// Right pane: everything is editable from here.
import { getEngine } from "../engine.js";
import { allPresets, PACKS, shortName } from "../presets.js";
import { setPath, favorites, myPresets, useStore, resetSettings, importSettings, settings } from "../store.js";
import { Section, Slider, Toggle, Segmented, Select, Color, Btn, Icon, I, VirtualList, Row } from "./controls.jsx";
import { PresetEditor } from "./PresetEditor.jsx";

const BLENDS = ["normal", "screen", "overlay", "soft-light", "hard-light", "multiply", "lighten", "darken", "color-dodge", "difference", "exclusion", "color", "hue", "luminosity"];

function PresetsTab({ s, current }) {
  const engine = getEngine();
  const favs = useStore(favorites);
  useStore(myPresets);
  const [q, setQ] = React.useState("");
  const [view, setView] = React.useState("all");
  const favSet = new Set(favs);
  const list = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    return [...allPresets().values()]
      .filter((p) => (view === "fav" ? favSet.has(p.name) : view === "all" ? true : p.pack === view))
      .filter((p) => !n || p.name.toLowerCase().includes(n))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [q, view, favs, current]);
  const toggleFav = (name) => favorites.set((f) => (f.includes(name) ? f.filter((x) => x !== name) : [...f, name]));
  const idx = list.findIndex((p) => p.name === current);
  return (
    <>
      <div className="ss-current">
        <div className="ss-current-label">Now showing</div>
        <div className="ss-current-name" title={current}>{current ? shortName(current) : "—"}</div>
        <div className="ss-btnrow">
          <Btn small icon={I.left} onClick={() => engine.step(-1)} title="Previous (←)" />
          <Btn small icon={I.dice} onClick={() => engine.random()} title="Random (R)">Random</Btn>
          <Btn small icon={I.right} onClick={() => engine.step(1)} title="Next (→)" />
          <Btn small icon={I.star} active={favSet.has(current)} onClick={() => current && toggleFav(current)} title="Favorite (S)">{favSet.has(current) ? "Starred" : "Star"}</Btn>
        </div>
      </div>
      <Section title="Cycling" open={false} right={<span className="ss-val">{s.presets.autoCycle ? `every ${s.presets.cycleSeconds}s` : "off"}</span>}>
        <Toggle label="Auto-cycle" path="presets.autoCycle" value={s.presets.autoCycle} />
        <Slider label="Every" path="presets.cycleSeconds" value={s.presets.cycleSeconds} min={5} max={180} step={1} unit="s" />
        <Slider label="Blend time" path="presets.blendTime" value={s.presets.blendTime} min={0} max={10} step={0.1} unit="s" />
        <Toggle label="New preset on track change" path="presets.cycleOnTrackChange" value={s.presets.cycleOnTrackChange} />
        <Toggle label="Shuffle order" path="presets.shuffle" value={s.presets.shuffle} />
        <Toggle label="Favorites only" path="presets.favoritesOnly" value={s.presets.favoritesOnly} />
        <Row label="Packs in rotation">
          <div className="ss-chips">
            {PACKS.map((p) => <button key={p.id} className={"ss-chip" + (s.presets.packs[p.id] !== false ? " on" : "")} onClick={() => setPath(`presets.packs.${p.id}`, s.presets.packs[p.id] === false)}>{p.label}</button>)}
          </div>
        </Row>
      </Section>
      <div className="ss-browser">
        <div className="ss-search">
          <Icon d={I.search} size={15} />
          <input placeholder={`Search ${allPresets().size} presets`} value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="ss-clear" onClick={() => setQ("")}>×</button>}
        </div>
        <div className="ss-chips scroll">
          {[["all", "All"], ["fav", `★ ${favs.length}`], ...PACKS.map((p) => [p.id, p.label])].map(([v, l]) => <button key={v} className={"ss-chip" + (view === v ? " on" : "")} onClick={() => setView(v)}>{l}</button>)}
        </div>
        <VirtualList className="ss-preset-list" items={list} rowHeight={34} scrollToIndex={q ? -1 : idx} render={(p) => (
          <div className={"ss-preset" + (p.name === current ? " active" : "")} onClick={() => engine.load(p.name)} title={p.name}>
            <span className="ss-preset-name">{shortName(p.name)}</span>
            <button className={"ss-star" + (favSet.has(p.name) ? " on" : "")} onClick={(e) => { e.stopPropagation(); toggleFav(p.name); }}><Icon d={I.star} size={13} fill={favSet.has(p.name)} /></button>
          </div>
        )} />
      </div>
    </>
  );
}

function ArtTab({ s }) {
  const a = s.art;
  return (
    <>
      <Section title="Album art">
        <Segmented label="Mode" path="art.mode" value={a.mode} options={[["off", "Off"], ["center", "Center"], ["corner", "Corner"], ["background", "Backdrop"]]} />
        {a.mode === "corner" && <Select label="Corner" path="art.corner" value={a.corner} options={[["top-left", "Top left"], ["top-right", "Top right"], ["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"]]} />}
        {(a.mode === "center" || a.mode === "corner") && (
          <>
            <Slider label="Size" path="art.size" value={a.size} min={8} max={80} step={1} unit="%" />
            <Slider label="Opacity" path="art.opacity" value={a.opacity} min={0} max={1} />
            <Slider label="Corner radius" path="art.radius" value={a.radius} min={0} max={200} step={1} unit="px" />
            <Slider label="Shadow" path="art.shadow" value={a.shadow} min={0} max={1} />
            <Slider label="Glow" path="art.glow" value={a.glow} min={0} max={1} hint="Colored halo that breathes with the music" />
            <Slider label="Beat pulse" path="art.pulse" value={a.pulse} min={0} max={1} />
            <Slider label="Spin" path="art.spin" value={a.spin} min={-90} max={90} step={1} unit="°/s" hint="Set radius to max for a spinning vinyl" />
            <Toggle label="Reflection" path="art.reflect" value={a.reflect} />
            <Select label="Blend" path="art.blend" value={a.blend} options={BLENDS} />
          </>
        )}
        {a.mode === "background" && (
          <>
            <Slider label="Backdrop opacity" path="art.bgOpacity" value={a.bgOpacity} min={0} max={1} />
            <Slider label="Backdrop blur" path="art.bgBlur" value={a.bgBlur} min={0} max={120} step={1} unit="px" />
          </>
        )}
      </Section>
    </>
  );
}

function ColorTab({ s, palette }) {
  const c = s.color;
  const sw = palette ? [palette.VIBRANT, palette.LIGHT_VIBRANT, palette.DARK_VIBRANT, palette.PROMINENT, palette.DESATURATED] : [];
  return (
    <>
      <Section title="Color grading">
        <Slider label="Hue shift" path="color.hue" value={c.hue} min={0} max={360} step={1} unit="°" />
        <Slider label="Hue cycle" path="color.hueCycle" value={c.hueCycle} min={-120} max={120} step={1} unit="°/s" />
        <Slider label="Saturation" path="color.saturate" value={c.saturate} min={0} max={3} />
        <Slider label="Brightness" path="color.brightness" value={c.brightness} min={0.2} max={2.5} />
        <Slider label="Contrast" path="color.contrast" value={c.contrast} min={0.2} max={2.5} />
        <Toggle label="Invert" path="color.invert" value={c.invert} />
        <Slider label="Vignette" path="color.vignette" value={c.vignette} min={0} max={1} />
      </Section>
      <Section title="Tint">
        <Slider label="Amount" path="color.tintAmount" value={c.tintAmount} min={0} max={1} />
        <Toggle label="Use album colors" path="color.tintFromArt" value={c.tintFromArt} />
        {!c.tintFromArt && <Color label="Tint color" path="color.tint" value={c.tint} swatches={sw} />}
        <Select label="Blend" path="color.tintBlend" value={c.tintBlend} options={BLENDS} />
      </Section>
      <Btn small icon={I.undo} onClick={() => setPath("color", { ...settings.get().color, hue: 0, hueCycle: 0, saturate: 1, brightness: 1, contrast: 1, invert: false, tintAmount: 0 })}>Reset grading</Btn>
    </>
  );
}

function AudioTab({ s, status }) {
  const engine = getEngine();
  const [fps, setFps] = React.useState(0);
  React.useEffect(() => { const t = setInterval(() => setFps(engine.fps), 1000); return () => clearInterval(t); }, []);
  return (
    <>
      <Section title="Audio">
        <Row label="Bridge"><span className={"ss-status " + status}>{status === "live" ? "Live · Spotify audio" : status === "connecting" ? "Connecting…" : "Offline"}</span></Row>
        {status !== "live" && <div className="ss-hint">The visualizer hears Spotify through the local audio bridge on port 8787. It starts with your login; if it is off, run <code>launchctl kickstart gui/$UID/io.github.dr1ms.viz-bridge</code>.</div>}
        <Slider label="Sensitivity" path="audio.gain" value={s.audio.gain} min={0.1} max={4} />
        <Toggle label="Demo signal when offline" path="audio.demoWhenOffline" value={s.audio.demoWhenOffline} />
      </Section>
      <Section title="Performance">
        <Row label="Frame rate"><span className="ss-val">{fps} fps</span></Row>
        <Slider label="Resolution" path="perf.resolution" value={s.perf.resolution} min={0.25} max={1.5} step={0.05} unit="×" />
        <Segmented label="Mesh detail" path="perf.mesh" value={s.perf.mesh} options={[[24, "Low"], [48, "Mid"], [64, "High"], [96, "Ultra"]]} />
        <Segmented label="FPS cap" path="perf.fpsCap" value={s.perf.fpsCap} options={[[30, "30"], [60, "60"], [0, "Max"]]} />
        <Toggle label="Anti-aliasing (FXAA)" path="perf.fxaa" value={s.perf.fxaa} />
      </Section>
    </>
  );
}

function UiTab({ s, palette }) {
  const u = s.ui;
  const [io, setIo] = React.useState("");
  const sw = palette ? [palette.VIBRANT, palette.LIGHT_VIBRANT, palette.PROMINENT] : [];
  return (
    <>
      <Section title="Look">
        <Toggle label="Accent from album" path="ui.accentFromArt" value={u.accentFromArt} />
        {!u.accentFromArt && <Color label="Accent" path="ui.accent" value={u.accent} swatches={sw} />}
        <Slider label="Glass opacity" path="ui.glass" value={u.glass} min={0} max={1} />
        <Slider label="Glass blur" path="ui.blur" value={u.blur} min={0} max={60} step={1} unit="px" />
        <Slider label="Roundness" path="ui.radius" value={u.radius} min={0} max={28} step={1} unit="px" />
        <Slider label="UI scale" path="ui.scale" value={u.scale} min={0.8} max={1.3} step={0.05} unit="×" />
      </Section>
      <Section title="Layout">
        <Toggle label="Visuals behind panes" path="ui.backdrop" value={u.backdrop} hint="Off = the visualizer only fills the center cell" />
        <Toggle label="Browse pane" path="ui.showRight" value={u.showRight} hint="Liked songs and the queue, right of the stage" />
        <Slider label="Browse width" path="ui.rightW" value={u.rightW} min={260} max={520} step={1} unit="px" />
        <Slider label="Zen: hide controls after" path="ui.idleHide" value={u.idleHide} min={1} max={15} step={1} unit="s" />
      </Section>
      <Section title="Overlays">
        <Toggle label="MilkDrop song title on change" path="ui.titleAnim" value={u.titleAnim} />
        <Toggle label="Preset name toast" path="ui.presetToast" value={u.presetToast} />
      </Section>
      <Section title="Keyboard" open={false}>
        <div className="ss-keys">
          {[["Space", "Play / pause"], ["← →", "Previous / next preset"], ["R", "Random preset"], ["S", "Star preset"], ["T", "Tune drawer"], ["Z", "Zen mode"], ["[", "Browse pane"], ["]", "Tune drawer"], ["Esc", "Close drawer / zen / back to Spotify"]].map(([k, v]) => <div key={k}><kbd>{k}</kbd><span>{v}</span></div>)}
        </div>
      </Section>
      <Section title="Settings file" open={false}>
        <div className="ss-btnrow">
          <Btn small icon={I.copy} onClick={() => { const t = JSON.stringify({ settings: settings.get(), favorites: favorites.get(), presets: myPresets.get() }, null, 2); setIo(t); navigator.clipboard?.writeText(t); }}>Export</Btn>
          <Btn small onClick={() => { try { const o = JSON.parse(io); if (o.settings) importSettings(o.settings); if (o.favorites) favorites.set(o.favorites); if (o.presets) myPresets.set((m) => ({ ...m, ...o.presets })); } catch (e) { setIo("Invalid JSON: " + e.message); } }}>Import</Btn>
          <Btn small icon={I.undo} onClick={() => confirm("Reset all sarinspotify settings? Favorites and saved presets are kept.") && resetSettings()}>Reset all</Btn>
        </div>
        <textarea className="ss-code short" value={io} onChange={(e) => setIo(e.target.value)} placeholder="Export copies here (and to the clipboard). Paste to import." />
      </Section>
    </>
  );
}

const TABS = [["presets", "Presets"], ["art", "Art"], ["color", "Color"], ["audio", "Audio"], ["edit", "Edit"], ["ui", "Interface"]];

export function Inspector({ s, palette, status, current, onClose }) {
  const tab = s.tabs.inspector;
  return (
    <div className="ss-pane ss-inspector">
      <div className="ss-inspector-top">
        <div className="ss-tabs">
          {TABS.map(([v, l]) => <button key={v} className={tab === v ? "on" : ""} onClick={() => setPath("tabs.inspector", v)}>{l}</button>)}
        </div>
        {onClose && <button className="ss-icon-btn" onClick={onClose} title="Close (Esc)"><Icon d={I.close} size={15} /></button>}
      </div>
      <div className={"ss-inspector-body" + (tab === "presets" ? " flex" : "")}>
        {tab === "presets" && <PresetsTab s={s} current={current} />}
        {tab === "art" && <ArtTab s={s} />}
        {tab === "color" && <ColorTab s={s} palette={palette} />}
        {tab === "audio" && <AudioTab s={s} status={status} />}
        {tab === "edit" && <PresetEditor current={current} />}
        {tab === "ui" && <UiTab s={s} palette={palette} />}
      </div>
    </div>
  );
}
