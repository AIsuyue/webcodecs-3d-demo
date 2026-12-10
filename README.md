# webcodecs-3d-demo

Minimal, zero-dependency browser demo showcasing two core building blocks from **[LaunchReel](https://suyuelab.com/launchreel/?ref=github_webcodecs)**:

1. **Zero-WebGL Unified 3D Perspective Projection (`src/perspective3d.js`)** — Composites rounded window chrome, content, anchored callouts, and 1px glass borders onto a single offscreen canvas before projecting onto a subdivided triangle mesh (eliminating 3D corner seam drift and working in restricted/headless environments without WebGL2).
2. **WebCodecs H.264 Fallback Probe (`src/encoderProbe.js`)** — Probes `VideoEncoder.isConfigSupported()` across `prefer-hardware` → `no-preference` (High → Main H.264 profiles) so exports never crash on VMs, older laptops, or software-rendered browsers.

👉 **Try the full studio online (free 720p30 local MP4 export, no sign-up):** **[LaunchReel Studio](https://suyuelab.com/launchreel/?ref=github_webcodecs)**

📖 **Deep-Dive Architecture Article:** **[How We Built a Zero-WebGL, Zero-FFmpeg 3D Screen Demo Studio in Pure Browser JS](https://suyuelab.com/blog/webcodecs-3d-demo-studio/)**

---

## Architecture Highlights

- **Why unified offscreen compositing?** Projecting window borders, video frames, and callouts separately causes floating-point seam gaps under steep 3D pitch/yaw angles. Compositing into a single offscreen canvas first keeps everything pixel-locked.
- **Why probe `VideoEncoder.isConfigSupported()`?** Hardcoding `hardwareAcceleration: 'prefer-hardware'` throws immediately on machines without hardware H.264 encoders. Ordered fallback (`HW` → `Auto-SW`) guarantees graceful execution everywhere.

## Production Benchmarks (LaunchReel R5 Audit)

Measured in isolated headless Chrome on a 9-second real SaaS screen recording (original audio + BGM + 3D perspective + anchored callouts, zero `ffmpeg.wasm`, zero server uploads):

| Export Preset | Resolution & FPS | Render Time | Output Size | Codecs |
| :--- | :--- | :--- | :--- | :--- |
| **Free** | `1280×720` @ `30fps` | **14.6s** | `3.60 MB` (`3,771,292 B`) | H.264 + AAC 48kHz |
| **Pro** | `1920×1080` @ `60fps` | **45.4s** | `7.28 MB` (`7,630,366 B`) | H.264 + AAC 48kHz |

## Quick Start

```bash
npm install
npm run dev
```

## Suggested GitHub Topics

`webcodecs` · `canvas-2d` · `screen-recorder` · `product-demo` · `screen-studio-alternative`

## License

MIT
