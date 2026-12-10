import { projectOffscreenCard3D } from './perspective3d.js';

export const WALLPAPERS = {
  midnight: {
    id: 'midnight',
    label: 'Midnight Cyan',
    stops: ['#0e7490', '#0f172a', '#020617'],
    glow: 'rgba(34, 211, 238, 0.24)',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Studio',
    stops: ['#047857', '#064e3b', '#022c22'],
    glow: 'rgba(52, 211, 153, 0.22)',
  },
  violet: {
    id: 'violet',
    label: 'Violet Dusk',
    stops: ['#6d28d9', '#1e1b4b', '#090d16'],
    glow: 'rgba(167, 139, 250, 0.24)',
  },
  slate: {
    id: 'slate',
    label: 'Warm Slate',
    stops: ['#475569', '#1e293b', '#0f172a'],
    glow: 'rgba(248, 250, 252, 0.14)',
  },
};

const backdropCache = new Map();

export function drawBackdrop(ctx, width, height, wallpaperId = 'midnight') {
  const key = `${width}x${height}:${wallpaperId}`;
  let cached = backdropCache.get(key);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = width;
    cached.height = height;
    const bctx = cached.getContext('2d');
    const wp = WALLPAPERS[wallpaperId] || WALLPAPERS.midnight;

    const grad = bctx.createRadialGradient(
      width * 0.24,
      height * 0.2,
      width * 0.04,
      width * 0.5,
      height * 0.52,
      width * 0.85
    );
    grad.addColorStop(0, wp.stops[0]);
    grad.addColorStop(0.48, wp.stops[1]);
    grad.addColorStop(1, wp.stops[2]);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, width, height);

    const glow = bctx.createRadialGradient(
      width * 0.78,
      height * 0.82,
      10,
      width * 0.78,
      height * 0.82,
      width * 0.52
    );
    glow.addColorStop(0, wp.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = glow;
    bctx.fillRect(0, 0, width, height);

    backdropCache.set(key, cached);
  }
  ctx.drawImage(cached, 0, 0);
}

export function drawBuiltinDemoContent(ctx, w, h, timeSec) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(w * 0.04);
  const colW = Math.round((w - pad * 3) * 0.36);
  const rightX = pad * 2 + colW;
  const rightW = w - rightX - pad;

  // Sidebar
  ctx.fillStyle = 'rgba(30, 41, 59, 0.82)';
  ctx.beginPath();
  ctx.roundRect(pad, pad, colW, h - pad * 2, 12);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(w * 0.028)}px Inter, system-ui, sans-serif`;
  ctx.fillText('Zero-WebGL 3D', pad + 18, pad + 38);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 ${Math.round(w * 0.019)}px Inter, system-ui, sans-serif`;
  ctx.fillText('Pure Canvas 2D + WebCodecs', pad + 18, pad + 64);

  // Metric bars
  const metrics = [
    { label: '720p30 Local MP4', pct: 0.88, color: '#22d3ee' },
    { label: 'Zero Server Upload', pct: 1.0, color: '#34d399' },
    { label: 'Affine Mesh Seam', pct: 0.96, color: '#a78bfa' },
  ];
  metrics.forEach((m, idx) => {
    const my = pad + 102 + idx * 54;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 ${Math.round(w * 0.017)}px Inter, system-ui, sans-serif`;
    ctx.fillText(m.label, pad + 18, my);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(pad + 18, my + 10, colW - 36, 10, 5);
    ctx.fill();

    const wave = 0.9 + 0.1 * Math.sin(timeSec * 2 + idx);
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.roundRect(pad + 18, my + 10, (colW - 36) * m.pct * wave, 10, 5);
    ctx.fill();
  });

  // Top right card
  const topH = Math.round((h - pad * 3) * 0.48);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(rightX, pad, rightW, topH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Animated sparkline
  ctx.beginPath();
  const points = 24;
  for (let i = 0; i <= points; i++) {
    const px = rightX + 20 + (i / points) * (rightW - 40);
    const py =
      pad +
      topH * 0.58 -
      Math.sin(i * 0.45 + timeSec * 2.5) * (topH * 0.22) -
      (i / points) * (topH * 0.18);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bottom right pulse card
  const botY = pad * 2 + topH;
  const botH = h - botY - pad;
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.4);
  ctx.fillStyle = `rgba(34, 211, 238, ${0.12 + pulse * 0.14})`;
  ctx.beginPath();
  ctx.roundRect(rightX, botY, rightW, botH, 12);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.beginPath();
  ctx.roundRect(rightX + 22, botY + botH * 0.34, Math.min(270, rightW - 44), 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#67e8f9';
  ctx.font = `600 ${Math.round(w * 0.019)}px Inter, system-ui, sans-serif`;
  ctx.fillText('100% Local Browser Export', rightX + 42, botY + botH * 0.34 + 25);
}

/**
 * Composite a single 3D perspective frame onto `ctx` (targetWidth x targetHeight).
 */
export function render3DSceneFrame(
  ctx,
  cardCanvas,
  {
    targetWidth,
    targetHeight,
    timeSec,
    mediaSource, // CanvasImageSource | null (uses built-in demo when null)
    mediaWidth,
    mediaHeight,
    wallpaper = 'midnight',
    windowFrame = 'macos', // 'macos' | 'clean' | 'none'
    addressText = 'app.yourproduct.com',
    cornerRadius = 18,
    padding = 0.1,
    pitchDeg = 8,
    yawDeg = -14,
    orbitSway = true,
    gridRows = 8,
  }
) {
  drawBackdrop(ctx, targetWidth, targetHeight, wallpaper);

  const availW = targetWidth * (1 - padding * 2);
  const availH = targetHeight * (1 - padding * 2);
  const chromeH = windowFrame === 'macos' ? 36 : 0;

  const srcW = mediaSource && mediaWidth > 0 ? mediaWidth : 1280;
  const srcH = mediaSource && mediaHeight > 0 ? mediaHeight : 720;
  const aspect = srcW / srcH;

  let contentW = availW;
  let contentH = contentW / aspect;
  if (contentH + chromeH > availH) {
    contentH = Math.max(120, availH - chromeH);
    contentW = contentH * aspect;
  }

  const cardW = Math.max(240, Math.round(contentW));
  const cardH = Math.max(160, Math.round(contentH + chromeH));

  if (cardCanvas.width !== cardW || cardCanvas.height !== cardH) {
    cardCanvas.width = cardW;
    cardCanvas.height = cardH;
  }

  const cctx = cardCanvas.getContext('2d');
  cctx.clearRect(0, 0, cardW, cardH);

  const r = windowFrame === 'none' ? 0 : cornerRadius;
  cctx.save();
  if (r > 0) {
    cctx.beginPath();
    cctx.roundRect(0, 0, cardW, cardH, r);
    cctx.clip();
  }

  if (windowFrame === 'macos') {
    cctx.fillStyle = '#1e293b';
    cctx.fillRect(0, 0, cardW, chromeH);

    const dots = ['#fb7185', '#fbbf24', '#34d399'];
    dots.forEach((color, idx) => {
      cctx.beginPath();
      cctx.arc(18 + idx * 16, chromeH / 2, 5, 0, Math.PI * 2);
      cctx.fillStyle = color;
      cctx.fill();
    });

    const pillW = Math.min(260, cardW * 0.42);
    const pillX = (cardW - pillW) / 2;
    cctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    cctx.beginPath();
    cctx.roundRect(pillX, 7, pillW, chromeH - 14, 7);
    cctx.fill();

    cctx.fillStyle = '#94a3b8';
    cctx.font = '500 11px Inter, system-ui, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText(addressText || 'app.yourproduct.com', cardW / 2, chromeH / 2 + 0.5);
    cctx.textAlign = 'left';
    cctx.textBaseline = 'alphabetic';
  }

  cctx.save();
  cctx.translate(0, chromeH);
  if (mediaSource) {
    cctx.drawImage(mediaSource, 0, 0, cardW, cardH - chromeH);
  } else {
    drawBuiltinDemoContent(cctx, cardW, cardH - chromeH, timeSec);
  }
  cctx.restore();
  cctx.restore();

  if (windowFrame !== 'none') {
    cctx.save();
    cctx.beginPath();
    cctx.roundRect(0.5, 0.5, cardW - 1, cardH - 1, r);
    cctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    cctx.lineWidth = 1;
    cctx.stroke();
    cctx.restore();
  }

  // Soft ambient shadow behind the projected card
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 18;
  const effectiveYaw = orbitSway ? yawDeg + Math.sin(timeSec * 0.9) * 3 : yawDeg;

  projectOffscreenCard3D(ctx, cardCanvas, {
    centerX: targetWidth / 2,
    centerY: targetHeight / 2,
    pitchDeg,
    yawDeg: effectiveYaw,
    rows: gridRows,
    cols: Math.max(4, Math.round(gridRows * 1.25)),
  });
  ctx.restore();
}
