# webcodecs-3d-demo

**Zero-WebGL, zero-upload browser 3D screen recorder & 720p30 MP4 studio** — MIT licensed, runs 100% locally in your browser using Canvas 2D + WebCodecs + `mediabunny`.

![Before & After 3D Screen Recording Comparison](./assets/demo-comparison.gif)

👉 **Live Demo (GitHub Pages, no sign-up):** **[https://aisuyue.github.io/webcodecs-3d-demo/](https://aisuyue.github.io/webcodecs-3d-demo/)**

---

## Features (100% Local, MIT)

- **Browser Screen Capture (`getDisplayMedia`)** — Record your screen or tab directly in the browser with live 3D preview.
- **Local Video Import** — Drag & drop `.mp4`, `.webm`, or `.mov` recordings (up to 60s) with zero server uploads.
- **Zero-WebGL 3D Perspective Compositor (`src/perspective3d.js`, `src/compositor.js`)** — Adjust Pitch, Yaw, Orbit Sway, Aurora Wallpapers, Window Frame (`macOS Browser`, `Clean Rounded`, `None`), Padding, and Grid Subdivision.
- **Real 720p30 Local MP4 Export (`src/exporter.js`)** — Encodes `1280×720` @ `30fps` H.264 MP4 locally via WebCodecs + `mediabunny` (`CanvasSource` + `Mp4OutputFormat`).
- **WebCodecs H.264 Fallback Probe (`src/encoderProbe.js`)** — Probes `VideoEncoder.isConfigSupported()` across `prefer-hardware` → `no-preference` (High → Main H.264 profiles) so exports work cleanly on laptops, VMs, and headless browsers.

---

## How It Works

1. **Unified Offscreen Compositing**: Instead of projecting window borders, video frames, and chrome bars separately (which causes floating-point seam gaps under steep 3D angles), everything is composited onto a single offscreen canvas first, then projected onto a subdivided 3D triangle mesh with `0.55px` polygon expansion.
2. **Hardware → Software Encoder Fallback**: Hardcoding `hardwareAcceleration: 'prefer-hardware'` throws immediately on machines without hardware H.264 encoders. Probing `VideoEncoder.isConfigSupported()` in priority order guarantees graceful execution everywhere.
3. **Zero-Server Muxing**: Frames are stepped monotonically via `mediabunny` `CanvasSink` and muxed in-memory with `Mp4OutputFormat({ fastStart: 'in-memory' })`.

---

## Quick Start

```bash
npm install
npm run dev
```

Build for production / GitHub Pages:

```bash
npm run build
```

---

## Looking for a Hosted Version with 1080p60 & Timeline Editing?

If you want a hosted, zero-setup studio with **1080p60 export, multi-keyframe zoom timeline, 0.5x–4x speed ramps, anchored callouts, and original audio + BGM mixing**, check out **[LaunchReel](https://suyuelab.com/launchreel/?ref=github_oss)** (built on this engine; deep-dive architecture writeup: [How We Built a Zero-WebGL, Zero-FFmpeg 3D Screen Demo Studio](https://suyuelab.com/blog/webcodecs-3d-demo-studio/)).

## License

MIT
