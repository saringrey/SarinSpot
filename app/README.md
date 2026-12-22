# sarinspotify

A MilkDrop visualizer and alternate paned player for Spotify, as a Spicetify custom app.
Opening **sarinspotify** in Spotify's sidebar takes over the whole window:

- **Center**: MilkDrop visuals via [butterchurn](https://github.com/jberg/butterchurn), ~400 presets, with the now-playing card (art, title, artist, album/context, like, seek) framed over them.
- **Browse pane** (right, compact): all your Liked Songs (searchable, click to play in the Liked Songs context) and Up next.
- **Tune drawer**: Presets, Art, Color, Audio, Edit, Interface, pulled over the right side. Every setting persists.
- **Transport** (bottom): shuffle/prev/play/next/repeat and volume.

## Audio

Spotify won't let pages hear its audio, so the waveform comes from a local bridge based on
[Dr1mS/spicetify-vizualizer](https://github.com/Dr1mS/spicetify-vizualizer) (`spotify-tap` → `viz-bridge`, `ws://127.0.0.1:8787/pcm`),
which runs as the launchd agent `io.github.dr1ms.viz-bridge`. Without it, a demo signal is used.

## Keys

Space play/pause · ←/→ preset · R random · S star · Z zen · T or ] tune drawer · [ browse pane · Esc close drawer / leave zen / back to Spotify

## Develop

```sh
npm install
npm run install-app     # build, copy to Spicetify CustomApps, spicetify apply
npm run build && node scripts/dev-push.mjs   # hot-swap into running Spotify (started with --remote-debugging-port=9229)
```

In Spotify's DevTools, `window.__sarinspotify` is the engine (`.load(name)`, `.random()`, `.viz`).
