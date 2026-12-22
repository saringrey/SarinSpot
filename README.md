# SarinSpot

A Spotify theme and live MilkDrop visualizer with an alternate desktop player, built on
[Spicetify](https://spicetify.app).

- [`theme/`](theme): the SarinSpot theme. Three-pane layout, album-art palettes, WebGL backgrounds and a console-style player.
- [`app/`](app): `sarinspotify`, the visualizer and alternate player, a Spicetify custom app.

## Install

```sh
cd app && npm install && npm run install-app
cd ../theme && sh install.sh
```

## Audio bridge

The visualizer reads its waveform from a local WebSocket bridge based on
[Dr1mS/spicetify-vizualizer](https://github.com/Dr1mS/spicetify-vizualizer) (MIT). The macOS Core Audio
version of that bridge is not in this repo. Without a bridge, the visualizer runs on a demo signal.

## Credits

MilkDrop rendering by [butterchurn](https://github.com/jberg/butterchurn).
