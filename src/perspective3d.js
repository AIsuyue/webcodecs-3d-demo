/**
 * Unified Offscreen 3D Perspective Mesh Projection in Pure Canvas 2D.
 *
 * No WebGL required: composites the card (rounded window, chrome bar, content,
 * and 1px glass highlight border) onto a single offscreen canvas first, then
 * projects that unified texture onto a subdivided 3D triangle grid with
 * 0.55px polygon expansion to eliminate hairline seams.
 */

export function drawTexturedTriangle(
  ctx,
  img,
  sx0,
  sy0,
  sx1,
  sy1,
  sx2,
  sy2,
  dx0,
  dy0,
  dx1,
  dy1,
  dx2,
  dy2
) {
  const u1 = sx1 - sx0;
  const v1 = sy1 - sy0;
  const u2 = sx2 - sx0;
  const v2 = sy2 - sy0;
  const det = u1 * v2 - u2 * v1;
  if (Math.abs(det) < 1e-6) return;

  const a = ((dx1 - dx0) * v2 - (dx2 - dx0) * v1) / det;
  const c = ((dx2 - dx0) * u1 - (dx1 - dx0) * u2) / det;
  const b = ((dy1 - dy0) * v2 - (dy2 - dy0) * v1) / det;
  const d = ((dy2 - dy0) * u1 - (dy1 - dy0) * u2) / det;
  const e = dx0 - a * sx0 - c * sy0;
  const f = dy0 - b * sx0 - d * sy0;

  // Expand clip polygon by ~0.55px from centroid to prevent hairline seams
  const cx = (dx0 + dx1 + dx2) / 3;
  const cy = (dy0 + dy1 + dy2) / 3;
  const expand = (px, py) => {
    const vx = px - cx;
    const vy = py - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [px + (vx / len) * 0.55, py + (vy / len) * 0.55];
  };

  const [ex0, ey0] = expand(dx0, dy0);
  const [ex1, ey1] = expand(dx1, dy1);
  const [ex2, ey2] = expand(dx2, dy2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export function projectOffscreenCard3D(
  ctx,
  sourceCanvas,
  {
    centerX,
    centerY,
    pitchDeg = 8,
    yawDeg = -14,
    focalDist = 1100,
    rows = 8,
    cols = 10,
  }
) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const rx = (pitchDeg * Math.PI) / 180;
  const ry = (yawDeg * Math.PI) / 180;
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);

  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const row = [];
    const v = r / rows;
    const sy = v * h;
    const ly = (v - 0.5) * h;

    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const sx = u * w;
      const lx = (u - 0.5) * w;

      // Rotate around Y (yaw), then X (pitch)
      const x1 = lx * cosY;
      const z1 = -lx * sinY;
      const y2 = ly * cosX - z1 * sinX;
      const z2 = ly * sinX + z1 * cosX;

      const scale = focalDist / Math.max(120, focalDist + z2);
      row.push({
        sx,
        sy,
        x: centerX + x1 * scale,
        y: centerY + y2 * scale,
      });
    }
    grid.push(row);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = grid[r][c];
      const p10 = grid[r][c + 1];
      const p01 = grid[r + 1][c];
      const p11 = grid[r + 1][c + 1];

      drawTexturedTriangle(
        ctx,
        sourceCanvas,
        p00.sx,
        p00.sy,
        p10.sx,
        p10.sy,
        p11.sx,
        p11.sy,
        p00.x,
        p00.y,
        p10.x,
        p10.y,
        p11.x,
        p11.y
      );
      drawTexturedTriangle(
        ctx,
        sourceCanvas,
        p00.sx,
        p00.sy,
        p11.sx,
        p11.sy,
        p01.sx,
        p01.sy,
        p00.x,
        p00.y,
        p11.x,
        p11.y,
        p01.x,
        p01.y
      );
    }
  }
}
