// Cozy two-person isometric apartment renderer with layered depth-sorted furniture,
// Sims-style interactive object hitboxes, living kitty, movie night glow & gift decor!

import {
  GRID_W, GRID_H, WALL_H,
  drawIsoBox, drawIsoQuad, drawIsoEllipse, drawPoly, drawHeart, roundRectPath, lerpColor, clamp
} from './iso.js';

export class CozyRoom {
  constructor() {
    this.polaroidHer = new Image();
    this.polaroidHer.src = 'assets/polaroid-her.jpg';
    this.polaroidHim = new Image();
    this.polaroidHim.src = 'assets/polaroid-him.jpg';
    this.dollStitch = new Image();
    this.dollStitch.src = 'assets/doll-stitch.png';
    this.dollCinn = new Image();
    this.dollCinn.src = 'assets/doll-cinnamoroll.png';
    this.polaroidBounds = { x: 0, y: 0, w: 0, h: 0 };
    this.hitboxes = {};
  }

  _setHitbox(id, label, pts, pad = 8) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    this.hitboxes[id] = {
      id,
      label,
      x: minX - pad,
      y: minY - pad,
      w: (maxX - minX) + pad * 2,
      h: (maxY - minY) + pad * 2,
      cx: (minX + maxX) * 0.5,
      cy: minY
    };
  }

  // Draw backdrop sky, apartment shell, floor planks, walls, window, fairy lights, Polaroids, rug
  drawBase(ctx, cam, theme, timeSec, intimacy, decor = {}) {
    this.hitboxes = {};

    // 1. Subtle cozy ambient backdrop glow behind the floating isometric diorama
    const center = cam.toScreen(4, 4, 1.4);
    const auraR = cam.s(460);
    const auraGrad = ctx.createRadialGradient(center.x, center.y, cam.s(40), center.x, center.y, auraR);
    const intimacyBoost = clamp((intimacy - 50) / 50, 0, 1);
    const warmCenter = lerpColor('#3c2938', '#563442', intimacyBoost);
    const warmDay = lerpColor('#fff1e2', '#ffe3dd', intimacyBoost);
    auraGrad.addColorStop(0, lerpColor(warmDay, warmCenter, theme.nightness * 0.85));
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, cam.width, cam.height);

    // 2. Soft drop shadow beneath the entire apartment cutaway
    ctx.save();
    const sTop = cam.toScreen(0, 0, -0.45);
    const sRight = cam.toScreen(GRID_W, 0, -0.45);
    const sBot = cam.toScreen(GRID_W, GRID_H, -0.45);
    const sLeft = cam.toScreen(0, GRID_H, -0.45);
    ctx.filter = `blur(${Math.max(4, cam.s(14))}px)`;
    drawPoly(ctx, [sTop, sRight, sBot, sLeft], 'rgba(26, 14, 24, 0.24)');
    ctx.restore();

    // 3. Thick isometric floor slab base (wood cutaway edge)
    const slabH = 0.34;
    drawIsoBox(ctx, cam, 0, 0, -slabH, GRID_W, GRID_H, slabH, {
      top: '#d6a97a',
      left: '#8c6042',
      right: '#6d4730'
    }, 'rgba(54, 30, 18, 0.25)');

    // 4. Honeyed oak wooden floor planks
    this._drawWoodFloor(ctx, cam, theme);

    // 5. Back walls (left wall x=0, right wall y=0) with warm plaster tones & depth cutaway
    this._drawWalls(ctx, cam, theme, timeSec, decor);

    // 6. Cozy large window on back-left wall overlooking night harbour lights / daylight sky!
    this._drawWindow(ctx, cam, theme, timeSec);

    // 7. Fairy lights along both back walls + clickable hanging Polaroids on back-right wall!
    this._drawFairyLightsAndPolaroids(ctx, cam, theme, timeSec, intimacy);

    // 8. Woven oatmeal & blush rug in the living area
    this._drawRug(ctx, cam, decor);

    // 9. Soft sunlight beam across floor during daytime / golden hour
    if (theme.sunAlpha > 0.04) {
      this._drawSunBeam(ctx, cam, theme);
    }

    // 10. Unlocked Starry Projector galaxy shimmer across walls & floor!
    if (decor.projector) {
      this._drawStarryProjector(ctx, cam, theme, timeSec);
    }
  }

  _drawWoodFloor(ctx, cam, theme) {
    const baseA = lerpColor('#dfba92', '#8f6b53', theme.nightness * 0.58);
    const baseB = lerpColor('#d6ae84', '#84614a', theme.nightness * 0.58);
    const seam = theme.nightness > 0.5
      ? 'rgba(54, 34, 24, 0.26)'
      : 'rgba(130, 88, 52, 0.20)';

    drawIsoQuad(ctx, cam, 0, 0, 0, GRID_W, GRID_H, baseA);

    const plankRows = 16;
    const dy = GRID_H / plankRows;
    for (let i = 0; i < plankRows; i++) {
      const y0 = i * dy;
      const tone = i % 2 === 0 ? baseA : baseB;
      drawIsoQuad(ctx, cam, 0, y0, 0, GRID_W, dy, tone, seam, Math.max(0.6, cam.s(0.75)));

      const offset = (i % 3) * 1.15 + 0.6;
      for (let x = offset; x < GRID_W; x += 2.7) {
        const p1 = cam.toScreen(x, y0, 0);
        const p2 = cam.toScreen(x, y0 + dy, 0);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = seam;
        ctx.lineWidth = Math.max(0.6, cam.s(0.75));
        ctx.stroke();
      }
    }
  }

  _drawWalls(ctx, cam, theme, _timeSec, decor) {
    const wallT = 0.26;
    const leftWallCol = lerpColor('#f8e8d8', '#7d6261', theme.nightness * 0.56);
    const rightWallCol = lerpColor('#f0dcc9', '#6e5556', theme.nightness * 0.56);
    const topCapCol = lerpColor('#e8d1be', '#5b4648', theme.nightness * 0.58);
    const sideCutCol = lerpColor('#cfa98b', '#4d393a', theme.nightness * 0.6);
    const trimCol = lerpColor('#fff6ec', '#a38983', theme.nightness * 0.52);

    const bl0 = cam.toScreen(0, 0, 0);
    const bl1 = cam.toScreen(0, GRID_H, 0);
    const bl2 = cam.toScreen(0, GRID_H, WALL_H);
    const bl3 = cam.toScreen(0, 0, WALL_H);
    drawPoly(ctx, [bl0, bl1, bl2, bl3], leftWallCol, 'rgba(85,55,44,0.16)', cam.s(1));

    const blt0 = cam.toScreen(-wallT, -wallT, WALL_H);
    const blt1 = cam.toScreen(0, 0, WALL_H);
    const blt2 = cam.toScreen(0, GRID_H, WALL_H);
    const blt3 = cam.toScreen(-wallT, GRID_H, WALL_H);
    drawPoly(ctx, [blt0, blt1, blt2, blt3], topCapCol, 'rgba(85,55,44,0.16)', cam.s(1));

    const ble0 = cam.toScreen(-wallT, GRID_H, -0.34);
    const ble1 = cam.toScreen(0, GRID_H, -0.34);
    const ble2 = cam.toScreen(0, GRID_H, WALL_H);
    const ble3 = cam.toScreen(-wallT, GRID_H, WALL_H);
    drawPoly(ctx, [ble0, ble1, ble2, ble3], sideCutCol, 'rgba(85,55,44,0.2)', cam.s(1));

    const br0 = cam.toScreen(0, 0, 0);
    const br1 = cam.toScreen(GRID_W, 0, 0);
    const br2 = cam.toScreen(GRID_W, 0, WALL_H);
    const br3 = cam.toScreen(0, 0, WALL_H);
    drawPoly(ctx, [br0, br1, br2, br3], rightWallCol, 'rgba(85,55,44,0.16)', cam.s(1));

    // Kitchen backsplash tiles
    const tileFill = lerpColor('#fbf3ea', '#897371', theme.nightness * 0.52);
    const tileLine = 'rgba(130, 96, 80, 0.16)';
    const tb0 = cam.toScreen(4.85, 0.01, 1.0);
    const tb1 = cam.toScreen(7.7, 0.01, 1.0);
    const tb2 = cam.toScreen(7.7, 0.01, 2.15);
    const tb3 = cam.toScreen(4.85, 0.01, 2.15);
    drawPoly(ctx, [tb0, tb1, tb2, tb3], tileFill, tileLine, cam.s(0.9));
    for (let tx = 5.2; tx < 7.65; tx += 0.36) {
      const a = cam.toScreen(tx, 0.01, 1.0);
      const b = cam.toScreen(tx, 0.01, 2.15);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = tileLine; ctx.lineWidth = Math.max(0.6, cam.s(0.7)); ctx.stroke();
    }
    for (let tz = 1.28; tz < 2.1; tz += 0.28) {
      const a = cam.toScreen(4.85, 0.01, tz);
      const b = cam.toScreen(7.7, 0.01, tz);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = tileLine; ctx.lineWidth = Math.max(0.6, cam.s(0.7)); ctx.stroke();
    }

    const brt0 = cam.toScreen(-wallT, -wallT, WALL_H);
    const brt1 = cam.toScreen(GRID_W, -wallT, WALL_H);
    const brt2 = cam.toScreen(GRID_W, 0, WALL_H);
    const brt3 = cam.toScreen(0, 0, WALL_H);
    drawPoly(ctx, [brt0, brt1, brt2, brt3], topCapCol, 'rgba(85,55,44,0.16)', cam.s(1));

    const bre0 = cam.toScreen(GRID_W, -wallT, -0.34);
    const bre1 = cam.toScreen(GRID_W, 0, -0.34);
    const bre2 = cam.toScreen(GRID_W, 0, WALL_H);
    const bre3 = cam.toScreen(GRID_W, -wallT, WALL_H);
    drawPoly(ctx, [bre0, bre1, bre2, bre3], sideCutCol, 'rgba(85,55,44,0.2)', cam.s(1));

    // Baseboards
    const baseH = 0.24;
    drawPoly(ctx, [
      cam.toScreen(0.01, 0, 0),
      cam.toScreen(0.01, GRID_H, 0),
      cam.toScreen(0.01, GRID_H, baseH),
      cam.toScreen(0.01, 0, baseH)
    ], trimCol);
    drawPoly(ctx, [
      cam.toScreen(0, 0.01, 0),
      cam.toScreen(GRID_W, 0.01, 0),
      cam.toScreen(GRID_W, 0.01, baseH),
      cam.toScreen(0, 0.01, baseH)
    ], lerpColor(trimCol, '#e8d7c8', 0.22));

    // Framed heart art above the bed (upgrades with rosy gold glow if cozy canopy unlocked!)
    const f0 = cam.toScreen(0.02, 0.85, 2.05);
    const f1 = cam.toScreen(0.02, 2.05, 2.05);
    const f2 = cam.toScreen(0.02, 2.05, 3.05);
    const f3 = cam.toScreen(0.02, 0.85, 3.05);
    drawPoly(ctx, [f0, f1, f2, f3], decor.canopy ? '#e5b887' : '#b88862', '#7a543a', cam.s(1.5));
    const fi0 = cam.toScreen(0.03, 0.95, 2.15);
    const fi1 = cam.toScreen(0.03, 1.95, 2.15);
    const fi2 = cam.toScreen(0.03, 1.95, 2.95);
    const fi3 = cam.toScreen(0.03, 0.95, 2.95);
    drawPoly(ctx, [fi0, fi1, fi2, fi3], lerpColor('#fff4e8', '#332b47', theme.nightness * 0.7));
    const fc = cam.toScreen(0.03, 1.45, 2.55);
    drawHeart(ctx, fc.x, fc.y, cam.s(10), decor.canopy ? '#ff7597' : '#e88b9c', 0.95);

    // Optional Blush Fairy Bed Canopy draped gently above bed!
    if (decor.canopy) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      drawPoly(ctx, [
        cam.toScreen(0.06, 0.32, 3.85),
        cam.toScreen(0.06, 2.48, 3.85),
        cam.toScreen(0.28, 2.52, 1.55),
        cam.toScreen(0.28, 2.1, 1.85),
        cam.toScreen(0.18, 1.4, 3.25),
        cam.toScreen(0.28, 0.7, 1.85),
        cam.toScreen(0.28, 0.28, 1.55)
      ], '#ffdbe4');
      ctx.restore();
    }
  }

  _drawWindow(ctx, cam, theme, timeSec) {
    const y1 = 3.95, y2 = 6.55, z1 = 1.32, z2 = 3.45;
    const p0 = cam.toScreen(0.02, y1, z1);
    const p1 = cam.toScreen(0.02, y2, z1);
    const p2 = cam.toScreen(0.02, y2, z2);
    const p3 = cam.toScreen(0.02, y1, z2);

    this._setHitbox('window', 'Window View 🌃', [p0, p1, p2, p3], 6);

    drawPoly(ctx, [
      cam.toScreen(0.02, y1 - 0.14, z1 - 0.12),
      cam.toScreen(0.02, y2 + 0.14, z1 - 0.12),
      cam.toScreen(0.02, y2 + 0.14, z2 + 0.12),
      cam.toScreen(0.02, y1 - 0.14, z2 + 0.12)
    ], lerpColor('#fff8f0', '#a98e82', theme.nightness * 0.45), '#8c654d', cam.s(1.2));

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(p3.x, p3.y, p1.x, p1.y);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(p1.x - cam.s(30), p3.y - cam.s(30), Math.abs(p0.x - p1.x) + cam.s(80), Math.abs(p1.y - p3.y) + cam.s(80));

    if (theme.nightness > 0.25) {
      const a = clamp((theme.nightness - 0.25) / 0.75, 0, 1);
      const stars = [
        [4.4, 3.1], [4.9, 2.85], [5.4, 3.22], [6.0, 2.95], [5.7, 2.55], [4.55, 2.45]
      ];
      stars.forEach(([sy, sz], idx) => {
        const sp = cam.toScreen(0.02, sy, sz);
        const tw = 0.55 + 0.45 * Math.sin(timeSec * 2.4 + idx * 1.7);
        ctx.fillStyle = `rgba(255, 246, 214, ${a * tw})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, cam.s(1.6), 0, Math.PI * 2);
        ctx.fill();
      });
      const mp = cam.toScreen(0.02, 4.5, 2.92);
      ctx.fillStyle = `rgba(255, 244, 200, ${a * 0.92})`;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, cam.s(8), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.skyTop;
      ctx.beginPath();
      ctx.arc(mp.x + cam.s(3.2), mp.y - cam.s(1.8), cam.s(7), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const drift = (timeSec * 0.06) % 2.6;
      const cp = cam.toScreen(0.02, 4.2 + drift, 2.85);
      ctx.fillStyle = `rgba(255, 252, 245, ${(1 - theme.nightness) * 0.75})`;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, cam.s(11), 0, Math.PI * 2);
      ctx.arc(cp.x + cam.s(10), cp.y + cam.s(2), cam.s(8), 0, Math.PI * 2);
      ctx.arc(cp.x - cam.s(9), cp.y + cam.s(3), cam.s(7.5), 0, Math.PI * 2);
      ctx.fill();
    }

    const waterTop0 = cam.toScreen(0.02, y1, z1 + 0.58);
    const waterTop1 = cam.toScreen(0.02, y2, z1 + 0.58);
    drawPoly(ctx, [p0, p1, waterTop1, waterTop0], lerpColor('#749ec2', '#171e36', theme.nightness));

    if (theme.nightness > 0.2 || theme.sunset > 0.2) {
      const glowA = Math.max(theme.nightness, theme.sunset * 0.8);
      for (let i = 0; i < 15; i++) {
        const ly = y1 + 0.18 + (i / 15) * (y2 - y1 - 0.3);
        const lz = z1 + 0.62 + (i % 3) * 0.07;
        const lp = cam.toScreen(0.02, ly, lz);
        const pulse = 0.7 + 0.3 * Math.sin(timeSec * 1.9 + i * 2.1);
        ctx.fillStyle = i % 4 === 0
          ? `rgba(255, 200, 140, ${glowA * pulse})`
          : `rgba(255, 232, 175, ${glowA * pulse * 0.85})`;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, cam.s(1.8), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 214, 150, ${glowA * 0.28 * pulse})`;
        ctx.fillRect(lp.x - cam.s(1), lp.y + cam.s(3), cam.s(2), cam.s(6));
      }
    }
    ctx.restore();

    const midY = (y1 + y2) * 0.5;
    const midZ = (z1 + z2) * 0.52;
    ctx.strokeStyle = lerpColor('#fff9f2', '#a98e82', theme.nightness * 0.45);
    ctx.lineWidth = cam.s(3.2);
    ctx.beginPath();
    const mv0 = cam.toScreen(0.03, midY, z1);
    const mv1 = cam.toScreen(0.03, midY, z2);
    ctx.moveTo(mv0.x, mv0.y); ctx.lineTo(mv1.x, mv1.y);
    const mh0 = cam.toScreen(0.03, y1, midZ);
    const mh1 = cam.toScreen(0.03, y2, midZ);
    ctx.moveTo(mh0.x, mh0.y); ctx.lineTo(mh1.x, mh1.y);
    ctx.stroke();

    // Sheer linen curtains
    const curtainCol = lerpColor('#fff6ec', '#c5aba0', theme.nightness * 0.52);
    const sway = Math.sin(timeSec * 1.1) * 0.04;
    ctx.save();
    ctx.globalAlpha = 0.88;
    drawPoly(ctx, [
      cam.toScreen(0.05, y1 - 0.12, z2 + 0.14),
      cam.toScreen(0.05, y1 + 0.42, z2 + 0.14),
      cam.toScreen(0.08, y1 + 0.26 + sway, z1 - 0.25),
      cam.toScreen(0.08, y1 - 0.16, z1 - 0.25)
    ], curtainCol, 'rgba(130, 96, 80, 0.18)', cam.s(0.9));
    drawPoly(ctx, [
      cam.toScreen(0.05, y2 - 0.42, z2 + 0.14),
      cam.toScreen(0.05, y2 + 0.12, z2 + 0.14),
      cam.toScreen(0.08, y2 + 0.16, z1 - 0.25),
      cam.toScreen(0.08, y2 - 0.26 - sway, z1 - 0.25)
    ], curtainCol, 'rgba(130, 96, 80, 0.18)', cam.s(0.9));
    ctx.restore();

    const r0 = cam.toScreen(0.06, y1 - 0.28, z2 + 0.17);
    const r1 = cam.toScreen(0.06, y2 + 0.28, z2 + 0.17);
    ctx.strokeStyle = '#6f4c38';
    ctx.lineWidth = cam.s(3);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r0.x, r0.y);
    ctx.lineTo(r1.x, r1.y);
    ctx.stroke();

    drawIsoBox(ctx, cam, 0.0, y1 - 0.16, z1 - 0.14, 0.22, (y2 - y1) + 0.32, 0.1, {
      top: lerpColor('#fff6eb', '#ab9084', theme.nightness * 0.45),
      left: '#c29d82',
      right: '#b08b72'
    });
  }

  _drawFairyLightsAndPolaroids(ctx, cam, theme, timeSec, intimacy) {
    const drawStrand = (pts, phaseOffset) => {
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = 'rgba(105, 76, 62, 0.55)';
      ctx.lineWidth = Math.max(0.8, cam.s(1.2));
      ctx.stroke();

      const glowStrength = theme.lampGlow * (0.75 + (intimacy / 100) * 0.4);
      pts.forEach((p, i) => {
        if (i === 0 || i === pts.length - 1) return;
        const twinkle = 0.72 + 0.28 * Math.sin(timeSec * 2.6 + i * 0.9 + phaseOffset);
        const r = cam.s(9 + glowStrength * 6);
        const g = ctx.createRadialGradient(p.x, p.y, cam.s(1), p.x, p.y, r);
        g.addColorStop(0, `rgba(255, 240, 185, ${0.85 * glowStrength * twinkle})`);
        g.addColorStop(0.45, `rgba(255, 198, 120, ${0.35 * glowStrength * twinkle})`);
        g.addColorStop(1, 'rgba(255, 180, 100, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 248, 218, ${0.85 + 0.15 * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, cam.s(2.1), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };

    const rightPts = [];
    for (let i = 0; i <= 11; i++) {
      const t = i / 11;
      const gx = 0.35 + t * 4.35;
      const sag = Math.sin(t * Math.PI * 2) * 0.16;
      const gz = 3.55 - Math.abs(sag) - Math.sin(t * Math.PI) * 0.22;
      rightPts.push(cam.toScreen(gx, 0.03, gz));
    }
    drawStrand(rightPts, 0);

    const leftPts = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const gy = 0.25 + t * 3.15;
      const gz = 3.65 - Math.sin(t * Math.PI) * 0.26;
      leftPts.push(cam.toScreen(0.03, gy, gz));
    }
    drawStrand(leftPts, 2.3);

    // Polaroid Memory Wall
    const twineA = cam.toScreen(2.92, 0.04, 3.06);
    const twineB = cam.toScreen(4.56, 0.04, 3.06);
    const twineMid = cam.toScreen(3.74, 0.04, 2.95);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(twineA.x, twineA.y);
    ctx.quadraticCurveTo(twineMid.x, twineMid.y, twineB.x, twineB.y);
    ctx.strokeStyle = 'rgba(130, 92, 68, 0.65)';
    ctx.lineWidth = cam.s(1.3);
    ctx.stroke();

    const drawWallPolaroid = (cx, cz, img, tilt) => {
      const anchor = cam.toScreen(cx, 0.04, cz);
      const pw = cam.s(30);
      const ph = cam.s(37);
      ctx.save();
      ctx.translate(anchor.x, anchor.y);
      ctx.rotate(tilt + Math.sin(timeSec * 1.3 + cx) * 0.015);
      ctx.fillStyle = 'rgba(54, 30, 22, 0.22)';
      ctx.fillRect(-pw * 0.5 + cam.s(2), cam.s(2), pw, ph);
      ctx.fillStyle = '#fffcf7';
      ctx.fillRect(-pw * 0.5, 0, pw, ph);
      ctx.strokeStyle = 'rgba(120, 90, 75, 0.24)';
      ctx.lineWidth = cam.s(0.8);
      ctx.strokeRect(-pw * 0.5, 0, pw, ph);
      const pad = cam.s(2.8);
      const imgW = pw - pad * 2;
      const imgH = ph - pad * 3.5;
      if (img && img.complete && img.naturalWidth > 0) {
        const sx = img.naturalWidth * 0.13;
        const sy = img.naturalHeight * 0.14;
        const sw = img.naturalWidth * 0.74;
        const sh = img.naturalHeight * 0.62;
        ctx.drawImage(img, sx, sy, sw, sh, -pw * 0.5 + pad, pad, imgW, imgH);
      } else {
        ctx.fillStyle = '#2d2438';
        ctx.fillRect(-pw * 0.5 + pad, pad, imgW, imgH);
      }
      ctx.fillStyle = '#c89265';
      ctx.fillRect(-cam.s(2.2), -cam.s(3.2), cam.s(4.4), cam.s(6));
      ctx.restore();
    };

    drawWallPolaroid(3.42, 3.01, this.polaroidHer, -0.08);
    drawWallPolaroid(4.12, 3.0, this.polaroidHim, 0.09);

    const midHeart = cam.toScreen(3.77, 0.05, 2.55);
    const pulse = 0.78 + 0.22 * Math.sin(timeSec * 3.1);
    drawHeart(ctx, midHeart.x, midHeart.y, cam.s(5.5 * pulse), '#f27894', 0.88);

    const pTopLeft = cam.toScreen(2.9, 0.04, 3.18);
    const pBotRight = cam.toScreen(4.65, 0.04, 2.02);
    this.polaroidBounds = {
      x: Math.min(pTopLeft.x, pBotRight.x) - cam.s(14),
      y: Math.min(pTopLeft.y, pBotRight.y) - cam.s(12),
      w: Math.abs(pBotRight.x - pTopLeft.x) + cam.s(28),
      h: Math.abs(pBotRight.y - pTopLeft.y) + cam.s(28)
    };
    this._setHitbox('polaroids', 'Our Polaroid Wall 🖼️', [pTopLeft, pBotRight], cam.s(14));
    ctx.restore();
  }

  _drawRug(ctx, cam, decor) {
    const outerCol = decor.canopy ? '#f5dfe2' : '#f2e4d4';
    drawIsoQuad(ctx, cam, 1.7, 3.9, 0.01, 2.9, 2.9, outerCol, '#d8bfa8', cam.s(1.4));
    drawIsoQuad(ctx, cam, 1.9, 4.1, 0.015, 2.5, 2.5, '#ebd6c3');
    drawIsoQuad(ctx, cam, 2.15, 4.35, 0.02, 2.0, 2.0, '#f5e8dc', 'rgba(205, 148, 134, 0.35)', cam.s(1.2));
  }

  _drawSunBeam(ctx, cam, theme) {
    ctx.save();
    const beamCol = theme.sunset > 0.2 ? `rgba(255, 186, 128, ${theme.sunAlpha})` : `rgba(255, 245, 212, ${theme.sunAlpha})`;
    const b0 = cam.toScreen(0.05, 4.1, 0.02);
    const b1 = cam.toScreen(0.05, 6.4, 0.02);
    const b2 = cam.toScreen(4.1, 6.8, 0.02);
    const b3 = cam.toScreen(4.1, 4.5, 0.02);
    const grad = ctx.createLinearGradient(b0.x, b0.y, b2.x, b2.y);
    grad.addColorStop(0, beamCol);
    grad.addColorStop(1, 'rgba(255, 240, 200, 0)');
    drawPoly(ctx, [b0, b1, b2, b3], grad);
    ctx.restore();
  }

  _drawStarryProjector(ctx, cam, theme, timeSec) {
    ctx.save();
    const strength = clamp(0.28 + theme.nightness * 0.65, 0.28, 0.92);
    for (let i = 0; i < 18; i++) {
      const angle = timeSec * 0.16 + i * 0.65;
      const gx = 1.1 + ((Math.sin(angle * 0.9 + i) * 0.5 + 0.5) * 5.6);
      const gy = 1.0 + ((Math.cos(angle * 0.7 + i * 1.3) * 0.5 + 0.5) * 5.6);
      const p = cam.toScreen(gx, gy, 0.04);
      const tw = 0.45 + 0.55 * Math.sin(timeSec * 2.2 + i * 1.8);
      ctx.fillStyle = i % 3 === 0
        ? `rgba(255, 224, 152, ${strength * tw * 0.75})`
        : `rgba(255, 178, 214, ${strength * tw * 0.68})`;
      const r = cam.s(2.4 + (i % 3) * 0.9);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r);
      ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r);
      ctx.fill();
    }
    ctx.restore();
  }

  // Build depth-sorted furniture renderables to interleave seamlessly with characters & living kitty!
  getRenderables(ctx, cam, theme, timeSec, state) {
    const items = [];
    const decor = state.decor || {};

    items.push({
      depth: 1.55,
      draw: () => this._drawBedBase(ctx, cam, theme, state.isPillowFight, timeSec)
    });

    items.push({
      depth: 3.15,
      draw: () => this._drawBedDuvet(ctx, cam, theme, state.bothSleeping, timeSec, decor)
    });

    items.push({
      depth: 3.85,
      draw: () => this._drawNightstand(ctx, cam, theme, timeSec, decor)
    });

    items.push({
      depth: 4.1,
      draw: () => this._drawVinylConsole(ctx, cam, theme, timeSec, state.vinylPlaying)
    });

    items.push({
      depth: 6.3,
      draw: () => this._drawKitchenette(ctx, cam, theme, timeSec, state.isCooking)
    });

    items.push({
      depth: 6.45,
      draw: () => this._drawSofaBase(ctx, cam, theme)
    });

    items.push({
      depth: 7.7,
      draw: () => this._drawSofaFrontArm(ctx, cam, theme)
    });

    items.push({
      depth: 7.35,
      draw: () => this._drawDiningChair(ctx, cam, 5.1, 2.75)
    });
    items.push({
      depth: 8.1,
      draw: () => this._drawDiningChair(ctx, cam, 6.25, 2.02)
    });
    items.push({
      depth: 9.05,
      draw: () => this._drawDiningTable(ctx, cam, theme, state.showMeal, timeSec)
    });

    items.push({
      depth: 8.85,
      draw: () => this._drawCoffeeTable(ctx, cam, theme, timeSec, decor, state.isMovieNight)
    });

    items.push({
      depth: 8.35,
      draw: () => this._drawFloorLampAndPlant(ctx, cam, theme, timeSec)
    });

    // 11. NEW PARTY GAME FURNITURE: Pastel Claw Machine, Retro TV Stand & Polaroid Tripod!
    items.push({
      depth: 12.15,
      draw: () => this._drawClawMachine(ctx, cam, theme, timeSec)
    });

    items.push({
      depth: 11.65,
      draw: () => this._drawRetroTVStand(ctx, cam, theme, timeSec, state.isMovieNight)
    });

    items.push({
      depth: 9.75,
      draw: () => this._drawPhotoTripod(ctx, cam, theme, timeSec)
    });

    // 12. Corner basket + plant
    items.push({
      depth: 13.6,
      draw: () => this._drawCozyCornerBasket(ctx, cam, theme, timeSec, decor.kittyAdopted, state.kittyBounce)
    });

    // Living wandering flat kitty once adopted!
    if (decor.kittyAdopted && state.kitty) {
      const k = state.kitty;
      items.push({
        depth: k.x + k.y + 0.06,
        draw: () => this._drawWalkingKitty(ctx, cam, k, timeSec)
      });
    }

    return items;
  }

  _drawBedBase(ctx, cam, _theme, isPillowFight, timeSec) {
    this._setHitbox('bed', 'Cozy Bed 🛏️', [
      cam.toScreen(0.2, 0.4, 1.3),
      cam.toScreen(2.55, 0.4, 0.3),
      cam.toScreen(2.55, 2.4, 0.3),
      cam.toScreen(0.2, 2.4, 1.3)
    ], 4);

    drawIsoBox(ctx, cam, 0.25, 0.4, 0, 2.3, 2.0, 0.34, {
      top: '#cfa279', left: '#b5845d', right: '#9c6e4b'
    });
    drawIsoBox(ctx, cam, 0.16, 0.36, 0, 0.2, 2.08, 1.38, {
      top: '#d4a67d', left: '#ae7d57', right: '#c2936c'
    });
    drawIsoBox(ctx, cam, 0.36, 0.48, 0.32, 2.12, 1.84, 0.26, {
      top: '#fff8f0', left: '#ebe0d6', right: '#dfd2c6'
    });
    const bounce = isPillowFight ? Math.abs(Math.sin(timeSec * 9)) * 0.12 : 0;
    const drawPillow = (py) => {
      drawIsoBox(ctx, cam, 0.42, py, 0.56 + bounce, 0.52, 0.72, 0.18, {
        top: '#fffdf9', left: '#f1e4dc', right: '#e6d6cd'
      }, 'rgba(130, 90, 75, 0.15)');
    };
    drawPillow(0.58);
    drawPillow(1.48);

    drawIsoEllipse(ctx, cam, 1.65, 2.66, 0.02, 7.5, 4.2, '#e8b6be');
    drawIsoEllipse(ctx, cam, 1.85, 2.66, 0.02, 7.5, 4.2, '#e8b6be');
  }

  _drawBedDuvet(ctx, cam, _theme, bothSleeping, timeSec, decor) {
    const breath = bothSleeping ? Math.sin(timeSec * 2.1) * 0.035 : 0;
    const h = (bothSleeping ? 0.32 : 0.21) + breath;
    const startX = bothSleeping ? 0.92 : 1.05;
    const lenX = 2.52 - startX;

    drawIsoBox(ctx, cam, startX, 0.44, 0.56, 0.28, 1.92, h, {
      top: '#fff5ec', left: '#ecdcd0', right: '#e2cfc1'
    }, 'rgba(120, 80, 68, 0.14)');

    drawIsoBox(ctx, cam, startX + 0.26, 0.44, 0.55, lenX - 0.26, 1.92, h - 0.01, {
      top: decor.canopy ? '#f0a6b5' : '#e7a9ad',
      left: decor.canopy ? '#dc8c9e' : '#d48d94',
      right: decor.canopy ? '#cc7c8e' : '#c47c84'
    }, 'rgba(120, 66, 72, 0.16)');

    drawIsoBox(ctx, cam, 2.08, 0.43, 0.58 + breath * 0.4, 0.42, 1.94, h - 0.02, {
      top: '#f4dec8', left: '#e0c4aa', right: '#d2b499'
    }, 'rgba(120, 82, 62, 0.14)');
  }

  _drawNightstand(ctx, cam, theme, _timeSec, decor) {
    drawIsoBox(ctx, cam, 0.24, 2.75, 0, 0.72, 0.72, 0.68, {
      top: '#d4a67d', left: '#b88860', right: '#9f704c'
    });
    const knob = cam.toScreen(0.96, 3.11, 0.44);
    ctx.fillStyle = '#f3d5a5';
    ctx.beginPath();
    ctx.arc(knob.x, knob.y, cam.s(2.4), 0, Math.PI * 2);
    ctx.fill();

    // Small glowing starry projector orb on nightstand when unlocked!
    if (decor.projector) {
      const op = cam.toScreen(0.75, 2.92, 0.78);
      ctx.fillStyle = '#ffd59e';
      ctx.beginPath();
      ctx.arc(op.x, op.y, cam.s(4.6), 0, Math.PI * 2);
      ctx.fill();
    }

    const base = cam.toScreen(0.54, 3.18, 0.72);
    ctx.fillStyle = '#efe2d3';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, cam.s(7), cam.s(9), 0, 0, Math.PI * 2);
    ctx.fill();

    const shadeTop = cam.toScreen(0.54, 3.18, 1.24);
    const shadeBot = cam.toScreen(0.54, 3.18, 0.92);
    const shadeCol = lerpColor('#fff4e3', '#ffd696', theme.lampGlow * 0.7);
    drawPoly(ctx, [
      { x: shadeTop.x - cam.s(8), y: shadeTop.y },
      { x: shadeTop.x + cam.s(8), y: shadeTop.y },
      { x: shadeBot.x + cam.s(13), y: shadeBot.y },
      { x: shadeBot.x - cam.s(13), y: shadeBot.y }
    ], shadeCol, 'rgba(130, 88, 56, 0.25)', cam.s(1));
  }

  _drawVinylConsole(ctx, cam, _theme, timeSec, vinylPlaying) {
    this._setHitbox('vinyl', vinylPlaying ? 'Vinyl Playing 🎵' : 'Vinyl Player 🎵', [
      cam.toScreen(3.05, 0.18, 1.15),
      cam.toScreen(4.45, 0.18, 1.15),
      cam.toScreen(4.45, 0.86, 0.1),
      cam.toScreen(3.05, 0.86, 0.1)
    ], 6);

    drawIsoBox(ctx, cam, 3.05, 0.18, 0.16, 1.4, 0.68, 0.68, {
      top: '#c48f65', left: '#a6744e', right: '#8d5e3d'
    });
    const legs = [[3.14, 0.24], [4.32, 0.24], [3.14, 0.76], [4.32, 0.76]];
    legs.forEach(([lx, ly]) => {
      const a = cam.toScreen(lx, ly, 0);
      const b = cam.toScreen(lx, ly, 0.18);
      ctx.strokeStyle = '#6c452c';
      ctx.lineWidth = cam.s(2.4);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    drawIsoBox(ctx, cam, 3.22, 0.26, 0.84, 0.62, 0.52, 0.14, {
      top: '#f4e7da', left: '#dbc7b6', right: '#ccb5a2'
    });
    drawIsoEllipse(ctx, cam, 3.53, 0.52, 0.99, 13, 6.8, '#28252b');
    drawIsoEllipse(ctx, cam, 3.53, 0.52, 0.995, 4.2, 2.2, vinylPlaying ? '#ff6f94' : '#e67d8e');

    const spin = timeSec * (vinylPlaying ? 4.8 : 1.6);
    const gc = cam.toScreen(3.53, 0.52, 1.0);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = cam.s(1);
    ctx.beginPath();
    ctx.arc(gc.x, gc.y, cam.s(7), spin, spin + 0.9);
    ctx.stroke();

    // Floating musical notes when vinyl music is playing!
    if (vinylPlaying) {
      for (let i = 0; i < 2; i++) {
        const t = (timeSec * 0.55 + i * 0.5) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.font = `700 ${Math.round(cam.s(12))}px sans-serif`;
        ctx.fillStyle = i === 0 ? '#ff88a8' : '#ffd17a';
        ctx.fillText(i === 0 ? '♪' : '♫', gc.x + Math.sin(t * 6 + i) * cam.s(10), gc.y - cam.s(10 + t * 28));
        ctx.restore();
      }
    }

    drawIsoBox(ctx, cam, 3.98, 0.34, 0.84, 0.34, 0.26, 0.08, {
      top: '#9eb69b', left: '#829a7f', right: '#72886f'
    });
    drawIsoBox(ctx, cam, 4.01, 0.36, 0.92, 0.28, 0.22, 0.07, {
      top: '#e7a9ad', left: '#cf8e93', right: '#bc7d82'
    });
  }

  _drawKitchenette(ctx, cam, _theme, timeSec, isCooking) {
    this._setHitbox('kitchen', 'Kitchenette 🍳', [
      cam.toScreen(4.92, 0.16, 1.3),
      cam.toScreen(7.65, 0.16, 1.3),
      cam.toScreen(7.65, 1.02, 0),
      cam.toScreen(4.92, 1.02, 0)
    ], 4);

    drawIsoBox(ctx, cam, 4.92, 0.16, 0, 2.73, 0.86, 0.95, {
      top: '#f2e4d5', left: '#d8c3ae', right: '#c2ab96'
    });
    drawIsoBox(ctx, cam, 4.88, 0.14, 0.94, 2.8, 0.92, 0.1, {
      top: '#d4a374', left: '#b68557', right: '#a37349'
    });

    drawIsoQuad(ctx, cam, 5.25, 0.32, 1.05, 0.65, 0.5, '#c7ced1', '#8e989c', cam.s(1));
    const fBase = cam.toScreen(5.58, 0.26, 1.06);
    const fTop = cam.toScreen(5.58, 0.28, 1.38);
    const fTip = cam.toScreen(5.58, 0.45, 1.28);
    ctx.strokeStyle = '#9aa3a8';
    ctx.lineWidth = cam.s(2.4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fBase.x, fBase.y);
    ctx.quadraticCurveTo(fTop.x, fTop.y - cam.s(5), fTip.x, fTip.y);
    ctx.stroke();

    drawIsoQuad(ctx, cam, 6.22, 0.28, 1.05, 0.62, 0.56, '#48454b');
    drawIsoEllipse(ctx, cam, 6.53, 0.56, 1.07, 9, 4.8, '#2d2b30');
    const kp = cam.toScreen(6.53, 0.56, 1.2);
    ctx.fillStyle = isCooking ? '#e99878' : '#f6d5c8';
    ctx.beginPath();
    ctx.ellipse(kp.x, kp.y, cam.s(isCooking ? 11 : 9), cam.s(7.5), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c28b79';
    ctx.lineWidth = cam.s(1.3);
    ctx.stroke();
    ctx.fillStyle = '#9a6856';
    ctx.beginPath();
    ctx.arc(kp.x, kp.y - cam.s(7), cam.s(2.4), 0, Math.PI * 2);
    ctx.fill();

    const steamCount = isCooking ? 4 : 2;
    for (let i = 0; i < steamCount; i++) {
      const st = (timeSec * (isCooking ? 1.1 : 0.7) + i / steamCount) % 1;
      const sx = kp.x + Math.sin(st * 6 + i * 1.5) * cam.s(4.5);
      const sy = kp.y - cam.s(10 + st * (isCooking ? 28 : 18));
      ctx.fillStyle = `rgba(255, 248, 236, ${(1 - st) * (isCooking ? 0.65 : 0.45)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, cam.s(2.2 + st * 3.5), 0, Math.PI * 2);
      ctx.fill();
    }

    drawIsoBox(ctx, cam, 7.05, 0.35, 1.04, 0.38, 0.32, 0.26, {
      top: '#b3cbb0', left: '#94af91', right: '#809b7e'
    });

    drawIsoBox(ctx, cam, 5.15, 0.04, 2.28, 2.25, 0.32, 0.08, {
      top: '#cfa073', left: '#b38356', right: '#9b6e44'
    });
    const jarColors = ['#f5d7c4', '#f4ead8', '#d6e3d3'];
    jarColors.forEach((col, i) => {
      const jp = cam.toScreen(5.45 + i * 0.42, 0.18, 2.48);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(jp.x - cam.s(5), jp.y - cam.s(7), cam.s(10), cam.s(13), cam.s(3));
      ctx.fill();
      ctx.fillStyle = '#c49065';
      ctx.fillRect(jp.x - cam.s(4), jp.y - cam.s(9), cam.s(8), cam.s(2.5));
    });

    const pp = cam.toScreen(7.05, 0.2, 2.45);
    ctx.fillStyle = '#d48d72';
    ctx.beginPath();
    ctx.roundRect(pp.x - cam.s(6), pp.y - cam.s(5), cam.s(12), cam.s(10), cam.s(3));
    ctx.fill();
    const leafCoords = [[-6, -8], [0, -10], [6, -7], [9, -1], [11, 7], [8, 14], [12, 20]];
    leafCoords.forEach(([lx, ly], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#6f9c70' : '#85b382';
      ctx.beginPath();
      ctx.ellipse(pp.x + cam.s(lx), pp.y + cam.s(ly), cam.s(4.6), cam.s(3.2), 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _drawSofaBase(ctx, cam) {
    this._setHitbox('sofa', 'Loveseat Sofa 🛋️', [
      cam.toScreen(0.72, 4.18, 1.2),
      cam.toScreen(1.85, 4.18, 0.2),
      cam.toScreen(1.85, 6.48, 0.2),
      cam.toScreen(0.72, 6.48, 1.2)
    ], 4);

    drawIsoBox(ctx, cam, 0.72, 4.18, 0.14, 0.36, 2.3, 1.06, {
      top: '#f4e8dc', left: '#dec9b7', right: '#e8d7c7'
    });
    drawIsoBox(ctx, cam, 0.72, 4.18, 0.14, 1.12, 0.34, 0.72, {
      top: '#f1e3d6', left: '#d8c2af', right: '#e3d0bf'
    });
    drawIsoBox(ctx, cam, 1.04, 4.5, 0.16, 0.82, 1.66, 0.42, {
      top: '#faf0e6', left: '#e5d3c3', right: '#d8c4b2'
    });
    drawIsoBox(ctx, cam, 1.02, 4.56, 0.56, 0.24, 0.42, 0.38, {
      top: '#ebadb4', left: '#d49099', right: '#c48089'
    });
    drawIsoBox(ctx, cam, 1.02, 5.74, 0.56, 0.24, 0.42, 0.38, {
      top: '#c4d4be', left: '#a6ba9f', right: '#95aa8e'
    });
  }

  _drawSofaFrontArm(ctx, cam) {
    drawIsoBox(ctx, cam, 0.72, 6.14, 0.14, 1.12, 0.34, 0.72, {
      top: '#f1e3d6', left: '#d5bea9', right: '#c6ad98'
    });
    drawIsoBox(ctx, cam, 1.16, 6.12, 0.48, 0.52, 0.38, 0.4, {
      top: '#eab1a8', left: '#d3958c', right: '#c2837a'
    }, 'rgba(120, 70, 66, 0.15)');
  }

  _drawCoffeeTable(ctx, cam, _theme, timeSec, decor, isMovieNight) {
    drawIsoQuad(ctx, cam, 2.6, 4.64, 0.025, 0.88, 1.48, 'rgba(72, 44, 30, 0.13)');
    const legs = [[2.64, 4.68], [3.38, 4.68], [2.64, 5.98], [3.38, 5.98]];
    legs.forEach(([lx, ly]) => {
      const a = cam.toScreen(lx, ly, 0.02);
      const b = cam.toScreen(lx, ly, 0.42);
      ctx.strokeStyle = '#8b5e3c';
      ctx.lineWidth = cam.s(3);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    drawIsoBox(ctx, cam, 2.55, 4.58, 0.4, 0.94, 1.5, 0.1, {
      top: '#ddb082', left: '#be8e61', right: '#a97b50'
    });

    const drawMug = (mx, my, col) => {
      const mp = cam.toScreen(mx, my, 0.56);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(mp.x - cam.s(4.5), mp.y - cam.s(5), cam.s(9), cam.s(9), cam.s(2.5));
      ctx.fill();
      ctx.fillStyle = '#6b4228';
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y - cam.s(4.5), cam.s(3.6), cam.s(1.6), 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawMug(2.96, 4.95, '#f9efe6');
    drawMug(3.16, 5.25, '#f2c8ce');

    // Movie Night cozy striped popcorn bucket!
    if (isMovieNight) {
      const pp = cam.toScreen(2.85, 5.42, 0.6);
      ctx.fillStyle = '#fff5ee';
      ctx.fillRect(pp.x - cam.s(6), pp.y - cam.s(6), cam.s(12), cam.s(11));
      ctx.fillStyle = '#e76f82';
      ctx.fillRect(pp.x - cam.s(4), pp.y - cam.s(6), cam.s(2.5), cam.s(11));
      ctx.fillRect(pp.x + cam.s(1.5), pp.y - cam.s(6), cam.s(2.5), cam.s(11));
      ctx.fillStyle = '#ffe9a6';
      [[-4, -7], [0, -9], [4, -7], [-2, -6], [2, -6]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(pp.x + cam.s(dx), pp.y + cam.s(dy), cam.s(2.8), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Unlocked Fresh Rose Bouquet gift on the coffee table!
    if (decor.bouquet) {
      const bp = cam.toScreen(3.05, 5.75, 0.58);
      ctx.fillStyle = '#fff6ef';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y, cam.s(5.5), cam.s(7), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#689c68';
      ctx.fillRect(bp.x - cam.s(1.5), bp.y - cam.s(13), cam.s(3), cam.s(8));
      const buds = [[-4, -14, '#ff6d8d'], [4, -13, '#ff9ebb'], [0, -17, '#ff547d'], [-1, -11, '#ffd485']];
      buds.forEach(([dx, dy, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(bp.x + cam.s(dx), bp.y + cam.s(dy), cam.s(3.8), 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      const cp = cam.toScreen(2.85, 5.78, 0.54);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(cp.x - cam.s(3.2), cp.y - cam.s(4), cam.s(6.4), cam.s(7));
      const flick = 0.85 + 0.15 * Math.sin(timeSec * 9);
      ctx.fillStyle = '#ffbf5e';
      ctx.beginPath();
      ctx.ellipse(cp.x, cp.y - cam.s(6.8), cam.s(2 * flick), cam.s(3.5 * flick), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unlocked Strawberry Shortcake treat on coffee table!
    if (decor.cake) {
      const sk = cam.toScreen(2.74, 5.38, 0.54);
      ctx.fillStyle = '#fffaf5';
      ctx.beginPath();
      ctx.ellipse(sk.x, sk.y + cam.s(2), cam.s(7.5), cam.s(4.2), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff4e6';
      ctx.fillRect(sk.x - cam.s(5), sk.y - cam.s(4), cam.s(10), cam.s(6));
      ctx.fillStyle = '#ff85a1';
      ctx.fillRect(sk.x - cam.s(5), sk.y - cam.s(1.5), cam.s(10), cam.s(1.8));
      ctx.fillStyle = '#e83f5b';
      ctx.beginPath();
      ctx.arc(sk.x, sk.y - cam.s(5.5), cam.s(2.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawDiningChair(ctx, cam, cx, cy) {
    const legs = [[cx - 0.22, cy - 0.22], [cx + 0.22, cy - 0.22], [cx - 0.22, cy + 0.22], [cx + 0.22, cy + 0.22]];
    legs.forEach(([lx, ly]) => {
      const a = cam.toScreen(lx, ly, 0);
      const b = cam.toScreen(lx, ly, 0.46);
      ctx.strokeStyle = '#8b5e3c';
      ctx.lineWidth = cam.s(2.4);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    drawIsoBox(ctx, cam, cx - 0.28, cy - 0.28, 0.44, 0.56, 0.56, 0.08, {
      top: '#e2b68a', left: '#c49468', right: '#b28358'
    });
    drawIsoBox(ctx, cam, cx - 0.23, cy - 0.23, 0.52, 0.46, 0.46, 0.05, {
      top: '#f8ece2', left: '#e5d4c7', right: '#d6c3b5'
    });
  }

  _drawDiningTable(ctx, cam, _theme, showMeal, timeSec) {
    const tx = 6.08, ty = 2.98;
    const tc = cam.toScreen(tx, ty, 0.78);
    this._setHitbox('table', 'Dining Table 🍜', [
      { x: tc.x - cam.s(44), y: tc.y - cam.s(24) },
      { x: tc.x + cam.s(44), y: tc.y + cam.s(28) }
    ], 4);

    drawIsoEllipse(ctx, cam, tx, ty, 0.015, 38, 19, 'rgba(68, 40, 26, 0.14)');
    drawIsoEllipse(ctx, cam, tx, ty, 0.04, 15, 8, '#9e6f49');
    const pBot = cam.toScreen(tx, ty, 0.06);
    const pTop = cam.toScreen(tx, ty, 0.78);
    ctx.strokeStyle = '#a87851';
    ctx.lineWidth = cam.s(7.5);
    ctx.beginPath(); ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();

    drawIsoEllipse(ctx, cam, tx, ty, 0.75, 44, 23, '#b5845a');
    drawIsoEllipse(ctx, cam, tx, ty, 0.81, 44, 23, '#e2b588', 'rgba(118, 76, 48, 0.24)', cam.s(1.2));

    const vp = cam.toScreen(tx, ty, 0.86);
    ctx.fillStyle = '#f8eee4';
    ctx.beginPath();
    ctx.ellipse(vp.x, vp.y, cam.s(4.2), cam.s(5.8), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f9b6f';
    ctx.fillRect(vp.x - cam.s(0.8), vp.y - cam.s(11), cam.s(1.6), cam.s(7));
    ctx.fillStyle = '#f499aa';
    ctx.beginPath(); ctx.arc(vp.x - cam.s(2), vp.y - cam.s(12), cam.s(3.2), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98e';
    ctx.beginPath(); ctx.arc(vp.x + cam.s(2.4), vp.y - cam.s(10.5), cam.s(2.8), 0, Math.PI * 2); ctx.fill();

    const dishA = cam.toScreen(tx - 0.34, ty - 0.08, 0.84);
    const dishB = cam.toScreen(tx + 0.14, ty - 0.34, 0.84);

    if (showMeal) {
      [dishA, dishB].forEach((dp, idx) => {
        ctx.fillStyle = '#fff9f2';
        ctx.beginPath();
        ctx.ellipse(dp.x, dp.y, cam.s(9.5), cam.s(5.5), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d3b9a4';
        ctx.lineWidth = cam.s(1);
        ctx.stroke();
        ctx.fillStyle = idx === 0 ? '#e8a25d' : '#df8966';
        ctx.beginPath();
        ctx.ellipse(dp.x, dp.y - cam.s(0.6), cam.s(6.8), cam.s(3.6), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6da365';
        ctx.beginPath(); ctx.arc(dp.x - cam.s(2.2), dp.y - cam.s(1), cam.s(1.6), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6dc';
        ctx.beginPath(); ctx.arc(dp.x + cam.s(2.4), dp.y - cam.s(1), cam.s(2.1), 0, Math.PI * 2); ctx.fill();

        for (let s = 0; s < 2; s++) {
          const t = (timeSec * 0.85 + idx * 0.4 + s * 0.5) % 1;
          ctx.fillStyle = `rgba(255, 250, 244, ${(1 - t) * 0.5})`;
          ctx.beginPath();
          ctx.arc(dp.x + Math.sin(t * 6 + idx) * cam.s(3), dp.y - cam.s(6 + t * 18), cam.s(2 + t * 3), 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else {
      [dishA, dishB].forEach((dp) => {
        ctx.fillStyle = 'rgba(255, 244, 232, 0.72)';
        ctx.beginPath();
        ctx.ellipse(dp.x, dp.y, cam.s(7.5), cam.s(4.2), 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  _drawFloorLampAndPlant(ctx, cam, theme, timeSec) {
    const lx = 0.58, ly = 7.12;
    drawIsoEllipse(ctx, cam, lx, ly, 0.02, 11, 5.5, '#7e553b');
    const poleBot = cam.toScreen(lx, ly, 0.04);
    const poleTop = cam.toScreen(lx, ly, 2.05);
    ctx.strokeStyle = '#916748';
    ctx.lineWidth = cam.s(3);
    ctx.beginPath(); ctx.moveTo(poleBot.x, poleBot.y); ctx.lineTo(poleTop.x, poleTop.y); ctx.stroke();

    const shadeTop = cam.toScreen(lx, ly, 2.45);
    const shadeBot = cam.toScreen(lx, ly, 1.98);
    drawPoly(ctx, [
      { x: shadeTop.x - cam.s(10), y: shadeTop.y },
      { x: shadeTop.x + cam.s(10), y: shadeTop.y },
      { x: shadeBot.x + cam.s(16), y: shadeBot.y },
      { x: shadeBot.x - cam.s(16), y: shadeBot.y }
    ], lerpColor('#fff4e4', '#ffd592', theme.lampGlow * 0.75), 'rgba(130, 86, 56, 0.25)', cam.s(1));

    this._drawPlant(ctx, cam, 1.38, 7.35, 1.0, timeSec);
  }

  _drawClawMachine(ctx, cam, theme, timeSec) {
    // Adorable pastel pink & cream Plushie Claw Machine on right edge (x: 6.95..7.65, y: 4.35..5.15)
    const x = 6.95, y = 4.35;
    this._setHitbox('claw', 'Plushie Claw Game 🧸', [
      cam.toScreen(x, y, 2.05),
      cam.toScreen(x + 0.72, y, 2.05),
      cam.toScreen(x + 0.72, y + 0.76, 0),
      cam.toScreen(x, y + 0.76, 0)
    ], 6);

    // Lower pastel rose cabinet base
    drawIsoBox(ctx, cam, x, y, 0, 0.72, 0.76, 0.88, {
      top: '#f7c5cf',
      left: '#eb9eae',
      right: '#dc899b'
    });
    // Control joystick & button deck sticking out slightly on left face
    const ctrl = cam.toScreen(x + 0.16, y + 0.78, 0.72);
    ctx.fillStyle = '#fff5f0';
    ctx.beginPath();
    ctx.arc(ctrl.x, ctrl.y, cam.s(3.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(ctrl.x + cam.s(6), ctrl.y - cam.s(2), cam.s(2.4), 0, Math.PI * 2);
    ctx.fill();

    // Glowing glass display chamber
    drawIsoBox(ctx, cam, x + 0.04, y + 0.04, 0.88, 0.64, 0.68, 0.84, {
      top: 'rgba(255, 250, 252, 0.72)',
      left: 'rgba(232, 245, 255, 0.44)',
      right: 'rgba(216, 234, 252, 0.36)'
    }, 'rgba(255, 255, 255, 0.7)');

    // Tiny Stitch & Cinnamoroll dolls visibly piled inside the apartment's Claw Machine!
    const miniDolls = [
      [x + 0.25, y + 0.30, this.dollStitch],
      [x + 0.48, y + 0.34, this.dollCinn],
      [x + 0.32, y + 0.54, this.dollCinn],
      [x + 0.52, y + 0.54, this.dollStitch]
    ];
    miniDolls.forEach(([px, py, img]) => {
      const pp = cam.toScreen(px, py, 1.06);
      const sz = cam.s(15);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, pp.x - sz * 0.5, pp.y - sz * 0.5, sz, sz);
      } else {
        ctx.fillStyle = img === this.dollStitch ? '#7bb3e0' : '#fff8f4';
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, cam.s(5.2), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Gently swaying mini silver claw inside dome!
    const clawSway = Math.sin(timeSec * 1.9) * 0.12;
    const clawTop = cam.toScreen(x + 0.36 + clawSway, y + 0.38, 1.68);
    const clawMid = cam.toScreen(x + 0.36 + clawSway, y + 0.38, 1.38);
    ctx.strokeStyle = '#9aa8b8';
    ctx.lineWidth = cam.s(1.6);
    ctx.beginPath();
    ctx.moveTo(clawTop.x, clawTop.y);
    ctx.lineTo(clawMid.x, clawMid.y);
    ctx.moveTo(clawMid.x, clawMid.y);
    ctx.lineTo(clawMid.x - cam.s(4), clawMid.y + cam.s(5));
    ctx.moveTo(clawMid.x, clawMid.y);
    ctx.lineTo(clawMid.x + cam.s(4), clawMid.y + cam.s(5));
    ctx.stroke();

    // Rounded cute pastel arcade marquee roof
    drawIsoBox(ctx, cam, x - 0.02, y - 0.02, 1.72, 0.76, 0.8, 0.24, {
      top: '#ff9ab5',
      left: '#f47b9c',
      right: '#e26789'
    });
    // Tiny pulsing glowing star sign on top
    const sign = cam.toScreen(x + 0.36, y + 0.78, 1.84);
    const tw = 0.75 + 0.25 * Math.sin(timeSec * 4);
    ctx.fillStyle = `rgba(255, 245, 192, ${tw})`;
    ctx.beginPath();
    ctx.arc(sign.x, sign.y, cam.s(3.2), 0, Math.PI * 2);
    ctx.fill();
  }

  _drawRetroTVStand(ctx, cam, theme, timeSec, isMovieNight) {
    // Cozy warm wooden TV & Game Console media unit along front edge (x: 3.78..4.88, y: 6.84..7.42)
    const x = 3.78, y = 6.84;
    this._setHitbox('tv', 'Cozy Game TV 📺', [
      cam.toScreen(x, y, 1.38),
      cam.toScreen(x + 1.12, y, 1.38),
      cam.toScreen(x + 1.12, y + 0.58, 0),
      cam.toScreen(x, y + 0.58, 0)
    ], 6);

    // Credenza cabinet
    drawIsoBox(ctx, cam, x, y, 0.14, 1.12, 0.56, 0.44, {
      top: '#d6a87c',
      left: '#ba895e',
      right: '#a3734b'
    });
    // Cute short wooden legs
    [[x + 0.08, y + 0.08], [x + 1.02, y + 0.08], [x + 0.08, y + 0.48], [x + 1.02, y + 0.48]].forEach(([lx, ly]) => {
      const a = cam.toScreen(lx, ly, 0);
      const b = cam.toScreen(lx, ly, 0.16);
      ctx.strokeStyle = '#734b30';
      ctx.lineWidth = cam.s(2.4);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    // Cute retro pastel cream TV & game console sitting on top!
    drawIsoBox(ctx, cam, x + 0.18, y + 0.08, 0.58, 0.76, 0.36, 0.64, {
      top: '#fff6ee',
      left: '#e7d8cc',
      right: '#d6c5b7'
    });
    // Glowing animated screen facing back toward the sofa (subtle colorful top/edge shimmer!)
    const screenGlow = isMovieNight || theme.nightness > 0.35;
    const sc = cam.toScreen(x + 0.56, y + 0.08, 0.94);
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.5);
    ctx.fillStyle = screenGlow
      ? `rgba(182, 212, 255, ${0.55 * pulse})`
      : `rgba(255, 200, 218, ${0.35 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(sc.x, sc.y - cam.s(4), cam.s(18), cam.s(9), 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute twin rabbit-ear retro antenna on TV top
    const ant = cam.toScreen(x + 0.56, y + 0.24, 1.24);
    ctx.strokeStyle = '#9e8c84';
    ctx.lineWidth = cam.s(1.4);
    ctx.beginPath();
    ctx.moveTo(ant.x, ant.y);
    ctx.lineTo(ant.x - cam.s(10), ant.y - cam.s(12));
    ctx.moveTo(ant.x, ant.y);
    ctx.lineTo(ant.x + cam.s(10), ant.y - cam.s(12));
    ctx.stroke();

    // Two tiny pastel game controllers resting on the stand!
    const c1 = cam.toScreen(x + 0.14, y + 0.44, 0.62);
    const c2 = cam.toScreen(x + 0.98, y + 0.42, 0.62);
    ctx.fillStyle = '#ff94b2';
    ctx.beginPath(); ctx.roundRect(c1.x - cam.s(5), c1.y - cam.s(2.5), cam.s(10), cam.s(5), cam.s(2)); ctx.fill();
    ctx.fillStyle = '#8ecae6';
    ctx.beginPath(); ctx.roundRect(c2.x - cam.s(5), c2.y - cam.s(2.5), cam.s(10), cam.s(5), cam.s(2)); ctx.fill();
  }

  _drawPhotoTripod(ctx, cam, theme, timeSec) {
    // Cozy Polaroid Instant Camera on a wooden tripod at front-left (x: 2.38, y: 7.12)
    const tx = 2.38, ty = 7.12;
    const top = cam.toScreen(tx, ty, 1.12);
    const l1 = cam.toScreen(tx - 0.22, ty + 0.18, 0);
    const l2 = cam.toScreen(tx + 0.22, ty + 0.16, 0);
    const l3 = cam.toScreen(tx, ty - 0.24, 0);

    this._setHitbox('tripod', 'Couple Photo Booth 📸', [
      { x: top.x - cam.s(18), y: top.y - cam.s(24) },
      { x: top.x + cam.s(18), y: l1.y + cam.s(4) }
    ], 6);

    // Tripod legs
    ctx.strokeStyle = '#9c6e4b';
    ctx.lineWidth = cam.s(2.2);
    ctx.lineCap = 'round';
    [l1, l2, l3].forEach((leg) => {
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(leg.x, leg.y);
      ctx.stroke();
    });

    // Cute soft ring-light halo behind camera
    const glow = 0.65 + 0.35 * Math.sin(timeSec * 2.5);
    ctx.strokeStyle = `rgba(255, 240, 212, ${glow * 0.9})`;
    ctx.lineWidth = cam.s(2.4);
    ctx.beginPath();
    ctx.arc(top.x, top.y - cam.s(12), cam.s(11), 0, Math.PI * 2);
    ctx.stroke();

    // Pastel instant camera body
    ctx.fillStyle = '#fff5ee';
    ctx.strokeStyle = '#c99890';
    ctx.lineWidth = cam.s(1.1);
    ctx.beginPath();
    ctx.roundRect(top.x - cam.s(8), top.y - cam.s(11), cam.s(16), cam.s(12), cam.s(3.5));
    ctx.fill();
    ctx.stroke();
    // Pink camera stripe & glossy lens
    ctx.fillStyle = '#ff8fab';
    ctx.fillRect(top.x - cam.s(7.5), top.y - cam.s(6), cam.s(15), cam.s(2.5));
    ctx.fillStyle = '#332d3d';
    ctx.beginPath();
    ctx.arc(top.x, top.y - cam.s(5), cam.s(3.8), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8d8ff';
    ctx.beginPath();
    ctx.arc(top.x - cam.s(1.1), top.y - cam.s(6.1), cam.s(1.2), 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCozyCornerBasket(ctx, cam, _theme, timeSec, kittyAdopted, kittyBounce = 0) {
    this._drawPlant(ctx, cam, 7.22, 6.32, 0.88, timeSec + 1.4);

    const bx = 6.42, by = 7.02;
    drawIsoEllipse(ctx, cam, bx, by, 0.02, 17, 9, 'rgba(72, 42, 28, 0.16)');
    const bp = cam.toScreen(bx, by, 0.16);
    ctx.fillStyle = '#d7b089';
    ctx.beginPath();
    ctx.ellipse(bp.x, bp.y + cam.s(4), cam.s(15), cam.s(9), 0, 0, Math.PI);
    ctx.lineTo(bp.x - cam.s(15), bp.y - cam.s(6));
    ctx.ellipse(bp.x, bp.y - cam.s(6), cam.s(15), cam.s(7.5), 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a87c54';
    ctx.lineWidth = cam.s(1.2);
    ctx.stroke();

    // If not yet adopted to roam freely, kitty peeks cutely from the basket and can still be petted!
    if (!kittyAdopted) {
      this._setHitbox('kitty', 'Little Kitty 🐱', [
        { x: bp.x - cam.s(18), y: bp.y - cam.s(26) },
        { x: bp.x + cam.s(18), y: bp.y + cam.s(12) }
      ], 4);
      const kx = bp.x + cam.s(1);
      const ky = bp.y - cam.s(11) + Math.sin(timeSec * 1.8) * cam.s(0.6) - Math.sin(kittyBounce * Math.PI) * cam.s(9);
      this._drawKittyHead(ctx, kx, ky, cam.scale, kittyBounce > 0);
    }
  }

  _drawWalkingKitty(ctx, cam, k, timeSec) {
    const p = cam.toScreen(k.x, k.y, 0);
    const s = cam.scale;
    const hop = k.moving ? Math.abs(Math.sin(timeSec * 11)) * 3.5 * s : 0;
    const bounce = k.bounce > 0 ? Math.sin(k.bounce * Math.PI) * 8 * s : 0;

    this._setHitbox('kitty', 'Meow Meow 🐱', [
      { x: p.x - 18 * s, y: p.y - 28 * s },
      { x: p.x + 18 * s, y: p.y + 6 * s }
    ], 6);

    ctx.save();
    ctx.translate(p.x, p.y);
    // Shadow
    ctx.fillStyle = 'rgba(58, 34, 24, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 11 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -hop - bounce);
    // Cute swishing tail
    const dir = k.facing >= 0 ? 1 : -1;
    const tailWag = Math.sin(timeSec * 5) * 4 * s;
    ctx.strokeStyle = '#fff8f0';
    ctx.lineWidth = 3.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * 8 * s, -7 * s);
    ctx.quadraticCurveTo(-dir * 16 * s, -12 * s + tailWag, -dir * 13 * s, -19 * s + tailWag * 0.5);
    ctx.stroke();

    // Fluffy round cat body
    ctx.fillStyle = '#fff8f0';
    ctx.strokeStyle = 'rgba(130, 96, 86, 0.24)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.ellipse(0, -7 * s, 11 * s, 7.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little pink collar & bell!
    ctx.strokeStyle = '#f48fa4';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(dir * 3 * s, -11 * s);
    ctx.lineTo(dir * 8 * s, -7 * s);
    ctx.stroke();

    // Kitty head
    this._drawKittyHead(ctx, dir * 5.5 * s, -15.5 * s, s, k.bounce > 0 || k.moving);
    ctx.restore();
  }

  _drawKittyHead(ctx, kx, ky, s, awakeHappy) {
    ctx.fillStyle = '#fff8f0';
    ctx.strokeStyle = 'rgba(130, 96, 86, 0.24)';
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 9.5 * s, 7.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPoly(ctx, [
      { x: kx - 8 * s, y: ky - 3 * s },
      { x: kx - 6 * s, y: ky - 11.5 * s },
      { x: kx - 1.5 * s, y: ky - 6 * s }
    ], '#fff8f0');
    drawPoly(ctx, [
      { x: kx + 8 * s, y: ky - 3 * s },
      { x: kx + 6 * s, y: ky - 11.5 * s },
      { x: kx + 1.5 * s, y: ky - 6 * s }
    ], '#fff8f0');
    drawPoly(ctx, [
      { x: kx - 6.6 * s, y: ky - 4.6 * s },
      { x: kx - 5.6 * s, y: ky - 9.2 * s },
      { x: kx - 2.8 * s, y: ky - 6 * s }
    ], '#f5bcc6');
    drawPoly(ctx, [
      { x: kx + 6.6 * s, y: ky - 4.6 * s },
      { x: kx + 5.6 * s, y: ky - 9.2 * s },
      { x: kx + 2.8 * s, y: ky - 6 * s }
    ], '#f5bcc6');

    ctx.strokeStyle = '#5a433c';
    ctx.lineWidth = 1.2 * s;
    if (awakeHappy) {
      ctx.beginPath();
      ctx.arc(kx - 3.2 * s, ky + 0.5 * s, 1.8 * s, Math.PI + 0.2, -0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(kx + 3.2 * s, ky + 0.5 * s, 1.8 * s, Math.PI + 0.2, -0.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(kx - 3.2 * s, ky - 0.5 * s, 1.7 * s, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(kx + 3.2 * s, ky - 0.5 * s, 1.7 * s, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2a5b4';
    ctx.beginPath();
    ctx.arc(kx, ky + 1.2 * s, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawPlant(ctx, cam, gx, gy, scale, timeSec) {
    drawIsoEllipse(ctx, cam, gx, gy, 0.015, 14 * scale, 7 * scale, 'rgba(60, 36, 24, 0.15)');
    const p = cam.toScreen(gx, gy, 0.22);
    const s = cam.s(scale);
    drawPoly(ctx, [
      { x: p.x - 10 * s, y: p.y - 8 * s },
      { x: p.x + 10 * s, y: p.y - 8 * s },
      { x: p.x + 7.5 * s, y: p.y + 8 * s },
      { x: p.x - 7.5 * s, y: p.y + 8 * s }
    ], '#d88c6f', '#a66248', cam.s(1));
    ctx.fillStyle = '#6f4c3a';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 8 * s, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    const sway = Math.sin(timeSec * 1.4 + gx) * 1.6 * s;
    const leaves = [
      { dx: -14, dy: -22, r: -0.6, col: '#5c8c62', rx: 9, ry: 5.2 },
      { dx: 14, dy: -20, r: 0.55, col: '#699b6d', rx: 9.5, ry: 5.4 },
      { dx: -8, dy: -32, r: -0.25, col: '#78ab78', rx: 8.5, ry: 5 },
      { dx: 7, dy: -31, r: 0.28, col: '#65966a', rx: 8.8, ry: 5 },
      { dx: 0, dy: -38, r: 0.05, col: '#84b783', rx: 7.5, ry: 4.8 }
    ];
    leaves.forEach((lf) => {
      const tx = p.x + lf.dx * s + sway * 0.7;
      const ty = p.y + lf.dy * s;
      ctx.strokeStyle = '#4c7552';
      ctx.lineWidth = Math.max(1, 1.8 * s);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 8 * s);
      ctx.quadraticCurveTo(p.x + lf.dx * 0.4 * s, p.y + lf.dy * 0.5 * s, tx, ty);
      ctx.stroke();

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(lf.r);
      ctx.fillStyle = lf.col;
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.rx * s, lf.ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Draw hanging pendant lamp, warm pools of light, Movie Night cinema glow & subtle object hover cue!
  drawLightingOverlay(ctx, cam, theme, timeSec, intimacy, opts = {}) {
    const { isMovieNight = false, hoveredId = null } = opts;

    const cordTop = cam.toScreen(6.08, 2.98, 4.35);
    const lampPos = cam.toScreen(6.08, 2.98, 2.65);
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 65, 50, 0.55)';
    ctx.lineWidth = cam.s(1.4);
    ctx.beginPath();
    ctx.moveTo(cordTop.x, cordTop.y);
    ctx.lineTo(lampPos.x, lampPos.y);
    ctx.stroke();

    ctx.fillStyle = lerpColor('#f2dec8', '#ffd89e', theme.lampGlow * 0.65);
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y + cam.s(4), cam.s(13), Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 86, 56, 0.28)';
    ctx.lineWidth = cam.s(1);
    ctx.stroke();
    ctx.fillStyle = '#fff5ce';
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y + cam.s(4.5), cam.s(4), 0, Math.PI * 2);
    ctx.fill();

    const drawPool = (gx, gy, gz, radius, colorHex, strength) => {
      const p = cam.toScreen(gx, gy, gz);
      const r = cam.s(radius);
      const g = ctx.createRadialGradient(p.x, p.y, cam.s(4), p.x, p.y, r);
      g.addColorStop(0, `rgba(${colorHex}, ${strength})`);
      g.addColorStop(0.55, `rgba(${colorHex}, ${strength * 0.35})`);
      g.addColorStop(1, `rgba(${colorHex}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.globalCompositeOperation = 'screen';
    const lg = theme.lampGlow;
    const flick = 0.96 + 0.04 * Math.sin(timeSec * 4.2);

    drawPool(0.58, 3.1, 1.05, 130, '255, 198, 122', lg * 0.32 * flick);
    drawPool(0.58, 7.12, 2.0, 170, '255, 194, 118', lg * 0.36 * flick);
    drawPool(6.08, 2.98, 2.4, 165, '255, 206, 132', lg * 0.32 * flick);
    drawPool(2.85, 5.78, 0.65, 65, '255, 178, 96', lg * 0.24 * flick);

    // Cozy flickering Movie Night pastel cinema light over sofa!
    if (isMovieNight) {
      const cineFlick = 0.72 + 0.28 * Math.sin(timeSec * 7.5);
      const cineCol = Math.sin(timeSec * 1.4) > 0 ? '164, 198, 255' : '255, 182, 218';
      drawPool(2.2, 5.3, 0.9, 175, cineCol, 0.34 * cineFlick);
    }

    if (intimacy >= 75) {
      const loveT = (intimacy - 75) / 25;
      drawPool(3.8, 3.8, 1.4, 290, '255, 152, 174', loveT * 0.14);
    }
    ctx.restore();

    // Subtle interactive Sims-style hover label above hovered furniture!
    if (hoveredId && this.hitboxes[hoveredId]) {
      const hb = this.hitboxes[hoveredId];
      ctx.save();
      ctx.font = `700 ${Math.round(cam.s(11.5))}px "Quicksand", sans-serif`;
      const text = `Click: ${hb.label}`;
      const tw = ctx.measureText(text).width;
      const pw = tw + cam.s(18);
      const ph = cam.s(22);
      const px = hb.cx - pw * 0.5;
      const py = hb.cy - ph - cam.s(8);

      ctx.fillStyle = 'rgba(42, 24, 34, 0.84)';
      roundRectPath(ctx, px, py, pw, ph, cam.s(11));
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 204, 216, 0.65)';
      ctx.lineWidth = cam.s(1.1);
      ctx.stroke();

      ctx.fillStyle = '#fff8f5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, hb.cx, py + ph * 0.53);
      ctx.restore();
    }
  }
}
