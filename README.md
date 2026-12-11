# webcodecs-3d-demo

**Zero-WebGL, zero-upload browser 3D screen recorder & 720p30 MP4 studio** — MIT-licensed reference engine powered by Canvas 2D, WebCodecs, and `mediabunny`, running 100% locally in your browser.

[![LaunchReel Live Demo](https://img.shields.io/badge/Live_Demo-LaunchReel_Studio-2563eb?style=for-the-badge)](https://suyuelab.com/launchreel/?ref=github_oss_readme)
[![OSS Sandbox](https://img.shields.io/badge/OSS_Sandbox-GitHub_Pages-0f172a?style=for-the-badge)](https://aisuyue.github.io/webcodecs-3d-demo/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)

![LaunchReel 3D Studio Workspace — Browser-Side WebCodecs Screen Recorder](https://suyuelab.com/launchreel/launchreel-studio-workspace.webp)

![Before & After 3D Screen Recording Comparison](./assets/demo-comparison.gif)

---

## Architecture Comparison: 100% Local WebCodecs vs. Cloud Transcoding

| Dimension | 100% Local WebCodecs (`webcodecs-3d-demo` / LaunchReel) | Cloud Transcoding / Server FFmpeg |
| :--- | :--- | :--- |
| **Privacy & Data** | **Zero upload** — raw screen recordings never leave your device | Must upload full-resolution video to third-party servers |
| **Encoding Pipeline** | Hardware-accelerated `VideoEncoder` (H.264) + `mediabunny` in-memory MP4 muxing | Server-side FFmpeg worker queues, storage buckets, and CDN egress |
| **3D Perspective** | Pure Canvas 2D subdivided triangle mesh (`0.55px` expansion, no WebGL context limits) | Heavy headless Chromium / WebGL / Puppeteer server rendering |
| **Startup & Cost** | Instant client-side export, **$0 server compute** | Queue wait times + per-minute cloud transcoding bills |
| **Fallback Resilience** | Probes `prefer-hardware` → `no-preference` (High → Main H.264) automatically | Tied to fixed server GPU/CPU instance profiles |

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

## Local Development

**Requirements:** Node.js 18+ and a browser with WebCodecs support (Chrome 94+, Edge 94+, or Safari 16.4+).

```bash
git clone https://github.com/AIsuyue/webcodecs-3d-demo.git
cd webcodecs-3d-demo
npm install
npm run dev
```

Build for production / static hosting:

```bash
npm run build
npm run preview
```

---

## Minimal Plug-and-Play WebCodecs MP4 Export Snippet

If you only need the core browser-side Canvas-to-MP4 export loop (without FFmpeg WASM), import [`probeAllEncoderCandidates`](./src/encoderProbe.js) and [`export720pMp4`](./src/exporter.js) or wire `mediabunny` + `VideoEncoder` directly:

```js
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny';
import { probeAllEncoderCandidates } from './src/encoderProbe.js';

export async function exportCanvasToMp4(canvas, { width = 1280, height = 720, fps = 30, frames = 90, drawFrame }) {
  const probe = await probeAllEncoderCandidates({ width, height, bitrate: 4_000_000, framerate: fps });
  if (!probe.selected) throw new Error('No supported H.264 VideoEncoder profile found.');

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    bitrate: 4_000_000,
    hardwareAcceleration: probe.selected.hardwareAcceleration,
  });

  output.addVideoTrack(videoSource, { frameRate: fps });
  await output.start();

  for (let i = 0; i < frames; i++) {
    drawFrame(i / fps);
    await videoSource.add(i / fps, 1 / fps);
  }

  videoSource.close();
  await output.finalize();
  return new Blob([target.buffer], { type: 'video/mp4' });
}
```

---

## FAQ

**Why does `VideoEncoder` fail on some laptops or VMs when `prefer-hardware` is hardcoded?**  
Machines without hardware H.264 encoders (older laptops, Linux VMs, headless CI) reject `prefer-hardware` immediately. `probeAllEncoderCandidates()` checks High (`avc1.64002a`) → Main (`avc1.4d002a`) across `prefer-hardware` → `no-preference` so encoding falls back cleanly to software.

**Why Canvas 2D subdivided triangle mesh instead of WebGL?**  
Zero WebGL context-loss issues across tabs, predictable memory usage, and deterministic frame stepping during offline `VideoEncoder` export.

**Does any video data leave the user's browser?**  
No. Capture, 3D compositing, H.264 encoding, and MP4 muxing all run 100% locally in the browser tab.

---

## Full Studio: LaunchReel

Need **1080p60 export, multi-keyframe zoom timeline, 0.5x–4x speed ramps, anchored callouts, and original audio + BGM mixing**? Try the hosted studio built on this engine:

![LaunchReel Pro 1080p60 3D Export](https://suyuelab.com/launchreel/launchreel-pro-3d-export.webp)

- **[LaunchReel Live Demo](https://suyuelab.com/launchreel/?ref=github_oss_readme)**
- Architecture deep-dive: [How We Built a Zero-WebGL, Zero-FFmpeg 3D Screen Demo Studio](https://suyuelab.com/blog/webcodecs-3d-demo-studio/?ref=github_oss_readme)
- Engineering guide: [Browser-Side WebCodecs MP4 Export: Encoder Fallback, Backpressure & Memory Control](https://suyuelab.com/blog/webcodecs-mp4-export-in-browser/?ref=github_oss_readme)

## License

MIT
