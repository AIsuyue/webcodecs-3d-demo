# webcodecs-3d-demo

**Zero-WebGL, zero-upload browser 3D screen recorder & 720p30 MP4 studio** — MIT-licensed reference engine powered by Canvas 2D, WebCodecs, and `mediabunny`, running 100% locally in your browser.

> **[▶ Try Live Studio Online (Zero Sign-up, 100% Local)](https://suyuelab.com/launchreel/?ref=gh_webcodecs_demo)** · **[OSS Sandbox](https://aisuyue.github.io/webcodecs-3d-demo/)** · **Hit a Safari/Chrome encoding quirk or slow frame? [Open an Issue / Roast It](https://github.com/AIsuyue/webcodecs-3d-demo/issues)**

[![LaunchReel Live Demo](https://img.shields.io/badge/Live_Demo-LaunchReel_Studio-2563eb?style=for-the-badge)](https://suyuelab.com/launchreel/?ref=gh_webcodecs_demo)
[![OSS Sandbox](https://img.shields.io/badge/OSS_Sandbox-GitHub_Pages-0f172a?style=for-the-badge)](https://aisuyue.github.io/webcodecs-3d-demo/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)

![Before & After 3D Screen Recording Comparison](./assets/demo-comparison.gif)

![LaunchReel 3D Studio Workspace — Browser-Side WebCodecs Screen Recorder](https://suyuelab.com/launchreel/launchreel-studio-workspace.webp)

---

## Measured Benchmarks (Chrome WebCodecs 720p30)

Measured directly on the built-in 8-second demo scene (`1280×720` @ `30fps`, `240` frames, `4 Mbps` H.264, `8×10` subdivided 3D mesh = `160` textured triangles/frame, `Mp4OutputFormat({ fastStart: 'in-memory' })`):

| Environment / Mode | Selected Profile | Export Time (240 frames) | Output MP4 Size | JS Heap Delta |
| :--- | :--- | :--- | :--- | :--- |
| **Headless Chrome** (`prefer-hardware` rejected → fallback) | `High (avc1.64002a)` · `Auto-SW` | **27.9s** (~8.6 fps) | **2.48 MB** | `2.20 MB → 7.32 MB` (**+5.12 MB**) |
| **Desktop Chrome (no physical display / virtual GPU)** | `High (avc1.64002a)` · `Auto-SW` | **30.7s** (~7.8 fps) | **2.48 MB** | `1.99 MB → 7.23 MB` (**+5.24 MB**) |
| **LaunchReel Studio (1080p60 Pro pipeline)** | Hardware `avc1.64002a` when available | Scales with HW `VideoEncoder` | Fast-start MP4 | Bounded `poolSize: 2` decoding |

> Why is JS Heap delta only **~5.1–5.2 MB**? `CanvasSink` is capped at `poolSize: 2` with explicit `.close()` on consumed samples, and `BufferTarget` holds only the final muxed MP4 bytes rather than raw RGBA frames.

---

## 3 Real-World WebCodecs & Canvas 2D Pitfalls

1. **Hardcoding `hardwareAcceleration: 'prefer-hardware'` breaks on VMs, headless Chrome, and headless Macs**  
   In our probe tests, `VideoEncoder.isConfigSupported()` returned `supported: false` for both `avc1.64002a` (High) and `avc1.4d002a` (Main) under `prefer-hardware` on headless/virtual-display machines. Always probe `prefer-hardware` → `no-preference` (`High` → `Main`) before initializing `CanvasSource` ([`src/encoderProbe.js`](./src/encoderProbe.js)).
2. **Canvas 2D affine triangle seams & Safari/Chrome sub-pixel compositing**  
   Projecting a 3D card with adjacent `ctx.clip()` + `ctx.transform()` triangles leaves 1px diagonal hairline gaps due to sub-pixel anti-aliasing (especially noticeable between Chrome Skia and Safari CoreGraphics). Expanding each clipped triangle by `0.55px` from its centroid eliminates seams, and compositing the window chrome + video + glass border onto a single offscreen canvas *before* 3D projection prevents edge drift under steep pitch/yaw ([`src/perspective3d.js`](./src/perspective3d.js)).
3. **Frame pool exhaustion, keyframe spacing & offline audio clocks**  
   - **Decoder memory spikes**: When decoding an imported MP4/WebM via `CanvasSink`, forgetting `poolSize: 2` or skipping `sample.close()` in `advanceToTime()` rapidly exhausts GPU/tab memory ([`src/exporter.js`](./src/exporter.js)).  
   - **Backpressure & keyframes**: Always `await videoSource.add(t, frameDur)` sequentially instead of dumping frames in a tight synchronous loop, or `VideoEncoder` queue pressure balloons memory and produces uneven GOP/keyframe intervals that stutter on seek.  
   - **Audio mixing (for full timelines)**: Real-time `AudioContext` playback clocks drift against offline `VideoEncoder` frame stepping; full-studio exports (like LaunchReel) render audio offline via `OfflineAudioContext` before muxing.

---

## Architecture Comparison: 100% Local WebCodecs vs. Cloud Transcoding

| Dimension | 100% Local WebCodecs (`webcodecs-3d-demo` / LaunchReel) | Cloud Transcoding / Server FFmpeg |
| :--- | :--- | :--- |
| **Privacy & Data** | **Zero upload** — raw screen recordings never leave your device | Must upload full-resolution video to third-party servers |
| **Encoding Pipeline** | Hardware/software `VideoEncoder` (H.264) + `mediabunny` in-memory MP4 muxing | Server-side FFmpeg worker queues, storage buckets, and CDN egress |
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

- **[LaunchReel Live Demo](https://suyuelab.com/launchreel/?ref=gh_webcodecs_demo)**
- Architecture deep-dive: [How We Built a Zero-WebGL, Zero-FFmpeg 3D Screen Demo Studio](https://suyuelab.com/blog/webcodecs-3d-demo-studio/?ref=gh_webcodecs_demo)
- Engineering guide: [Browser-Side WebCodecs MP4 Export: Encoder Fallback, Backpressure & Memory Control](https://suyuelab.com/blog/webcodecs-mp4-export-in-browser/?ref=gh_webcodecs_demo)

## License

MIT
