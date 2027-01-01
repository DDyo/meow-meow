// Isometric projection and cozy stylized drawing primitives

export const GRID_W = 8;
export const GRID_H = 8;
export const TILE_W = 92;
export const TILE_H = 46;
export const Z_SCALE = 44;
export const WALL_H = 4.15;

export class IsoCamera {
  constructor() {
    this.originX = 0;
    this.originY = 0;
    this.baseOriginX = 0;
    this.baseOriginY = 0;
    this.baseScale = 1;
    this.scale = 1;
    this.userZoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.width = 1280;
    this.height = 800;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    const isPhone = width < 640;
    const padX = isPhone ? 10 : 64;
    const topHud = isPhone ? 186 : 118;
    const bottomHud = isPhone ? 178 : 164;
    const availW = Math.max(240, width - padX * 2);
    const availH = Math.max(210, height - topHud - bottomHud);
    const scaleX = availW / 795;
    const scaleY = availH / 615;
    let fit = Math.min(scaleX, scaleY, 1.32);

    // On narrow portrait phones, boost default scale gently so the cozy flat & chibi characters
    // look lush, readable, and touch-friendly (with smooth 1-finger pan & 2-finger pinch zoom!).
    if (isPhone && height > width) {
      fit = Math.min(Math.max(fit, availW / 645), scaleY * 0.96, 0.78);
    }

    this.baseScale = fit;
    this.baseOriginX = width * 0.5;
    const roomTop = -205 * this.baseScale;
    const roomBottom = 400 * this.baseScale;
    const roomH = roomBottom - roomTop;
    const centerY = topHud + (availH - roomH) * 0.5;
    this.baseOriginY = centerY - roomTop;

    this._applyTransform();
  }

  _applyTransform() {
    this.userZoom = clamp(this.userZoom, 0.85, 2.25);
    this.scale = this.baseScale * this.userZoom;
    const maxPanX = Math.max(90, this.width * 0.45 * this.userZoom);
    const maxPanY = Math.max(80, this.height * 0.35 * this.userZoom);
    this.panX = clamp(this.panX, -maxPanX, maxPanX);
    this.panY = clamp(this.panY, -maxPanY, maxPanY);

    // Keep zoom centered nicely around the middle of the flat
    const centerY = this.baseOriginY + 95 * this.baseScale;
    this.originX = this.baseOriginX + this.panX;
    this.originY = centerY - 95 * this.scale + this.panY;
  }

  panBy(dx, dy) {
    this.panX += dx;
    this.panY += dy;
    this._applyTransform();
  }

  setZoom(nextZoom) {
    this.userZoom = clamp(nextZoom, 0.85, 2.25);
    this._applyTransform();
  }

  resetView() {
    this.userZoom = 1;
    this.panX = 0;
    this.panY = 0;
    this._applyTransform();
  }

  isMoved() {
    return Math.abs(this.userZoom - 1) > 0.06 || Math.hypot(this.panX, this.panY) > 18;
  }

  toScreen(gx, gy, gz = 0) {
    const sx = this.originX + (gx - gy) * (TILE_W * 0.5) * this.scale;
    const sy = this.originY + ((gx + gy) * (TILE_H * 0.5) - gz * Z_SCALE) * this.scale;
    return { x: sx, y: sy };
  }

  // Approximate inverse on floor plane (gz = 0)
  screenToGrid(sx, sy) {
    const dx = (sx - this.originX) / (TILE_W * 0.5 * this.scale);
    const dy = (sy - this.originY) / (TILE_H * 0.5 * this.scale);
    const gx = (dx + dy) * 0.5;
    const gy = (dy - dx) * 0.5;
    return { x: gx, y: gy };
  }

  s(val) {
    return val * this.scale;
  }
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function parseRGB(col) {
  if (col.startsWith('#')) {
    const n = parseInt(col.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = col.match(/\d+/g);
  if (m && m.length >= 3) {
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  return [255, 240, 230];
}

export function lerpColor(colA, colB, t) {
  const k = clamp(t, 0, 1);
  const [ar, ag, ab] = parseRGB(colA);
  const [br, bg, bb] = parseRGB(colB);
  const rr = Math.round(lerp(ar, br, k));
  const rg = Math.round(lerp(ag, bg, k));
  const rb = Math.round(lerp(ab, bb, k));
  return `rgb(${rr}, ${rg}, ${rb})`;
}

export function drawPoly(ctx, pts, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// Draw a 3D isometric box from (x, y, z) with size (w, d, h)
// top, left (facing +y / camera-left), right (facing +x / camera-right)
export function drawIsoBox(ctx, cam, x, y, z, w, d, h, colors, stroke = 'rgba(72, 46, 36, 0.16)') {
  const p000 = cam.toScreen(x, y, z);
  const p100 = cam.toScreen(x + w, y, z);
  const p110 = cam.toScreen(x + w, y + d, z);
  const p010 = cam.toScreen(x, y + d, z);

  const p001 = cam.toScreen(x, y, z + h);
  const p101 = cam.toScreen(x + w, y, z + h);
  const p111 = cam.toScreen(x + w, y + d, z + h);
  const p011 = cam.toScreen(x, y + d, z + h);

  const lw = Math.max(0.75, cam.s(1));

  // Left visible face (y + d plane, facing down-left)
  if (colors.left) {
    drawPoly(ctx, [p010, p110, p111, p011], colors.left, stroke, lw);
  }
  // Right visible face (x + w plane, facing down-right)
  if (colors.right) {
    drawPoly(ctx, [p100, p110, p111, p101], colors.right, stroke, lw);
  }
  // Top face (z + h plane)
  if (colors.top) {
    drawPoly(ctx, [p001, p101, p111, p011], colors.top, stroke, lw);
  }
}

// Draw a flat isometric tile / diamond at (x, y, z) of size (w, d)
export function drawIsoQuad(ctx, cam, x, y, z, w, d, fill, stroke = null, lw = 1) {
  const p0 = cam.toScreen(x, y, z);
  const p1 = cam.toScreen(x + w, y, z);
  const p2 = cam.toScreen(x + w, y + d, z);
  const p3 = cam.toScreen(x, y + d, z);
  drawPoly(ctx, [p0, p1, p2, p3], fill, stroke, lw);
}

// Draw a soft isometric oval (tabletop, rug shadow, plate, cushion)
export function drawIsoEllipse(ctx, cam, gx, gy, gz, rx, ry, fill, stroke = null, lw = 1) {
  const c = cam.toScreen(gx, gy, gz);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, cam.s(rx), cam.s(ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  ctx.restore();
}

// Draw a rounded pill / bubble helper
export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Draw a cute little heart centered at (x, y)
export function drawHeart(ctx, x, y, size, fill, alpha = 1, rot = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.65, -s * 1.05, 0, -s * 0.42);
  ctx.bezierCurveTo(s * 0.65, -s * 1.05, s * 0.9, -s * 0.25, 0, s * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

// Compute cozy atmosphere palette from normalized time of day (0..24 hours)
export function getDaylightTheme(hour) {
  // Normalize 0..24
  const h = ((hour % 24) + 24) % 24;

  // Returns: skyTop, skyBot, warmth (lamp intensity 0..1), sunAlpha, nightness (0..1), roomTint
  let nightness = 0;
  let sunset = 0;
  let morning = 0;

  if (h >= 21 || h < 5.5) {
    nightness = 1;
  } else if (h >= 5.5 && h < 8.5) {
    const t = (h - 5.5) / 3;
    nightness = 1 - t;
    morning = Math.sin(t * Math.PI);
  } else if (h >= 8.5 && h < 16.5) {
    nightness = 0;
  } else if (h >= 16.5 && h < 21) {
    const t = (h - 16.5) / 4.5;
    nightness = t;
    sunset = Math.sin(t * Math.PI);
  }

  let skyTop = lerpColor('#8bbbe0', '#161b33', nightness);
  let skyBot = lerpColor('#f8e4c8', '#272947', nightness);
  if (sunset > 0.05) {
    skyTop = lerpColor(skyTop, '#5e497a', sunset * 0.72);
    skyBot = lerpColor(skyBot, '#f0946d', sunset * 0.85);
  }
  if (morning > 0.05) {
    skyTop = lerpColor(skyTop, '#9aaed9', morning * 0.45);
    skyBot = lerpColor(skyBot, '#ffd2b3', morning * 0.72);
  }

  const lampGlow = clamp(nightness * 0.95 + sunset * 0.55 + 0.14, 0.14, 1);

  return {
    skyTop,
    skyBot,
    nightness,
    sunset,
    morning,
    lampGlow,
    sunAlpha: clamp((1 - nightness) * 0.32 + sunset * 0.25, 0, 0.45),
    periodName:
      h >= 23.5 || h < 7.0 ? 'Sleeping Hours' :
      h >= 7.0 && h < 9.5 ? 'Breakfast Time' :
      h >= 9.5 && h < 12.0 ? 'Cozy Morning' :
      h >= 12.0 && h < 13.75 ? 'Lunch Time' :
      h >= 13.75 && h < 17.75 ? 'Sunny Afternoon' :
      h >= 17.75 && h < 20.25 ? 'Dinner Time' :
      'Cozy Night'
  };
}
