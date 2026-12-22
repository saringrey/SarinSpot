# SarinSpot

A Spicetify theme: three floating glass panes (Your Library · main view · Now Playing)
and a floating player, over a background that follows the current album cover.

- **Splash**: “sarin spot” on launch, over the current song's cover.
- **Album sync**: background art crossfades on every track; accent colors come from the cover.
- **Top bar**: Visualize (Sarin visualizer in the center pane, with a shimmer), quick accent / FX buttons and Settings, right of the search bar.
- **Terminal language**: neutral zinc chrome, one accent used only for state, hairline borders, notched corners, mono labels.
- **Player**: a compact, opaque console strip with a signal edge that runs while playing; style, color, size, padding, width, offset and playback bar are all in Settings → Player.
- **Background FX**: Off / Subtle / Decay / Max presets (gentler since v6), or tune scanlines, scan bar, grid, dither, grain, vignette, flicker and glitch one by one.
- **Shaders**: a WebGL layer over the background, tinted with the accent: Starfield, Dither, Nebula, Topo, Rain, Tunnel. Strength, speed and resolution in Settings → Background; reacts to music when the audio bridge is on.
- **Progress bar styles**: Accent, Gradient (two colors you pick), Album art, Cat (a pixel cat walks the playhead), Tron (light cycle and trail), Wave (oscilloscope). Settings → Player.
- **Canvas pane**: the right pane shows only the track's Canvas video, stretched to fill it, or the cover slowly panning when there's no Canvas. Settings → Panes.
- **Ambient mode**: hides the UI and leaves the background, shader and a small track readout (top-bar button or ⌥A).
- **Shortcuts**: ⌥V visualizer · ⌥A ambient · ⌥F FX preset · ⌥S shader · ⌥P progress style · ⌥, settings.
- **Motion**: CRT power-on at launch, scan / fade / glitch page transitions, typed titles, drawn-in hover brackets and list rails.
- **Top bar**: slim (height adjustable) and auto-hiding: it slides away and returns when the pointer touches the top edge or search gets focus. Settings → Layout → Top bar.
- **Accent**: taken from the current album cover by default (falls back to reading the cover pixels when Spicetify's color extractor returns nothing).
- **Settings**: searchable; Style, Background, Background FX, Layout, Player, Panes, Motion, Splash, Visualizer, Extras, Backup.

The visualizer is the `sarinspotify` custom app in [`../app`](../app). Music reactivity uses a local
audio bridge based on [Dr1mS/spicetify-vizualizer](https://github.com/Dr1mS/spicetify-vizualizer).

```sh
sh install.sh            # copy to Spicetify Themes, select it, apply
sh install.sh --revert   # back to the Marketplace theme
node dev-push.mjs        # dev: hot-swap user.css/theme.js into running Spotify
```
