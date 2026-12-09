import { probeAllEncoderCandidates } from './encoderProbe.js';
import { projectOffscreenCard3D } from './perspective3d.js';

const stage = document.getElementById('stage');
const ctx = stage.getContext('2d');

const pitchInput = document.getElementById('pitch');
const yawInput = document.getElementById('yaw');
const gridInput = document.getElementById('grid');
const pitchVal = document.getElementById('pitch-val');
const yawVal = document.getElementById('yaw-val');
const gridVal = document.getElementById('grid-val');
const probeBtn = document.getElementById('probe-btn');
const probeOut = document.getElementById('probe-out');

// Offscreen card canvas (window chrome + content + 1px glass border)
const cardCanvas = document.createElement('canvas');
cardCanvas.width = 640;
cardCanvas.height = 380;
const cardCtx = cardCanvas.getContext('2d');

function drawSampleCard(timeSec) {
  const w = cardCanvas.width;
  const h = cardCanvas.height;
  cardCtx.clearRect(0, 0, w, h);

  // Rounded window clip
  const r = 18;
  cardCtx.save();
  cardCtx.beginPath();
  cardCtx.roundRect(0, 0, w, h, r);
  cardCtx.clip();

  // Window background
  const bg = cardCtx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#020617');
  cardCtx.fillStyle = bg;
  cardCtx.fillRect(0, 0, w, h);

  // macOS browser bar
  cardCtx.fillStyle = '#1e293b';
  cardCtx.fillRect(0, 0, w, 38);
  const dots = ['#fb7185', '#fbbf24', '#34d399'];
  dots.forEach((color, idx) => {
    cardCtx.beginPath();
    cardCtx.arc(20 + idx * 18, 19, 5.5, 0, Math.PI * 2);
    cardCtx.fillStyle = color;
    cardCtx.fill();
  });

  // Simulated SaaS UI blocks
  cardCtx.fillStyle = '#1e293b';
  cardCtx.beginPath();
  cardCtx.roundRect(28, 64, 240, 284, 12);
  cardCtx.fill();

  cardCtx.fillStyle = '#0f172a';
  cardCtx.beginPath();
  cardCtx.roundRect(288, 64, 324, 132, 12);
  cardCtx.fill();

  // Animated pulse highlight
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.4);
  cardCtx.fillStyle = `rgba(34, 211, 238, ${0.14 + pulse * 0.16})`;
  cardCtx.beginPath();
  cardCtx.roundRect(288, 214, 324, 134, 12);
  cardCtx.fill();

  cardCtx.fillStyle = '#f8fafc';
  cardCtx.font = '700 20px Inter, system-ui, sans-serif';
  cardCtx.fillText('Zero-WebGL 3D Compositor', 48, 108);

  cardCtx.fillStyle = '#94a3b8';
  cardCtx.font = '14px Inter, system-ui, sans-serif';
  cardCtx.fillText('Single offscreen texture → affine mesh', 48, 136);

  // Anchored callout pill inside unified texture (zero drift under 3D tilt)
  cardCtx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  cardCtx.beginPath();
  cardCtx.roundRect(310, 250, 250, 42, 21);
  cardCtx.fill();
  cardCtx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
  cardCtx.lineWidth = 1.5;
  cardCtx.stroke();
  cardCtx.fillStyle = '#67e8f9';
  cardCtx.font = '600 13px Inter, system-ui, sans-serif';
  cardCtx.fillText('Anchored Callout (Zero Drift)', 334, 276);

  cardCtx.restore();

  // 1px glass highlight border baked into the same offscreen texture
  cardCtx.save();
  cardCtx.beginPath();
  cardCtx.roundRect(0.5, 0.5, w - 1, h - 1, r);
  cardCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  cardCtx.lineWidth = 1;
  cardCtx.stroke();
  cardCtx.restore();
}

function renderFrame(nowMs) {
  const t = nowMs / 1000;
  const w = stage.width;
  const h = stage.height;

  // Aurora backdrop
  const bg = ctx.createRadialGradient(w * 0.25, h * 0.2, 40, w * 0.5, h * 0.5, w * 0.8);
  bg.addColorStop(0, '#0e7490');
  bg.addColorStop(0.45, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawSampleCard(t);

  const pitch = Number(pitchInput.value);
  const yaw = Number(yawInput.value);
  const rows = Number(gridInput.value);

  pitchVal.textContent = String(pitch);
  yawVal.textContent = String(yaw);
  gridVal.textContent = String(rows);

  projectOffscreenCard3D(ctx, cardCanvas, {
    centerX: w / 2,
    centerY: h / 2,
    pitchDeg: pitch,
    yawDeg: yaw + Math.sin(t * 0.9) * 3,
    rows,
    cols: Math.max(4, Math.round(rows * 1.25)),
  });

  requestAnimationFrame(renderFrame);
}

probeBtn.addEventListener('click', async () => {
  probeOut.textContent = 'Probing VideoEncoder.isConfigSupported()...';
  const result = await probeAllEncoderCandidates({
    width: 1280,
    height: 720,
    bitrate: 4_000_000,
    framerate: 30,
  });
  probeOut.textContent = JSON.stringify(result, null, 2);
});

requestAnimationFrame(renderFrame);
