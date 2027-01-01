// Expressive, cute likeness-matched chibi characters (Her & Him) based on the uploaded photos!
// Supports full cozy poses: idle, walk, sit, phone, eat, sleep, hug, kiss, cuddle, dance, forehead,
// hair (gentle head pat/hair stroke), movie, pillow (playful pillow fight!), cook, stargaze, boba, joke!

import { roundRectPath } from './iso.js';

export function drawChibiCharacter(ctx, cam, char, timeSec, opts = {}) {
  const {
    isPartner = false,
    pose = 'idle',
    facing = 1,
    blush = 0.35,
    mood = 'happy',
    lean = 0,
    plumbob = null // null | { color, pulse }
  } = opts;

  const s = cam.scale;
  const pos = cam.toScreen(char.x, char.y, char.z || 0);

  // Special pose: tucked in bed sleeping side-by-side!
  if (pose === 'sleep') {
    drawSleepingHead(ctx, pos.x, pos.y, s, isPartner, timeSec, blush);
    if (plumbob) drawPlumbob(ctx, pos.x, pos.y - 34 * s, s, plumbob.color, timeSec);
    return;
  }

  const bob =
    pose === 'walk' ? Math.abs(Math.sin(timeSec * 8.5 + (isPartner ? 1.1 : 0))) * 4.5 * s :
    pose === 'pillow' ? Math.abs(Math.sin(timeSec * 10 + (isPartner ? 1.5 : 0))) * 6 * s :
    pose === 'joke' ? Math.abs(Math.sin(timeSec * 9.5 + (isPartner ? 0.6 : 0))) * 3.8 * s :
    pose === 'dance' ? Math.sin(timeSec * 3.6) * 2.8 * s :
    pose === 'hug' || pose === 'cuddle' || pose === 'hair' ? Math.sin(timeSec * 2.4) * 1.4 * s :
    Math.sin(timeSec * 2.5 + (isPartner ? 1.6 : 0)) * 1.2 * s;

  const swayRot =
    pose === 'hug' ? Math.sin(timeSec * 2.4) * 0.055 :
    pose === 'dance' ? Math.sin(timeSec * 2.6) * 0.08 :
    pose === 'pillow' ? Math.sin(timeSec * 9 + (isPartner ? 3 : 0)) * 0.14 :
    pose === 'kiss' ? (facing * 0.11) :
    pose === 'forehead' ? (facing * 0.09) :
    (pose === 'cuddle' || pose === 'movie') && isPartner ? -0.14 :
    pose === 'hair' && isPartner ? -0.09 :
    pose === 'walk' ? Math.sin(timeSec * 8.5) * 0.04 : 0;

  const sitDrop = (pose === 'sit' || pose === 'phone' || pose === 'cuddle' || pose === 'movie' || pose === 'eat' || pose === 'boba') ? 8 * s : 0;

  ctx.save();
  ctx.translate(pos.x + lean * s, pos.y);

  if (pose !== 'sit' && pose !== 'cuddle' && pose !== 'movie' && pose !== 'phone') {
    ctx.fillStyle = 'rgba(58, 34, 24, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * s, 14 * s, 6.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, -bob + sitDrop);
  ctx.rotate(swayRot);

  const blinkPhase = (timeSec * 0.9 + (isPartner ? 2.1 : 0.4)) % 4.3;
  const isBlinking = blinkPhase > 4.14;

  // 1. BACK HAIR LAYER (Her long chestnut hair / His airy medium-length curtain back volume)
  if (isPartner) {
    drawHerBackHair(ctx, s, timeSec);
  } else {
    drawHisBackHair(ctx, s);
  }

  // 2. LOWER BODY
  drawLowerBody(ctx, s, isPartner, pose, timeSec);

  // 3. TORSO & SIGNATURE OUTFITS FROM THEIR PHOTOS
  drawTorsoAndOutfit(ctx, s, isPartner, pose, facing, timeSec);

  // 4. HEAD, FACE, BLUSH & EXPRESSIONS
  drawHeadAndFace(ctx, s, isPartner, {
    pose, facing, blush, mood, isBlinking, timeSec
  });

  // 5. FRONT HAIR LAYER
  if (isPartner) {
    drawHerFrontHair(ctx, s);
  } else {
    drawHisHair(ctx, s);
  }

  // 6. FOREGROUND PROPS
  if (pose === 'phone') {
    drawPhoneProp(ctx, s, facing, timeSec);
  } else if (pose === 'eat') {
    drawChopsticksProp(ctx, s, facing, timeSec);
  } else if (pose === 'pillow') {
    drawPillowSwingProp(ctx, s, facing, isPartner, timeSec);
  } else if (pose === 'cook') {
    drawCookingSpoonProp(ctx, s, facing, isPartner, timeSec);
  } else if (pose === 'boba') {
    drawBobaCupProp(ctx, s, facing, isPartner);
  } else if (pose === 'movie') {
    // Soft cinema screen shimmer across faces
    const g = ctx.createRadialGradient(facing * 6 * s, -34 * s, 2 * s, facing * 6 * s, -34 * s, 26 * s);
    g.addColorStop(0, 'rgba(186, 214, 255, 0.25)');
    g.addColorStop(1, 'rgba(186, 214, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(facing * 6 * s, -34 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Optional Sims-inspired floating pastel Plumbob / Heart diamond above head!
  if (plumbob) {
    drawPlumbob(ctx, pos.x + lean * s, pos.y - 74 * s - bob + sitDrop, s, plumbob.color, timeSec);
  }
}

function drawPlumbob(ctx, x, y, s, color, timeSec) {
  const floatY = Math.sin(timeSec * 3.4) * 3.2 * s;
  ctx.save();
  ctx.translate(x, y + floatY);
  const w = 5.5 * s;
  const h = 9.5 * s;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9 * s;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, h);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  ctx.fill();
  // Gloss facet
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w * 0.45, 0);
  ctx.lineTo(0, h * 0.2);
  ctx.lineTo(-w * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHerBackHair(ctx, s, timeSec) {
  const sway = Math.sin(timeSec * 1.8) * 1.2 * s;
  ctx.save();
  ctx.fillStyle = '#3a2721';
  ctx.beginPath();
  ctx.moveTo(-19 * s, -47 * s);
  ctx.bezierCurveTo(-23 * s, -30 * s, -22 * s + sway, -14 * s, -16 * s + sway, -11 * s);
  ctx.quadraticCurveTo(0, -8 * s, 16 * s + sway, -11 * s);
  ctx.bezierCurveTo(22 * s + sway, -14 * s, 23 * s, -30 * s, 19 * s, -47 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(110, 74, 58, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-12 * s, -24 * s, 4 * s, 11 * s, 0.12, 0, Math.PI * 2);
  ctx.ellipse(12 * s, -24 * s, 4 * s, 11 * s, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLowerBody(ctx, s, isPartner, pose, timeSec) {
  const isSeated = pose === 'sit' || pose === 'phone' || pose === 'cuddle' || pose === 'movie' || pose === 'eat' || pose === 'boba';
  const step = pose === 'walk' ? Math.sin(timeSec * 8.5) * 3.8 * s : 0;

  if (isPartner) {
    ctx.fillStyle = '#dedcd9';
    ctx.strokeStyle = 'rgba(92, 80, 76, 0.26)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    if (isSeated) {
      ctx.roundRect(-12.5 * s, -15 * s, 25 * s, 12 * s, 6 * s);
    } else {
      ctx.moveTo(-11 * s, -17 * s);
      ctx.lineTo(11 * s, -17 * s);
      ctx.lineTo(14 * s, -4 * s);
      ctx.quadraticCurveTo(0, -2 * s, -14 * s, -4 * s);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 142, 138, 0.45)';
    [[-6, -10], [3, -12], [-2, -7], [7, -8], [-8, -6]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 0.85 * s, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#fff5ec';
    ctx.beginPath();
    ctx.ellipse(-5 * s, (-2.5 + (isSeated ? 1.5 : step * 0.45)) * s, 4.2 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(5 * s, (-2.5 + (isSeated ? 1.5 : -step * 0.45)) * s, 4.2 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#26262c';
    ctx.strokeStyle = 'rgba(15, 14, 20, 0.35)';
    ctx.lineWidth = 1.1 * s;
    if (isSeated) {
      ctx.beginPath();
      ctx.roundRect(-11.5 * s, -15 * s, 23 * s, 11 * s, 5 * s);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(-9.5 * s, -16 * s, 7.8 * s, 13 * s + step * 0.4, 3.5 * s);
      ctx.roundRect(1.7 * s, -16 * s, 7.8 * s, 13 * s - step * 0.4, 3.5 * s);
      ctx.fill();
    }
    ctx.fillStyle = '#3c3a44';
    ctx.beginPath();
    ctx.ellipse(-5.5 * s, (-2.2 + (isSeated ? 1.5 : step * 0.4)) * s, 4.4 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5 * s, (-2.2 + (isSeated ? 1.5 : -step * 0.4)) * s, 4.4 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTorsoAndOutfit(ctx, s, isPartner, pose, facing, timeSec) {
  const skin = isPartner ? '#fde2d0' : '#f8dbc7';

  if (isPartner) {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0, -33 * s, 11.5 * s, 5.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#aeb0b6';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-8.2 * s, -35.5 * s);
    ctx.lineTo(-9.5 * s, -30.5 * s);
    ctx.stroke();

    ctx.fillStyle = '#d3d4d8';
    ctx.strokeStyle = 'rgba(98, 94, 102, 0.3)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.roundRect(-13.5 * s, -31.5 * s, 27 * s, 17.5 * s, 7.5 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dcdde1';
    ctx.beginPath();
    ctx.roundRect(-15 * s, -32.8 * s, 30 * s, 6.2 * s, 3.2 * s);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 0.9 * s;
    for (let rx = -9; rx <= 9; rx += 4.5) {
      ctx.beginPath();
      ctx.moveTo(rx * s, -31.5 * s);
      ctx.lineTo(rx * s, -27.8 * s);
      ctx.stroke();
    }

    drawArms(ctx, s, '#cfd0d5', skin, pose, facing, true, timeSec);
  } else {
    ctx.fillStyle = '#f5efe3';
    ctx.strokeStyle = 'rgba(122, 106, 90, 0.32)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.roundRect(-13.2 * s, -34 * s, 26.4 * s, 20 * s, 6.8 * s);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(182, 166, 146, 0.45)';
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.moveTo(-11 * s, -16.8 * s);
    ctx.lineTo(11 * s, -16.8 * s);
    ctx.stroke();

    ctx.fillStyle = '#24242a';
    ctx.beginPath();
    ctx.moveTo(-2 * s, -33.5 * s);
    ctx.lineTo(-9.5 * s, -35 * s);
    ctx.lineTo(-7.8 * s, -29.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2 * s, -33.5 * s);
    ctx.lineTo(9.5 * s, -35 * s);
    ctx.lineTo(7.8 * s, -29.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-2.5 * s, -35 * s);
    ctx.lineTo(2.5 * s, -35 * s);
    ctx.lineTo(0, -31.8 * s);
    ctx.closePath();
    ctx.fill();

    drawArms(ctx, s, '#efe7d8', skin, pose, facing, false, timeSec);
  }
}

function drawArms(ctx, s, sleeveCol, skin, pose, facing, isPartner, timeSec) {
  ctx.save();
  ctx.fillStyle = sleeveCol;
  ctx.strokeStyle = 'rgba(90, 74, 68, 0.25)';
  ctx.lineWidth = 1.1 * s;

  if (pose === 'hug' || pose === 'dance' || pose === 'stargaze') {
    const dir = facing >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.ellipse(dir * 13 * s, -24.5 * s, 8.5 * s, 4.3 * s, dir * -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(dir * 19.5 * s, -25.8 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = sleeveCol;
    ctx.beginPath();
    ctx.ellipse(-dir * 11.5 * s, -23 * s, 4.4 * s, 6.8 * s, dir * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'hair' && !isPartner) {
    // Gentle hand reaching up to pat/stroke her hair!
    const petWave = Math.sin(timeSec * 5.2) * 2.5 * s;
    ctx.beginPath();
    ctx.ellipse(13 * s, -34 * s + petWave * 0.4, 8.5 * s, 4.2 * s, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(20.5 * s, -39.5 * s + petWave, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'cuddle' || pose === 'movie') {
    if (!isPartner) {
      ctx.beginPath();
      ctx.ellipse(13 * s, -26 * s, 9.5 * s, 4.2 * s, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(20 * s, -26 * s, 3.1 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-9 * s, -22 * s, 5 * s, 6.5 * s, 0.25, 0, Math.PI * 2);
      ctx.ellipse(8 * s, -22 * s, 5 * s, 6.5 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (pose === 'phone' || pose === 'boba') {
    ctx.beginPath();
    ctx.ellipse(-9 * s, -22 * s, 4.6 * s, 6.2 * s, -0.45, 0, Math.PI * 2);
    ctx.ellipse(9 * s, -22 * s, 4.6 * s, 6.2 * s, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const sw = pose === 'walk' ? Math.sin(timeSec * 8.5) * 0.25 :
      pose === 'pillow' ? Math.sin(timeSec * 10) * 0.55 : 0;
    ctx.save();
    ctx.translate(-12.5 * s, -27 * s);
    ctx.rotate(0.18 + sw);
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * s, 4.3 * s, 7.2 * s, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, 10.6 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    if (!isPartner) {
      ctx.fillStyle = '#25252c';
      ctx.fillRect(-3.4 * s, 7.4 * s, 6.8 * s, 2.1 * s);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(12.5 * s, -27 * s);
    ctx.rotate(-0.18 - sw);
    ctx.fillStyle = sleeveCol;
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * s, 4.3 * s, 7.2 * s, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, 10.6 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawHeadAndFace(ctx, s, isPartner, opts) {
  const { pose, facing, blush, mood, isBlinking, timeSec } = opts;
  const skin = isPartner ? '#fde2d0' : '#f8dbc7';
  const headY = -47.5 * s;

  ctx.fillStyle = skin;
  ctx.strokeStyle = 'rgba(130, 86, 68, 0.24)';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.ellipse(0, headY, 17.5 * s, 15.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-16.6 * s, headY + 1.5 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.arc(16.6 * s, headY + 1.5 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();

  const gx = facing * 2.1 * s;
  const eyeY = headY + 1.2 * s;
  const eyeSpan = 6.3 * s;

  const extraBlush =
    pose === 'kiss' ? 0.92 :
    pose === 'forehead' || pose === 'hair' ? 0.85 :
    pose === 'hug' || pose === 'cuddle' || pose === 'dance' || pose === 'pillow' || pose === 'movie' ? 0.72 : blush;
  ctx.fillStyle = `rgba(244, 134, 150, ${Math.min(0.82, extraBlush * 0.65)})`;
  ctx.beginPath();
  ctx.ellipse(gx - 9.8 * s, eyeY + 4.4 * s, 4.1 * s, 2.3 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(gx + 9.8 * s, eyeY + 4.4 * s, 4.1 * s, 2.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isPartner ? '#4c342b' : '#262022';
  ctx.lineWidth = (isPartner ? 1.25 : 1.85) * s;
  ctx.lineCap = 'round';
  const browLift = mood === 'pouty' ? 0.7 * s : 0;
  ctx.beginPath();
  ctx.moveTo(gx - eyeSpan - 2.6 * s, eyeY - 4.7 * s + browLift);
  ctx.quadraticCurveTo(gx - eyeSpan, eyeY - 5.8 * s, gx - eyeSpan + 2.6 * s, eyeY - 4.8 * s);
  ctx.moveTo(gx + eyeSpan - 2.6 * s, eyeY - 4.8 * s);
  ctx.quadraticCurveTo(gx + eyeSpan, eyeY - 5.8 * s, gx + eyeSpan + 2.6 * s, eyeY - 4.7 * s + browLift);
  ctx.stroke();

  const closedHappy =
    pose === 'hug' || pose === 'cuddle' || pose === 'eat' || pose === 'pillow' ||
    pose === 'joke' || pose === 'boba' || pose === 'cook' || mood === 'laughing';
  const closedTender = pose === 'kiss' || pose === 'forehead' || pose === 'sleep' || (pose === 'hair' && isPartner);

  if (closedTender) {
    ctx.strokeStyle = '#332422';
    ctx.lineWidth = 1.65 * s;
    [-eyeSpan, eyeSpan].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(gx + ex, eyeY + 0.5 * s, 2.8 * s, 0.2, Math.PI - 0.2);
      ctx.stroke();
    });
  } else if (closedHappy || isBlinking) {
    ctx.strokeStyle = '#332422';
    ctx.lineWidth = 1.75 * s;
    [-eyeSpan, eyeSpan].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(gx + ex, eyeY + 1.6 * s, 2.8 * s, Math.PI + 0.25, -0.25);
      ctx.stroke();
    });
  } else {
    [-eyeSpan, eyeSpan].forEach((ex) => {
      const cx = gx + ex;
      ctx.fillStyle = '#2c2121';
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, 2.65 * s, 3.1 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 0.85 * s, eyeY - 1.05 * s, 1.05 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 0.9 * s, eyeY + 0.9 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
      if (isPartner) {
        ctx.strokeStyle = '#2c2121';
        ctx.lineWidth = 1.1 * s;
        const flick = ex < 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + flick * 2.2 * s, eyeY - 1.4 * s);
        ctx.lineTo(cx + flick * 3.5 * s, eyeY - 2.2 * s);
        ctx.stroke();
      }
    });
  }

  const mouthY = eyeY + 5.7 * s;
  ctx.strokeStyle = '#6c423c';
  ctx.lineWidth = 1.35 * s;
  if (pose === 'kiss') {
    ctx.fillStyle = '#e78796';
    ctx.beginPath();
    ctx.arc(gx + facing * 1.4 * s, mouthY, 1.55 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'eat' || pose === 'pillow' || pose === 'joke') {
    const chew = Math.abs(Math.sin(timeSec * 6.5));
    ctx.fillStyle = '#e3898c';
    ctx.beginPath();
    ctx.ellipse(gx, mouthY + 0.4 * s, (2.4 + chew * 0.8) * s, (1.5 + chew * 1.1) * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'pouty' || mood === 'wistful') {
    ctx.beginPath();
    ctx.arc(gx, mouthY + 1.8 * s, 2.2 * s, Math.PI + 0.45, -0.45);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(gx, mouthY - 0.6 * s, 2.7 * s, 0.22, Math.PI - 0.22);
    ctx.stroke();
  }
}

function drawHerFrontHair(ctx, s) {
  const headY = -47.5 * s;
  ctx.save();
  ctx.fillStyle = '#3f2a22';
  ctx.beginPath();
  ctx.arc(0, headY - 2 * s, 18.6 * s, Math.PI * 0.96, Math.PI * 2.04);
  ctx.quadraticCurveTo(17 * s, headY - 12 * s, 8 * s, headY - 13 * s);
  ctx.quadraticCurveTo(-2 * s, headY - 15 * s, -15 * s, headY - 8 * s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-2 * s, headY - 17 * s);
  ctx.bezierCurveTo(-12 * s, headY - 14 * s, -18 * s, headY - 2 * s, -17.5 * s, headY + 13 * s);
  ctx.bezierCurveTo(-13 * s, headY + 8 * s, -13 * s, headY - 3 * s, -7 * s, headY - 8 * s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1 * s, headY - 17 * s);
  ctx.bezierCurveTo(12 * s, headY - 14 * s, 19 * s, headY - 2 * s, 17.8 * s, headY + 13 * s);
  ctx.bezierCurveTo(13.5 * s, headY + 7 * s, 13 * s, headY - 3 * s, 6.5 * s, headY - 9 * s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-4 * s, headY - 14 * s);
  ctx.quadraticCurveTo(-6 * s, headY - 6 * s, -2.5 * s, headY - 4.5 * s);
  ctx.quadraticCurveTo(-1 * s, headY - 8 * s, 1.5 * s, headY - 13 * s);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(138, 96, 76, 0.45)';
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, headY - 3 * s, 13.5 * s, Math.PI * 1.18, Math.PI * 1.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, headY - 3 * s, 13.5 * s, Math.PI * 1.62, Math.PI * 1.82);
  ctx.stroke();
  ctx.restore();
}

function drawHisBackHair(ctx, s) {
  const headY = -47.5 * s;
  ctx.save();
  // Clean short tapered upper-back silhouette (keeps ears neatly exposed like a two-block cut!)
  ctx.fillStyle = '#241c19';
  ctx.beginPath();
  ctx.ellipse(0, headY - 6 * s, 18.4 * s, 13.5 * s, 0, Math.PI * 0.88, Math.PI * 2.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHisHair(ctx, s) {
  const headY = -47.5 * s;
  ctx.save();

  // Natural dark espresso-black matching daylight photo
  const hairDark = '#261e1b';
  const hairMid = '#382c27';

  // 1. Short-medium fluffy textured crown (clean tapered sides above ears!)
  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.moveTo(-17.4 * s, headY - 4.5 * s);
  ctx.bezierCurveTo(-19.5 * s, headY - 14.5 * s, -12 * s, headY - 21.5 * s, -2 * s, headY - 18.5 * s);
  ctx.bezierCurveTo(4.5 * s, headY - 23 * s, 18.5 * s, headY - 19 * s, 18 * s, headY - 5 * s);
  ctx.quadraticCurveTo(11.5 * s, headY - 11.5 * s, -1.8 * s, headY - 12.2 * s);
  ctx.quadraticCurveTo(-10.5 * s, headY - 11.5 * s, -17.4 * s, headY - 4.5 * s);
  ctx.closePath();
  ctx.fill();

  // Airy messy top volume tufts (shorter, crisp two-block texture)
  ctx.fillStyle = hairMid;
  ctx.beginPath();
  ctx.ellipse(5 * s, headY - 16.5 * s, 9.2 * s, 4.6 * s, 0.1, 0, Math.PI * 2);
  ctx.ellipse(-7.2 * s, headY - 15.2 * s, 7.2 * s, 4.2 * s, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // 2. Left short curtain wing (stops cleanly above the ear/temple!)
  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.moveTo(-2.2 * s, headY - 17.5 * s);
  ctx.bezierCurveTo(-12.2 * s, headY - 17.2 * s, -19.8 * s, headY - 10 * s, -18.2 * s, headY - 1.5 * s);
  ctx.quadraticCurveTo(-16.5 * s, headY + 0.5 * s, -14.8 * s, headY - 2 * s);
  ctx.bezierCurveTo(-14.8 * s, headY - 6.5 * s, -11.5 * s, headY - 11.2 * s, -2.2 * s, headY - 13 * s);
  ctx.closePath();
  ctx.fill();

  // 3. Right short fluffy comma-curtain wing (tapers cleanly above ear!)
  ctx.beginPath();
  ctx.moveTo(-1.8 * s, headY - 17.8 * s);
  ctx.bezierCurveTo(8.8 * s, headY - 19.5 * s, 20.2 * s, headY - 12 * s, 18.8 * s, headY - 1.8 * s);
  ctx.quadraticCurveTo(17 * s, headY + 0.8 * s, 14.8 * s, headY - 2 * s);
  ctx.bezierCurveTo(15.2 * s, headY - 6.8 * s, 12 * s, headY - 12 * s, -0.5 * s, headY - 12.6 * s);
  ctx.closePath();
  ctx.fill();

  // Neat tiny sideburn taper right in front of ears
  ctx.beginPath();
  ctx.moveTo(-17.4 * s, headY - 4 * s);
  ctx.lineTo(-15.6 * s, headY - 4 * s);
  ctx.lineTo(-16.8 * s, headY + 1.2 * s);
  ctx.closePath();
  ctx.moveTo(17.4 * s, headY - 4 * s);
  ctx.lineTo(15.6 * s, headY - 4 * s);
  ctx.lineTo(16.8 * s, headY + 1.2 * s);
  ctx.closePath();
  ctx.fill();

  // 4. Short wispy front forehead flick & fluffy crown texture tips
  ctx.strokeStyle = hairDark;
  ctx.lineWidth = 1.3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8.2 * s, headY - 11.8 * s);
  ctx.quadraticCurveTo(-7.2 * s, headY - 6.8 * s, 0.2 * s, headY - 7.8 * s);
  ctx.stroke();

  // Tiny natural lifted crown tuft
  ctx.beginPath();
  ctx.moveTo(1 * s, headY - 19.8 * s);
  ctx.quadraticCurveTo(4.5 * s, headY - 22.8 * s, 8.8 * s, headY - 19.6 * s);
  ctx.stroke();

  // 5. Subtle warm silky crown shine
  ctx.strokeStyle = 'rgba(116, 88, 72, 0.42)';
  ctx.lineWidth = 1.9 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(3.5 * s, headY - 6.5 * s, 12.8 * s, Math.PI * 1.48, Math.PI * 1.82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-4 * s, headY - 6 * s, 12 * s, Math.PI * 1.16, Math.PI * 1.42);
  ctx.stroke();

  ctx.restore();
}

function drawPhoneProp(ctx, s, facing, timeSec) {
  const px = facing * 6.5 * s;
  const py = -24 * s;
  const g = ctx.createRadialGradient(px, py, 1 * s, px, py, 16 * s);
  g.addColorStop(0, 'rgba(182, 224, 255, 0.42)');
  g.addColorStop(1, 'rgba(182, 224, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, 16 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(facing * 0.22);
  ctx.fillStyle = '#33313b';
  ctx.beginPath();
  ctx.roundRect(-4.2 * s, -6.2 * s, 8.4 * s, 12.4 * s, 2 * s);
  ctx.fill();
  const pulse = 0.88 + 0.12 * Math.sin(timeSec * 4.5);
  ctx.fillStyle = `rgba(218, 238, 255, ${pulse})`;
  ctx.fillRect(-3.1 * s, -4.8 * s, 6.2 * s, 9.6 * s);
  ctx.restore();
}

function drawChopsticksProp(ctx, s, facing, timeSec) {
  const lift = Math.sin(timeSec * 4.2) * 2.5 * s;
  const px = facing * 10 * s;
  const py = -23 * s + lift;
  ctx.strokeStyle = '#9c6842';
  ctx.lineWidth = 1.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px - facing * 4 * s, py - 2 * s);
  ctx.lineTo(px + facing * 8 * s, py + 4 * s);
  ctx.moveTo(px - facing * 3 * s, py - 4 * s);
  ctx.lineTo(px + facing * 8 * s, py + 2.5 * s);
  ctx.stroke();
}

function drawPillowSwingProp(ctx, s, facing, isPartner, timeSec) {
  const swing = Math.sin(timeSec * 9.5 + (isPartner ? Math.PI : 0));
  ctx.save();
  ctx.translate(facing * (14 + swing * 5) * s, (-28 + Math.abs(swing) * -6) * s);
  ctx.rotate(facing * (0.4 + swing * 0.45));
  ctx.fillStyle = isPartner ? '#ffe6ed' : '#fff9f0';
  ctx.strokeStyle = 'rgba(170, 128, 134, 0.45)';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.roundRect(-9 * s, -7 * s, 18 * s, 14 * s, 5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCookingSpoonProp(ctx, s, facing, _isPartner, timeSec) {
  const stir = Math.sin(timeSec * 6.5) * 4 * s;
  ctx.save();
  ctx.translate(facing * 12 * s + stir * 0.4, -27 * s + stir * 0.3);
  ctx.rotate(facing * -0.4);
  ctx.strokeStyle = '#a87043';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(0, 6 * s);
  ctx.lineTo(0, -10 * s);
  ctx.stroke();
  ctx.fillStyle = '#c58c5b';
  ctx.beginPath();
  ctx.ellipse(0, -11.5 * s, 3.6 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBobaCupProp(ctx, s, facing, isPartner) {
  const bx = facing * 6.5 * s;
  const by = -22 * s;
  ctx.save();
  ctx.translate(bx, by);
  // Cup body
  ctx.fillStyle = isPartner ? '#f6d2da' : '#e4c39c';
  ctx.strokeStyle = 'rgba(110, 76, 62, 0.35)';
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.roundRect(-4.2 * s, -5 * s, 8.4 * s, 10.5 * s, 2.2 * s);
  ctx.fill();
  ctx.stroke();
  // Tiny tapioca pearls
  ctx.fillStyle = '#3d2822';
  [[-2, 3.2], [0, 3.6], [2, 3.2], [-1, 1.5], [1.4, 1.6]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx * s, dy * s, 0.9 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  // Straw
  ctx.strokeStyle = '#ff6d8d';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(0.8 * s, -5 * s);
  ctx.lineTo(2.4 * s, -11 * s);
  ctx.stroke();
  ctx.restore();
}

function drawSleepingHead(ctx, x, y, s, isPartner, timeSec, blush) {
  const breath = Math.sin(timeSec * 2.1 + (isPartner ? 0.6 : 0)) * 1.1 * s;
  ctx.save();
  ctx.translate(x, y + breath);
  ctx.rotate(isPartner ? -0.22 : 0.22);

  if (isPartner) {
    ctx.fillStyle = '#3a2721';
    ctx.beginPath();
    ctx.ellipse(-2 * s, 2 * s, 16.5 * s, 13.5 * s, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isPartner ? '#fde2d0' : '#f8dbc7';
  ctx.strokeStyle = 'rgba(130, 86, 68, 0.22)';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isPartner) {
    ctx.fillStyle = '#3f2a22';
    ctx.beginPath();
    ctx.arc(0, -1.5 * s, 15 * s, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(8 * s, -9 * s, 0, -9 * s);
    ctx.quadraticCurveTo(-9 * s, -9 * s, -15 * s, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Crisp short dark espresso-black two-block parted hair while sleeping!
    ctx.fillStyle = '#261e1b';
    ctx.beginPath();
    ctx.moveTo(-15 * s, -1.5 * s);
    ctx.bezierCurveTo(-16.5 * s, -11 * s, -9 * s, -16.5 * s, -1.5 * s, -14 * s);
    ctx.bezierCurveTo(5.5 * s, -17.5 * s, 16.8 * s, -11.5 * s, 15.2 * s, -1.2 * s);
    ctx.quadraticCurveTo(10.5 * s, -7.8 * s, -1 * s, -9.8 * s);
    ctx.quadraticCurveTo(-10 * s, -8.2 * s, -15 * s, -1.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#261e1b';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.moveTo(-6 * s, -9 * s);
    ctx.quadraticCurveTo(-4.5 * s, -5.2 * s, 0.8 * s, -6 * s);
    ctx.stroke();
  }

  ctx.fillStyle = `rgba(244, 134, 150, ${Math.max(0.32, blush * 0.55)})`;
  ctx.beginPath();
  ctx.ellipse(-7.5 * s, 3.8 * s, 3.2 * s, 1.8 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5 * s, 3.8 * s, 3.2 * s, 1.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3a2a26';
  ctx.lineWidth = 1.45 * s;
  ctx.lineCap = 'round';
  [-5 * s, 5 * s].forEach((ex) => {
    ctx.beginPath();
    ctx.arc(ex, 1 * s, 2.3 * s, 0.2, Math.PI - 0.2);
    ctx.stroke();
  });

  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.arc(0, 4.8 * s, 2.1 * s, 0.25, Math.PI - 0.25);
  ctx.stroke();

  ctx.restore();
}

export function drawThoughtBubble(ctx, cam, gx, gy, gz, text, alpha = 1, offsetX = 0, offsetY = 0) {
  if (!text || alpha <= 0.02) return;
  const p = cam.toScreen(gx, gy, gz);
  const s = cam.scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${Math.round(11.5 * s)}px "Quicksand", "Nunito", -apple-system, BlinkMacSystemFont, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 10 * s;
  const w = metrics.width + padX * 2;
  const h = 24 * s;
  const cx = p.x + offsetX * s;
  const bx = cx - w * 0.5;
  const by = p.y - (74 - offsetY) * s - h;

  ctx.fillStyle = 'rgba(72, 42, 42, 0.14)';
  roundRectPath(ctx, bx, by + 2.5 * s, w, h, 12 * s);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 246, 0.96)';
  roundRectPath(ctx, bx, by, w, h, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(222, 165, 168, 0.55)';
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 250, 246, 0.96)';
  ctx.beginPath();
  ctx.moveTo(cx - 4 * s, by + h - 1 * s);
  ctx.lineTo(cx, by + h + 5 * s);
  ctx.lineTo(cx + 4 * s, by + h - 1 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5c3c3c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, by + h * 0.52);
  ctx.restore();
}

export function drawIntimacyFloat(ctx, cam, item) {
  const p = cam.toScreen(item.x, item.y, item.z);
  const s = cam.scale;
  const progress = item.age / item.duration;
  const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.55) / 0.45);
  const riseY = progress * 54 * s;

  ctx.save();
  ctx.globalAlpha = alpha;
  const fontSize = Math.round(13.5 * s);
  ctx.font = `700 ${fontSize}px "Quicksand", "Nunito", -apple-system, sans-serif`;
  const text = item.label;
  const tw = ctx.measureText(text).width;
  const w = tw + 26 * s;
  const h = 28 * s;
  const bx = p.x - w * 0.5;
  const by = p.y - 108 * s - riseY;

  const grad = ctx.createLinearGradient(bx, by, bx + w, by + h);
  if (item.gold) {
    grad.addColorStop(0, '#ffb85c');
    grad.addColorStop(1, '#f2785c');
  } else {
    grad.addColorStop(0, '#ff85a1');
    grad.addColorStop(1, '#f46b88');
  }
  ctx.shadowColor = 'rgba(244, 107, 136, 0.35)';
  ctx.shadowBlur = 12 * s;
  ctx.fillStyle = grad;
  roundRectPath(ctx, bx, by, w, h, 14 * s);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x, by + h * 0.53);
  ctx.restore();
}
