// Audio input for butterchurn. Spotify plays audio natively, so the page can't
// hear it: the waveform comes from the local bridge (spotify-tap -> viz-bridge,
// ws://127.0.0.1:8787/pcm), 1024 stereo samples as bytes centered on 128.
// When the bridge is offline a synthetic "demo" signal keeps things moving.

const SIZE = 1024;

export class PcmBus {
  constructor(url) {
    this.url = url;
    this.L = new Uint8Array(SIZE).fill(128);
    this.R = new Uint8Array(SIZE).fill(128);
    this.status = "connecting"; // connecting | live | offline
    this.lastRecv = 0;
    this.frames = 0;
    this.retry = 0;
    this.closed = false;
    this.listeners = new Set();
    this.connect();
  }

  onStatus(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  setStatus(s) { if (s !== this.status) { this.status = s; this.listeners.forEach((f) => f(s)); } }

  connect() {
    if (this.closed) return;
    let ws;
    try { ws = new WebSocket(this.url); } catch { return this.later(); }
    this.ws = ws;
    ws.binaryType = "arraybuffer";
    // Connected = live, even while paused (the bridge only sends while audio flows).
    ws.onopen = () => { this.retry = 0; this.setStatus("live"); };
    ws.onmessage = (e) => {
      if (typeof e.data === "string") return;
      const u = new Uint8Array(e.data);
      if (u.length !== SIZE * 2) return;
      this.L.set(u.subarray(0, SIZE));
      this.R.set(u.subarray(SIZE));
      this.lastRecv = performance.now();
      this.frames++;
      this.setStatus("live");
    };
    ws.onclose = () => { this.ws = null; this.setStatus("offline"); this.later(); };
    ws.onerror = () => {};
  }

  later() {
    if (this.closed || this.timer) return;
    const delay = Math.min(5000, 400 * 2 ** this.retry++);
    this.timer = setTimeout(() => { this.timer = 0; this.connect(); }, delay);
  }

  setUrl(url) { if (url === this.url) return; this.url = url; this.ws?.close(); }

  get fresh() { return performance.now() - this.lastRecv < 400; }

  close() { this.closed = true; clearTimeout(this.timer); this.ws?.close(); }
}

/** Fills L/R/mono with gain applied, or a demo signal when there is no audio. */
export class LevelSource {
  constructor(bus) {
    this.bus = bus;
    this.mono = new Uint8Array(SIZE);
    this.L = new Uint8Array(SIZE);
    this.R = new Uint8Array(SIZE);
    this.levels = { timeByteArray: this.mono, timeByteArrayL: this.L, timeByteArrayR: this.R };
    this.energy = 0; // smoothed loudness 0..1
    this.avg = 0.05;
    this.beat = 0; // decaying beat pulse 0..1
    this.demoPhase = 0;
  }

  update(gain, demo, playing, dt) {
    const bus = this.bus;
    let sum = 0;
    if (bus.fresh) {
      for (let i = 0; i < SIZE; i++) {
        const l = (bus.L[i] - 128) * gain, r = (bus.R[i] - 128) * gain;
        const L = Math.max(-128, Math.min(127, l)), R = Math.max(-128, Math.min(127, r));
        this.L[i] = L + 128; this.R[i] = R + 128; this.mono[i] = (L + R) / 2 + 128;
        sum += ((L + R) / 256) ** 2;
      }
    } else if (demo && playing) {
      // Synthetic groove at 120 bpm: kick envelope + a few partials.
      this.demoPhase += dt;
      const t0 = this.demoPhase, beatT = (t0 * 2) % 1, kick = Math.exp(-beatT * 9);
      for (let i = 0; i < SIZE; i++) {
        const t = t0 + i / 48000;
        const v = (Math.sin(2 * Math.PI * 55 * t) * kick * 0.8 + Math.sin(2 * Math.PI * 220 * t + Math.sin(t * 3)) * 0.18 + Math.sin(2 * Math.PI * 1760 * t) * 0.05 * (1 - beatT)) * 90 * gain;
        const c = Math.max(-128, Math.min(127, v));
        this.L[i] = this.R[i] = this.mono[i] = c + 128;
        sum += (c / 128) ** 2;
      }
    } else {
      this.mono.fill(128); this.L.fill(128); this.R.fill(128);
    }
    const rms = Math.sqrt(sum / SIZE);
    this.energy += (rms - this.energy) * (rms > this.energy ? 0.5 : 0.08);
    this.avg += (this.energy - this.avg) * 0.01;
    if (this.energy > this.avg * 1.35 && this.energy > 0.04 && this.beat < 0.4) this.beat = 1;
    this.beat = Math.max(0, this.beat - dt * 3.2);
    return this.levels;
  }
}
