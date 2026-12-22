// Thin wrappers over Spicetify's player / library APIs, as React hooks.
const P = () => Spicetify.Player;

export const imgUrl = (u) => (!u ? "" : u.startsWith("spotify:image:") ? "https://i.scdn.co/image/" + u.slice(14) : u);

export function trackInfo() {
  const d = P().data;
  const item = d?.item;
  if (!item) return null;
  const m = item.metadata || {};
  return {
    uri: item.uri,
    title: m.title || item.name || "",
    artist: m.artist_name || (item.artists || []).map((a) => a.name).join(", "),
    album: m.album_title || item.album?.name || "",
    art: imgUrl(m.image_xlarge_url || m.image_large_url || m.image_url),
    artSmall: imgUrl(m.image_small_url || m.image_url),
    duration: Number(m.duration) || d.duration || 0,
    context: d?.context?.metadata?.context_description || "",
  };
}

/** Re-renders on song change and play/pause. */
export function useTrack() {
  const [state, setState] = React.useState(() => ({ track: trackInfo(), playing: P().isPlaying?.() ?? false }));
  React.useEffect(() => {
    const upd = () => setState({ track: trackInfo(), playing: P().isPlaying?.() ?? false });
    P().addEventListener("songchange", upd);
    P().addEventListener("onplaypause", upd);
    const t = setInterval(upd, 4000); // shuffle/heart can change without events
    return () => { P().removeEventListener("songchange", upd); P().removeEventListener("onplaypause", upd); clearInterval(t); };
  }, []);
  return state;
}

/** Album colors (Spicetify.colorExtractor) for the current track. */
export function usePalette(uri) {
  const [pal, setPal] = React.useState(null);
  React.useEffect(() => {
    let live = true;
    if (!uri) return;
    Spicetify.colorExtractor(uri).then((c) => live && setPal(c)).catch(() => live && setPal(null));
    return () => { live = false; };
  }, [uri]);
  return pal;
}

// --- liked songs -------------------------------------------------------------
let likedCache = null;
export async function loadLiked(force) {
  if (likedCache && !force) return likedCache;
  const r = await Spicetify.Platform.LibraryAPI.getTracks({ limit: 50000, offset: 0 });
  likedCache = (r.items || []).map((t, index) => ({
    index,
    uri: t.uri,
    title: t.name,
    artist: (t.artists || []).map((a) => a.name).join(", "),
    album: t.album?.name || "",
    art: imgUrl((t.album?.images || []).find((i) => i.label === "small")?.url || t.album?.images?.[0]?.url),
    duration: t.duration?.milliseconds || 0,
    addedAt: t.addedAt,
    playable: t.isPlayable !== false,
  }));
  return likedCache;
}

export const likedContextUri = () => `spotify:user:${Spicetify.Platform.username}:collection`;

export async function playLiked(track) {
  try {
    await Spicetify.Platform.PlayerAPI.play({ uri: likedContextUri() }, { featureIdentifier: "your_library" }, { skipTo: { uri: track.uri, index: track.index } });
  } catch (e) {
    console.warn("[sarinspotify] context play failed, playing track alone", e);
    await Spicetify.Player.playUri(track.uri);
  }
}

export function queueTracks() {
  const q = Spicetify.Queue;
  return (q?.nextTracks || [])
    .filter((t) => t.contextTrack?.uri && !t.contextTrack.uri.startsWith("spotify:delimiter"))
    .slice(0, 80)
    .map((t, i) => {
      const m = t.contextTrack.metadata || {};
      return { key: (t.contextTrack.uid || "") + i, uri: t.contextTrack.uri, uid: t.contextTrack.uid, title: m.title || "", artist: m.artist_name || "", art: imgUrl(m.image_url), duration: Number(m.duration) || 0, provider: t.provider };
    });
}

export const fmtTime = (ms) => {
  if (!ms || ms < 0) return "0:00";
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
