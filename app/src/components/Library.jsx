// Browse pane (right, compact): Liked Songs (virtualized, searchable, click to
// play) and the queue. The current track lives in the center, not here.
import { loadLiked, playLiked, queueTracks, fmtTime } from "../spotify.js";
import { setPath } from "../store.js";
import { Icon, I, VirtualList, Segmented } from "./controls.jsx";


function TrackRow({ t, active, playing, onPlay, n }) {
  return (
    <button className={"ss-track" + (active ? " active" : "") + (t.playable === false ? " dim" : "")} onClick={(e) => e.detail <= 1 && onPlay()} title={`${t.title} — ${t.artist}`}>
      <span className="ss-track-art">
        {t.art ? <img src={t.art} alt="" loading="lazy" draggable={false} /> : <span className="ss-ph" />}
        <span className="ss-track-hover"><Icon d={active && playing ? I.pause : I.play} size={14} fill /></span>
        {active && playing && <span className="ss-eq"><i /><i /><i /></span>}
      </span>
      <span className="ss-track-text">
        <span className="ss-track-title">{t.title}</span>
        <span className="ss-track-artist">{t.artist}</span>
      </span>
      <span className="ss-track-dur">{n != null ? n : fmtTime(t.duration)}</span>
    </button>
  );
}

export function Library({ s, track, playing, compact }) {
  const tab = s.tabs.library;
  const ROW = compact ? 46 : 54;
  const [liked, setLiked] = React.useState(null);
  const [err, setErr] = React.useState(null);
  const [q, setQ] = React.useState("");
  const [queue, setQueue] = React.useState(queueTracks);

  const refresh = React.useCallback((force) => {
    loadLiked(force).then(setLiked).catch((e) => setErr(String(e?.message || e)));
  }, []);
  React.useEffect(() => { refresh(false); }, []);
  React.useEffect(() => {
    if (tab !== "queue") return;
    const upd = () => setQueue(queueTracks());
    upd();
    const t = setInterval(upd, 2500);
    Spicetify.Player.addEventListener("songchange", upd);
    return () => { clearInterval(t); Spicetify.Player.removeEventListener("songchange", upd); };
  }, [tab]);

  const filtered = React.useMemo(() => {
    if (!liked) return [];
    const n = q.trim().toLowerCase();
    if (!n) return liked;
    return liked.filter((t) => t.title.toLowerCase().includes(n) || t.artist.toLowerCase().includes(n) || t.album.toLowerCase().includes(n));
  }, [liked, q]);

  const activeIdx = track ? filtered.findIndex((t) => t.uri === track.uri) : -1;
  const toggleOrPlay = (t) => (track?.uri === t.uri ? Spicetify.Player.togglePlay() : playLiked(t));

  return (
    <div className={"ss-pane ss-library" + (compact ? " compact" : "")}>
      <div className="ss-pane-head">
        <Segmented value={tab} onChange={(v) => setPath("tabs.library", v)} options={[["liked", `Liked${liked ? ` · ${liked.length}` : ""}`], ["queue", "Up next"]]} />
        {tab === "liked" && <button className="ss-icon-btn" title="Reload liked songs" onClick={() => refresh(true)}><Icon d={I.refresh} size={15} /></button>}
      </div>
      {tab === "liked" && (
        <>
          <div className="ss-search">
            <Icon d={I.search} size={15} />
            <input placeholder="Search liked songs" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <button className="ss-clear" onClick={() => setQ("")}>×</button>}
          </div>
          {err && <div className="ss-empty">Couldn't load liked songs: {err}</div>}
          {!liked && !err && <div className="ss-empty">Loading…</div>}
          {liked && !filtered.length && <div className="ss-empty">No matches.</div>}
          {liked && (
            <VirtualList items={filtered} rowHeight={ROW} scrollToIndex={q ? -1 : activeIdx} render={(t) => (
              <TrackRow t={t} active={track?.uri === t.uri} playing={playing} onPlay={() => toggleOrPlay(t)} />
            )} />
          )}
        </>
      )}
      {tab === "queue" && (
        <>
          <div className="ss-label">Next</div>
          {!queue.length && <div className="ss-empty">Nothing queued.</div>}
          <VirtualList items={queue} rowHeight={ROW} render={(t, i) => (
            <TrackRow t={t} n={i + 1} onPlay={() => Spicetify.Platform.PlayerAPI.skipTo?.({ uri: t.uri, uid: t.uid }).catch?.(() => {})} />
          )} />
        </>
      )}
    </div>
  );
}
