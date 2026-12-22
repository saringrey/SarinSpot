// Center overlay: the current track, framed over the visuals as the centerpiece.
import { Icon, I } from "./controls.jsx";
import { Progress } from "./Transport.jsx";

const P = () => Spicetify.Player;

export function NowPlaying({ track }) {
  const [, force] = React.useReducer((x) => x + 1, 0);
  const heart = P().getHeart?.();
  const meta = [track?.album, track?.context].filter(Boolean).join(" · ");
  return (
    <div className="ss-np" onDoubleClick={(e) => e.stopPropagation()}>
      <div className="ss-np-main">
        {track?.art
          ? <img className="ss-np-art" src={track.artSmall || track.art} alt="" draggable={false} />
          : <div className="ss-np-art ss-ph" />}
        <div className="ss-np-text">
          <div className="ss-np-title" title={track?.title}>{track?.title || "Nothing playing"}</div>
          <div className="ss-np-artist">{track?.artist}</div>
          {meta && <div className="ss-np-meta" title={meta}>{meta}</div>}
        </div>
        <div className="ss-np-actions">
          <button className={"ss-icon-btn ss-heart" + (heart ? " on" : "")} onClick={() => { P().toggleHeart(); setTimeout(force, 150); }} title={heart ? "Remove from Liked Songs" : "Save to Liked Songs"}>
            <Icon d={I.heart} size={18} fill={heart} />
          </button>
        </div>
      </div>
      <Progress />
    </div>
  );
}
