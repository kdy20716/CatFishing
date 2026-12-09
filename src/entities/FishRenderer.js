/**
 * High-Craft 2D Procedural Fish & Marine Creature Renderer
 * Storybook / Cozy Illustrated style with organic silhouettes, top-down shading,
 * clipped species patterns, translucent animated fins, and glossy expressive eyes.
 */

// Fast color helper: hex/rgb -> shaded/tinted rgba without slow regex overhead
function adjustColor(hex, amount) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#888888';
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const num = parseInt(h, 16);
  if (isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return `rgba(255,255,255,${alpha})`;
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const num = parseInt(h, 16);
  if (isNaN(num)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
}

/** Draw an expressive glossy eye with sclera/iris, dark pupil, and crisp catchlight */
function drawEye(ctx, x, y, r, irisColor = '#ffffff', pupilColor = '#0f172a', glow = false) {
  ctx.save();
  if (glow) {
    ctx.fillStyle = hexToRgba(irisColor, 0.35);
    ctx.beginPath();
    ctx.arc(x, y, r * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }
  // Outer rim
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
  ctx.fill();
  // Iris / Sclera
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Pupil
  ctx.fillStyle = pupilColor;
  ctx.beginPath();
  ctx.arc(x + r * 0.18, y, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  // Primary catchlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.28, Math.max(0.65, r * 0.3), 0, Math.PI * 2);
  ctx.fill();
  // Secondary tiny glint
  if (r >= 2.2) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(x + r * 0.35, y + r * 0.3, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw a curved gill cover arc */
function drawGill(ctx, x, y, h, color = 'rgba(15, 23, 42, 0.32)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, h, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  ctx.restore();
}

/** Draw subtle dorsal specular sheen along upper body */
function drawBackSheen(ctx, x, y, rx, ry, alpha = 0.26) {
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw an organic fusiform (torpedo/teardrop) fish body path */
function traceFishBody(ctx, rx, ry, snoutSharp = 0.15) {
  ctx.beginPath();
  ctx.moveTo(rx, 0);
  // Upper back curve from snout to tail wrist
  ctx.bezierCurveTo(
    rx * (0.75 - snoutSharp * 0.2), -ry * 1.05,
    -rx * 0.35, -ry * 1.02,
    -rx * 0.92, -ry * 0.22
  );
  // Tail wrist
  ctx.lineTo(-rx * 0.92, ry * 0.22);
  // Lower belly curve from tail wrist to snout
  ctx.bezierCurveTo(
    -rx * 0.35, ry * 1.02,
    rx * (0.75 - snoutSharp * 0.2), ry * 1.05,
    rx, 0
  );
  ctx.closePath();
}

/** Fill body with rich top-down lighting gradient & soft dark outline */
function fillShadedBody(ctx, topCol, midCol, bellyCol, ry, outlineCol = null, lineW = 1.3) {
  const grad = ctx.createLinearGradient(0, -ry, 0, ry);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.55, midCol);
  grad.addColorStop(1, bellyCol);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = outlineCol || adjustColor(midCol, -55);
  ctx.lineWidth = lineW;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Draw a forked or rounded animated tail fin */
function drawTailFin(ctx, x, wag, len, spread, color, forkDepth = 0.38, outline = null) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(wag);
  const grad = ctx.createLinearGradient(0, 0, -len, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, hexToRgba(color, 0.72));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -spread * 0.18);
  ctx.quadraticCurveTo(-len * 0.55, -spread * 0.75, -len, -spread);
  ctx.quadraticCurveTo(-len * (1 - forkDepth * 0.5), -spread * 0.25, -len * (1 - forkDepth), 0);
  ctx.quadraticCurveTo(-len * (1 - forkDepth * 0.5), spread * 0.25, -len, spread);
  ctx.quadraticCurveTo(-len * 0.55, spread * 0.75, 0, spread * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = outline || adjustColor(color, -45);
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Subtle fin rays
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2, -1); ctx.lineTo(-len * 0.8, -spread * 0.65);
  ctx.moveTo(-2, 0); ctx.lineTo(-len * (1 - forkDepth) * 0.85, 0);
  ctx.moveTo(-2, 1); ctx.lineTo(-len * 0.8, spread * 0.65);
  ctx.stroke();
  ctx.restore();
}

/** Draw a fluttering pectoral side fin */
function drawPectoralFin(ctx, x, y, len, width, angle, color, wag = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + wag * 0.8);
  ctx.fillStyle = hexToRgba(color, 0.82);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.4, width * 1.1, -len, width * 0.45);
  ctx.quadraticCurveTo(-len * 0.7, -width * 0.3, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = adjustColor(color, -45);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

/** Draw a sweeping dorsal fin along the back */
function drawDorsalFin(ctx, x1, y1, x2, y2, peakX, peakY, color, outline = null) {
  ctx.save();
  const grad = ctx.createLinearGradient(peakX, peakY, peakX, y1);
  grad.addColorStop(0, hexToRgba(color, 0.92));
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(peakX, peakY, x2, y2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = outline || adjustColor(color, -45);
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

export function renderFishSpecies(fish, ctx, type) {
  const c = fish.data.colors || {};
  const id = fish.data.id || '';
  const t = fish.animTime || 0;
  const speed = fish.tailSpeed || 1;
  const tailWag = Math.sin(t * speed * 7.5) * 0.22;
  const finFlutter = Math.sin(t * speed * 9 + 1.2) * 0.25;

  // Route specific species that previously shared generic drawTypes to bespoke visuals
  let resolvedType = type;
  if (id === 'gulper_eel') resolvedType = 'gulper_eel';
  else if (id === 'dumbo_octopus') resolvedType = 'dumbo_octopus';
  else if (id === 'barreleye') resolvedType = 'barreleye';
  else if (id === 'vampire_squid') resolvedType = 'vampire_squid';
  else if (id === 'jewel_squid') resolvedType = 'jewel_squid';
  else if (id === 'hadal_snailfish') resolvedType = 'hadal_snailfish';
  else if (id === 'cosmic_jelly') resolvedType = 'cosmic_jelly';
  else if (id === 'supernova_angler') resolvedType = 'supernova_angler';

  ctx.save();

  switch (resolvedType) {
    // =========================================================
    // 🌊 SHALLOW ZONE SPECIES
    // =========================================================
    case 'anchovy': {
      const body = c.body || '#7fb8ff';
      const fin = c.fin || '#4d94ff';
      drawTailFin(ctx, -14, tailWag, 9, 7, fin, 0.45);
      drawDorsalFin(ctx, 2, -5.5, -8, -4.5, -4, -10.5, fin);
      traceFishBody(ctx, 16, 6, 0.25);
      fillShadedBody(ctx, adjustColor(body, -18), body, '#eef6ff', 6);
      // Silvery iridescent lateral stripe
      ctx.save();
      traceFishBody(ctx, 16, 6, 0.25);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(-15, -1.2, 30, 2.2);
      ctx.restore();
      drawBackSheen(ctx, 2, -3.2, 8, 1.5, 0.35);
      drawGill(ctx, 9, 0.5, 3.8);
      drawPectoralFin(ctx, 4, 2.5, 6, 3, 0.3, fin, finFlutter);
      drawEye(ctx, 11, -1.2, 2.1, '#ffffff', '#0f172a');
      break;
    }

    case 'guppy': {
      const body = c.body || '#ff8fa3';
      const fin = c.fin || '#72efdd';
      // Flowing translucent rainbow veil tail
      ctx.save();
      ctx.translate(-9, 0);
      ctx.rotate(tailWag * 1.15);
      const tGrad = ctx.createLinearGradient(0, -10, -18, 10);
      tGrad.addColorStop(0, body);
      tGrad.addColorStop(0.5, fin);
      tGrad.addColorStop(1, '#ffd166');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.bezierCurveTo(-9, -14, -18, -12, -20, -5);
      ctx.quadraticCurveTo(-16, 0, -20, 5);
      ctx.bezierCurveTo(-18, 12, -9, 14, 0, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = adjustColor(fin, -45);
      ctx.lineWidth = 1;
      ctx.stroke();
      // Delicate veil rays
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 0.8;
      [-7, -3, 0, 3, 7].forEach(ry => {
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(-17, ry);
        ctx.stroke();
      });
      ctx.restore();

      // Ribbon dorsal fin
      drawDorsalFin(ctx, 3, -5.5, -8, -4, -6, -13, fin);
      // Plump body
      traceFishBody(ctx, 12.5, 6.5, 0.1);
      fillShadedBody(ctx, adjustColor(body, 15), body, '#fff0f3', 6.5);
      drawBackSheen(ctx, 2, -3.5, 6, 1.8, 0.35);
      drawGill(ctx, 6.5, 0.5, 3.5);
      drawPectoralFin(ctx, 2.5, 2.5, 5.5, 3, 0.4, fin, finFlutter);
      drawEye(ctx, 8, -1.2, 2.2, '#fff5f7', '#1e293b');
      break;
    }

    case 'clownfish': {
      const body = c.body || '#ff6d00';
      const fin = c.fin || '#ff8500';
      // Rounded orange tail with crisp black trim
      ctx.save();
      ctx.translate(-14, 0);
      ctx.rotate(tailWag);
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(-10, -10, -11, 0);
      ctx.quadraticCurveTo(-10, 10, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Double rounded dorsal fins
      drawDorsalFin(ctx, 8, -7, -2, -8, 3, -15, fin, '#1e1b18');
      drawDorsalFin(ctx, -2, -8, -11, -5, -7, -14, fin, '#1e1b18');
      // Ventral fin
      drawDorsalFin(ctx, 1, 8, -9, 5.5, -5, 13.5, fin, '#1e1b18');

      // Plump anemonefish body
      traceFishBody(ctx, 17, 9.5, 0.05);
      fillShadedBody(ctx, adjustColor(body, 15), body, adjustColor(body, -18), 9.5, '#1e1b18', 1.4);

      // Clipped 3 iconic white bands with crisp dark borders!
      ctx.save();
      traceFishBody(ctx, 17, 9.5, 0.05);
      ctx.clip();
      const drawBand = (bx, w, curve) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx - w / 2, -12);
        ctx.quadraticCurveTo(bx - w / 2 + curve, 0, bx - w / 2, 12);
        ctx.lineTo(bx + w / 2, 12);
        ctx.quadraticCurveTo(bx + w / 2 + curve, 0, bx + w / 2, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawBand(7.5, 3.6, 2.5);
      drawBand(-1.5, 4.4, 3.2);
      drawBand(-11.5, 2.8, 1.5);
      ctx.restore();

      drawBackSheen(ctx, 2, -5.5, 9, 2.2, 0.25);
      drawPectoralFin(ctx, 4, 2.5, 8.5, 5.2, 0.25, fin, finFlutter);
      drawEye(ctx, 12, -2, 2.5, '#ffd166', '#0f172a');
      // Cute smile
      ctx.strokeStyle = '#5a2200';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(15, 1.8, 2.5, 0.2, 1.3);
      ctx.stroke();
      break;
    }

    case 'pufferfish': {
      const body = c.body || '#ffe680';
      const belly = c.belly || '#fffbeb';
      const fin = c.fin || '#f4a261';
      const puffed = !!fish.isPuffed;
      const rx = puffed ? 20 : 15;
      const ry = puffed ? 19 : 12.5;

      // Tiny fluttering tail
      drawTailFin(ctx, -rx + 2, tailWag * 1.2, 8, 6.5, fin, 0.2);
      // Small dorsal & anal fins
      drawDorsalFin(ctx, -4, -ry + 2, -11, -ry + 5, -8, -ry - 4, fin);
      drawDorsalFin(ctx, -4, ry - 2, -11, ry - 5, -8, ry + 4, fin);

      // Spines (subtle bumps normally, dramatic spikes when puffed!)
      ctx.fillStyle = '#e9c46a';
      ctx.strokeStyle = '#8d5b2d';
      ctx.lineWidth = 1;
      const spikeCount = puffed ? 16 : 8;
      const spikeLen = puffed ? 6.5 : 2.2;
      for (let i = 0; i < spikeCount; i++) {
        const a = (i / spikeCount) * Math.PI * 2;
        const sx = Math.cos(a) * rx;
        const sy = Math.sin(a) * ry;
        const nx = Math.cos(a);
        const ny = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(sx - ny * 2.2, sy + nx * 2.2);
        ctx.lineTo(sx + nx * spikeLen, sy + ny * spikeLen);
        ctx.lineTo(sx + ny * 2.2, sy - nx * 2.2);
        ctx.closePath();
        ctx.fill();
        if (puffed) ctx.stroke();
      }

      // Chubby round body
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, adjustColor(body, -12), body, belly, ry, '#8d5b2d', 1.4);

      // Clipped cream belly & dorsal freckles
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(2, ry * 0.52, rx * 0.95, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180, 120, 40, 0.35)';
      [[-5, -5], [0, -7], [5, -5], [-8, -2], [-2, -2]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      drawBackSheen(ctx, -1, -ry * 0.55, rx * 0.45, 2.5, 0.32);
      drawPectoralFin(ctx, 1, 2, 7.5, 4.5, 0.15, fin, finFlutter * 1.4);
      // Big expressive cute eye
      drawEye(ctx, rx * 0.52, -ry * 0.22, puffed ? 3.5 : 3.0, '#ffffff', '#0f172a');
      // Cute rosy cheek
      ctx.fillStyle = 'rgba(255, 117, 143, 0.35)';
      ctx.beginPath();
      ctx.arc(rx * 0.42, ry * 0.15, 2.6, 0, Math.PI * 2);
      ctx.fill();
      // Pursed "o" puffer mouth
      ctx.fillStyle = '#e76f51';
      ctx.beginPath();
      ctx.ellipse(rx - 0.5, 1.5, 2.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'jellyfish':
    case 'gold_jelly':
    case 'cosmic_jelly': {
      const isCosmic = resolvedType === 'cosmic_jelly';
      const isGold = resolvedType === 'gold_jelly';
      const body = c.body || (isCosmic ? '#7209b7' : isGold ? '#ffd166' : '#ff99e5');
      const tent = c.tentacle || (isCosmic ? '#4cc9f0' : isGold ? '#ffbe0b' : '#f7aef8');
      const glowCol = c.glow || (isCosmic ? '#f72585' : isGold ? '#fff3b0' : '#ffc6ff');
      const pulse = Math.sin(t * 3.2) * 0.1;
      const bellW = (isCosmic ? 22 : isGold ? 18 : 16) * (1 + pulse);
      const bellH = (isCosmic ? 16 : isGold ? 14 : 13) * (1 - pulse * 0.6);

      // Soft bioluminescent halo
      const halo = ctx.createRadialGradient(0, -4, 3, 0, -4, bellW * 1.65);
      halo.addColorStop(0, hexToRgba(glowCol, isCosmic || isGold ? 0.42 : 0.22));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -4, bellW * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Flowing tentacles (multi-layered)
      for (let i = -3; i <= 3; i++) {
        const tx = i * (bellW * 0.23);
        const len = (isCosmic ? 34 : 26) + (3 - Math.abs(i)) * 4;
        const sway1 = Math.sin(t * 3.2 + i * 0.9) * 6;
        const sway2 = Math.cos(t * 2.8 + i * 1.1) * 7;
        ctx.strokeStyle = hexToRgba(tent, i % 2 === 0 ? 0.78 : 0.48);
        ctx.lineWidth = i === 0 ? 2.4 : 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.bezierCurveTo(tx + sway1, len * 0.35, tx - sway2, len * 0.7, tx + sway1 * 0.7, len);
        ctx.stroke();
      }

      // Ruffled translucent bell dome
      const bellGrad = ctx.createRadialGradient(-bellW * 0.2, -bellH * 0.55, 2, 0, -2, bellW);
      bellGrad.addColorStop(0, '#ffffff');
      bellGrad.addColorStop(0.28, hexToRgba(glowCol, 0.85));
      bellGrad.addColorStop(0.75, hexToRgba(body, 0.8));
      bellGrad.addColorStop(1, hexToRgba(adjustColor(body, -35), 0.88));
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.moveTo(-bellW, 1);
      ctx.bezierCurveTo(-bellW, -bellH * 1.35, bellW, -bellH * 1.35, bellW, 1);
      // Scalloped bottom rim
      const lobes = 4;
      for (let k = lobes - 1; k >= 0; k--) {
        const x1 = -bellW + (k + 1) * (bellW * 2 / lobes);
        const x0 = -bellW + k * (bellW * 2 / lobes);
        const xm = (x0 + x1) / 2;
        ctx.quadraticCurveTo(xm, 5, x0, 1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hexToRgba(glowCol, 0.8);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner translucent horseshoe organs / cosmic sparkles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-bellW * 0.28, -bellH * 0.42, bellW * 0.22, bellH * 0.16, -0.35, 0, Math.PI * 2);
      ctx.fill();
      if (isCosmic) {
        ctx.fillStyle = '#ffd166';
        [[-7, -7], [4, -9], [8, -4], [-2, -3]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'butterfly': {
      const body = c.body || '#ffd166';
      const fin = c.fin || '#ffb703';
      // Delicate translucent tail
      drawTailFin(ctx, -14, tailWag, 9, 8.5, '#fff3b0', 0.22, '#b58300');
      // Tall sweeping dorsal & anal fins
      drawDorsalFin(ctx, 8, -11, -12, -5, -6, -19, fin, '#9a6700');
      drawDorsalFin(ctx, 5, 11, -12, 5, -6, 18.5, fin, '#9a6700');

      // Disc-shaped body with pointed tropical snout
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.quadraticCurveTo(13, -4, 9, -10);
      ctx.bezierCurveTo(2, -16, -10, -14, -15, -3);
      ctx.lineTo(-15, 3);
      ctx.bezierCurveTo(-10, 14, 2, 16, 9, 10);
      ctx.quadraticCurveTo(13, 4, 19, 0);
      ctx.closePath();
      fillShadedBody(ctx, '#ffe88a', body, '#fff8d6', 14, '#8a5a00', 1.35);

      // Clipped tropical stripes & false eyespot (ocellus)
      ctx.save();
      ctx.clip();
      // Bold vertical eye band
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(11, -15);
      ctx.quadraticCurveTo(7.5, 0, 9.5, 15);
      ctx.lineTo(5.5, 15);
      ctx.quadraticCurveTo(3.5, 0, 7, -15);
      ctx.closePath();
      ctx.fill();
      // Subtle chevron lines
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
      ctx.lineWidth = 1.2;
      [-2, -6].forEach(cx => {
        ctx.beginPath();
        ctx.moveTo(cx + 3, -13);
        ctx.lineTo(cx - 2, 0);
        ctx.lineTo(cx + 3, 13);
        ctx.stroke();
      });
      // False eyespot near tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-8.5, -4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-8.5, -4, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawPectoralFin(ctx, 2, 3, 7, 4, 0.3, '#fff3b0', finFlutter);
      drawEye(ctx, 8.8, -2.5, 2.3, '#ffd166', '#0f172a');
      break;
    }

    case 'flounder': {
      const body = c.body || '#c89b6e';
      const fin = adjustColor(body, -25);
      // Tail fin
      drawTailFin(ctx, -18, tailWag, 9, 7.5, fin, 0.15);
      // Continuous undulating fringe fin around the flatfish rim
      const wave = Math.sin(t * 5) * 1.5;
      ctx.fillStyle = hexToRgba(fin, 0.72);
      ctx.beginPath();
      ctx.ellipse(-1, 0, 20, 14.5 + wave * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = adjustColor(body, -55);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Flat diamond-oval body
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.bezierCurveTo(12, -13, -8, -13, -18, -2.5);
      ctx.lineTo(-18, 2.5);
      ctx.bezierCurveTo(-8, 13, 12, 13, 20, 0);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(body, 12), body, adjustColor(body, -18), 12, '#5c4028', 1.3);

      // Sandy mottled camouflage spots (clipped)
      ctx.save();
      ctx.clip();
      const spots = [[-8, -5, 2.8], [-2, 4, 3.2], [4, -4, 2.2], [-11, 3, 2.4], [1, -1, 2.6], [8, 5, 2]];
      spots.forEach(([sx, sy, sr], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(92, 64, 40, 0.42)' : 'rgba(255, 243, 224, 0.42)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Lateral line
      ctx.strokeStyle = 'rgba(92, 64, 40, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(2, -1.5, 11, 0);
      ctx.stroke();

      // Iconic paired flatfish eyes perched together on the upper side!
      drawEye(ctx, 11.5, -4.8, 2.3, '#fefae0', '#0f172a');
      drawEye(ctx, 13.8, -0.8, 2.1, '#fefae0', '#0f172a');
      // Cute tilted mouth
      ctx.strokeStyle = '#5c4028';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(17.5, 2.2, 2.2, 0.4, 1.8);
      ctx.stroke();
      break;
    }

    case 'sunfish': {
      // Iconic Golden Baby Ocean Sunfish (Mola mola)!
      const body = c.body || '#ffd166';
      const belly = c.belly || '#fff3b0';
      const fin = c.fin || '#f59e0b';
      const flap = Math.sin(t * 4.5) * 0.22;

      // Iconic tall vertical dorsal paddle fin
      ctx.save();
      ctx.translate(-5, -14);
      ctx.rotate(-0.12 + flap);
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(4, 2);
      ctx.quadraticCurveTo(0, -16, -5, -19);
      ctx.quadraticCurveTo(-8, -10, -4, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Iconic tall vertical anal paddle fin
      ctx.save();
      ctx.translate(-5, 14);
      ctx.rotate(0.12 - flap);
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(0, 16, -5, 19);
      ctx.quadraticCurveTo(-8, 10, -4, -3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Scalloped clavus (rudder tail)
      ctx.fillStyle = adjustColor(fin, -10);
      ctx.beginPath();
      ctx.moveTo(-12, -13);
      ctx.quadraticCurveTo(-19, -7, -16, -4);
      ctx.quadraticCurveTo(-20, 0, -16, 4);
      ctx.quadraticCurveTo(-19, 7, -12, 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Tall rounded sunfish disc body
      ctx.beginPath();
      ctx.ellipse(1, 0, 16, 15.5, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#ffe066', body, belly, 15.5, '#92400e', 1.4);

      // Shimmering white sun-spots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      [[-5, -5, 2.2], [-8, 3, 1.8], [-1, 6, 2.4], [2, -7, 1.7]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      drawBackSheen(ctx, 2, -8, 7, 2.5, 0.35);
      drawPectoralFin(ctx, 2, 1.5, 6.5, 4, -0.1, fin, finFlutter);
      drawEye(ctx, 9.5, -3.5, 3.0, '#ffffff', '#0f172a');
      // Surprised tiny "o" mouth
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(15.5, 1, 1.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'seahorse': {
      const body = c.body || (id === 'emerald_seahorse' ? '#2ec4b6' : '#7209b7');
      const glow = c.glow || (id === 'emerald_seahorse' ? '#80ffdb' : '#f72585');
      const star = c.star || '#ffd166';
      const bob = Math.sin(t * 3.5) * 1.8;

      ctx.save();
      ctx.translate(0, bob);

      // Fluttering translucent dorsal fin on back
      ctx.save();
      ctx.translate(-6, -3);
      ctx.fillStyle = hexToRgba(glow, 0.78);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(-12 + Math.sin(t * 14) * 2.5, -2, -10 + Math.sin(t * 14) * 2.5, 4);
      ctx.quadraticCurveTo(-5, 6, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = adjustColor(glow, -40);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Curved prehensile tail spiral
      ctx.strokeStyle = adjustColor(body, -45);
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-1, 8);
      ctx.bezierCurveTo(-8, 17, -6, 26, 2, 26);
      ctx.bezierCurveTo(8, 26, 9, 20, 4, 19);
      ctx.stroke();
      ctx.strokeStyle = body;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Iconic S-curved plump seahorse torso & neck
      ctx.beginPath();
      ctx.moveTo(3, -14);
      ctx.bezierCurveTo(12, -8, 12, 4, 1, 11);
      ctx.bezierCurveTo(-7, 9, -8, -4, -3, -13);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(body, 22), body, adjustColor(body, -25), 14, adjustColor(body, -55), 1.3);

      // Bony armor belly ridges
      ctx.strokeStyle = hexToRgba(glow, 0.55);
      ctx.lineWidth = 1.1;
      [-7, -2, 3, 7].forEach(ry => {
        ctx.beginPath();
        ctx.moveTo(-4, ry);
        ctx.quadraticCurveTo(2, ry + 1.5, 7, ry);
        ctx.stroke();
      });

      // Head & tubular snout
      ctx.beginPath();
      ctx.moveTo(5, -22);
      ctx.lineTo(17, -19.5);
      ctx.lineTo(17, -16);
      ctx.lineTo(6, -15);
      ctx.quadraticCurveTo(0, -11, -4, -16);
      ctx.quadraticCurveTo(-5, -24, 5, -22);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(body, 25), body, adjustColor(body, -20), 10, adjustColor(body, -55), 1.3);

      // Coronet crown spines
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(-2, -22); ctx.lineTo(-4, -29); ctx.lineTo(1, -24);
      ctx.lineTo(3, -30); ctx.lineTo(5, -23);
      ctx.closePath();
      ctx.fill();

      // Glowing starlight speckles
      ctx.fillStyle = star;
      [[-1, -5], [3, -1], [1, 4], [-2, -16]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      });

      drawEye(ctx, 4.5, -18.5, 2.4, '#ffd166', '#0f172a', id !== 'emerald_seahorse');
      ctx.restore();
      break;
    }

    case 'lionfish': {
      const body = c.body || '#d62828';
      const fin = c.fin || '#f4a261';
      const stripe = c.pattern || '#fff8f0';

      // Dramatic feathered venomous dorsal spines radiating upward
      for (let i = 0; i < 7; i++) {
        const sx = 8 - i * 3.2;
        const angle = -0.35 - i * 0.14 + Math.sin(t * 5 + i) * 0.08;
        const len = 18 + (i === 2 || i === 3 ? 5 : 0);
        const ex = sx + Math.sin(angle) * len;
        const ey = -8 - Math.cos(angle) * len;
        // Translucent spine web
        ctx.strokeStyle = i % 2 === 0 ? body : stripe;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, -7);
        ctx.quadraticCurveTo(sx + Math.sin(angle) * len * 0.6, -8 - len * 0.55, ex, ey);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Spotted translucent tail fin
      drawTailFin(ctx, -16, tailWag, 12, 10, '#ffd6a5', 0.18, '#9b2226');

      // Plump striped body
      traceFishBody(ctx, 17, 10, 0.15);
      fillShadedBody(ctx, adjustColor(body, 10), body, '#fff1e6', 10, '#6a040f', 1.35);

      // Zebra stripes (clipped)
      ctx.save();
      traceFishBody(ctx, 17, 10, 0.15);
      ctx.clip();
      ctx.fillStyle = stripe;
      [-11, -5, 1, 7].forEach(bx => {
        ctx.fillRect(bx, -12, 2.8, 24);
      });
      ctx.restore();

      // Fan-like lower pectoral feather fins
      for (let i = 0; i < 4; i++) {
        const ang = 0.35 + i * 0.25 + finFlutter * 0.5;
        ctx.strokeStyle = i % 2 === 0 ? fin : stripe;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(4 - i * 1.5, 4);
        ctx.quadraticCurveTo(0 - i * 3, 14, -6 - i * 4, 18 + Math.sin(t * 5 + i) * 2);
        ctx.stroke();
      }

      drawEye(ctx, 11, -2.5, 2.5, '#ffd166', '#0f172a');
      break;
    }

    // =========================================================
    // 🌅 MID ZONE SPECIES
    // =========================================================
    case 'bream':
    case 'koibream': {
      const isKoi = resolvedType === 'koibream';
      const body = c.body || (isKoi ? '#ff7b00' : '#ff5c8a');
      const belly = c.belly || (isKoi ? '#fff3b0' : '#ffd6e0');
      const fin = c.fin || (isKoi ? '#e85d04' : '#c9184a');

      drawTailFin(ctx, -20, tailWag, 13, 13, fin, 0.42);
      // Spiny regal dorsal fin
      drawDorsalFin(ctx, 10, -11, -15, -7, -2, -21, fin);
      drawDorsalFin(ctx, -2, 12, -14, 7, -9, 18, fin);

      // Proud deep-bodied sea bream contour
      traceFishBody(ctx, 23, 14, 0.12);
      fillShadedBody(ctx, adjustColor(body, -10), body, belly, 14, adjustColor(fin, -35), 1.4);

      // Clipped scales / Koi calico pattern
      ctx.save();
      traceFishBody(ctx, 23, 14, 0.12);
      ctx.clip();
      if (isKoi) {
        ctx.fillStyle = c.spot || '#d62828';
        [[-8, -6, 6], [5, -7, 5.5], [-2, 4, 5], [12, -3, 4]].forEach(([sx, sy, sr]) => {
          ctx.beginPath();
          ctx.ellipse(sx, sy, sr, sr * 0.75, 0.3, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-12, 2, 5, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle blue-pearl dorsal shimmer & scale arcs
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        for (let sx = -10; sx <= 6; sx += 5) {
          for (let sy = -5; sy <= 4; sy += 4.5) {
            ctx.beginPath();
            ctx.arc(sx, sy, 2.8, -0.7, 0.7);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      drawBackSheen(ctx, 2, -8, 12, 2.8, 0.28);
      drawGill(ctx, 12, 1, 7.5);
      drawPectoralFin(ctx, 7, 3.5, 11, 5.5, 0.3, fin, finFlutter);
      drawEye(ctx, 15, -3.5, 3.0, '#ffe8d6', '#0f172a');
      // Subtle mouth
      ctx.strokeStyle = adjustColor(fin, -40);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(22, 1); ctx.lineTo(18, 2.5);
      ctx.stroke();
      break;
    }

    case 'mackerel': {
      const body = c.body || '#0077b6';
      const fin = c.fin || '#023e8a';
      drawTailFin(ctx, -24, tailWag, 14, 12, fin, 0.55);
      drawDorsalFin(ctx, 5, -7.5, -5, -7, -1, -15, fin);
      drawDorsalFin(ctx, -8, -6.5, -16, -4.5, -12, -11, fin);
      drawDorsalFin(ctx, -8, 6.5, -16, 4.5, -12, 11, '#90e0ef');

      traceFishBody(ctx, 27, 8.5, 0.32);
      fillShadedBody(ctx, '#023e8a', body, '#e0f2fe', 8.5, '#03045e', 1.35);

      // Iconic wavy mackerel tiger stripes on upper back (clipped)
      ctx.save();
      traceFishBody(ctx, 27, 8.5, 0.32);
      ctx.clip();
      ctx.strokeStyle = '#03045e';
      ctx.lineWidth = 1.8;
      for (let x = -18; x <= 12; x += 5) {
        ctx.beginPath();
        ctx.moveTo(x, -9);
        ctx.quadraticCurveTo(x - 2, -4, x + 1, -1);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(-24, 0, 48, 2.2);
      ctx.restore();

      drawGill(ctx, 15, 0.5, 5.2);
      drawPectoralFin(ctx, 10, 3, 9, 4, 0.25, '#48cae4', finFlutter);
      drawEye(ctx, 19.5, -1.8, 2.7, '#e0f2fe', '#000814');
      break;
    }

    case 'flying': {
      const body = c.body || '#0096c7';
      const wing = c.wing || '#90e0ef';
      // Asymmetric flying-fish tail (longer lower lobe for skimming water!)
      ctx.save();
      ctx.translate(-22, 0);
      ctx.rotate(tailWag);
      ctx.fillStyle = '#0077b6';
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-15, 14);
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawDorsalFin(ctx, -6, -6.5, -16, -4.5, -11, -12, '#0077b6');
      traceFishBody(ctx, 24, 7.5, 0.28);
      fillShadedBody(ctx, '#023e8a', body, '#e0fbfc', 7.5, '#03045e', 1.3);

      // HUGE iconic iridescent glider pectoral wing!
      ctx.save();
      ctx.translate(9, 1);
      ctx.rotate(-0.18 + Math.sin(t * 7) * 0.14);
      const wGrad = ctx.createLinearGradient(0, 0, -28, -14);
      wGrad.addColorStop(0, hexToRgba(wing, 0.92));
      wGrad.addColorStop(0.6, 'rgba(173, 232, 244, 0.72)');
      wGrad.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-12, -16, -28, -18, -32, -8);
      ctx.bezierCurveTo(-24, 2, -10, 6, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0077b6';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Wing veins
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 0.75;
      [-10, -5, 0].forEach(vy => {
        ctx.beginPath();
        ctx.moveTo(-2, 1);
        ctx.lineTo(-27, vy - 4);
        ctx.stroke();
      });
      ctx.restore();

      drawGill(ctx, 13, 0.5, 4.5);
      drawEye(ctx, 17.5, -1.5, 2.7, '#caf0f8', '#03045e');
      break;
    }

    case 'squid':
    case 'vampire_squid':
    case 'jewel_squid': {
      const isVamp = resolvedType === 'vampire_squid';
      const isJewel = resolvedType === 'jewel_squid';
      const body = c.body || (isVamp ? '#780000' : isJewel ? '#480ca8' : '#d8b4fe');
      const tent = c.tentacle || (isVamp ? '#c1121f' : isJewel ? '#4cc9f0' : '#a855f7');

      // 2 long feeding tentacles + 6 waving arms
      for (let i = -3; i <= 3; i++) {
        const isLong = Math.abs(i) === 2;
        const len = isLong ? 34 : 24;
        const sway = Math.sin(t * 4.2 + i * 0.85) * 7;
        ctx.strokeStyle = tent;
        ctx.lineWidth = isLong ? 2.1 : 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, i * 2.2);
        ctx.quadraticCurveTo(-8 - len * 0.5, i * 2.5 + sway, -8 - len, i * 3 - sway * 0.8);
        ctx.stroke();
      }
      // Vampire squid webbed cloak between arms
      if (isVamp) {
        ctx.fillStyle = 'rgba(120, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.moveTo(-8, -9);
        ctx.quadraticCurveTo(-24, 0, -8, 9);
        ctx.closePath();
        ctx.fill();
      }

      // Triangular lateral mantle fins
      ctx.fillStyle = adjustColor(body, -15);
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(12, -13);
      ctx.lineTo(8, -5);
      ctx.lineTo(8, 5);
      ctx.lineTo(12, 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = adjustColor(body, -50);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Torpedo mantle
      ctx.beginPath();
      ctx.moveTo(27, 0);
      ctx.bezierCurveTo(16, -11, -2, -10, -10, -7);
      ctx.lineTo(-10, 7);
      ctx.bezierCurveTo(-2, 10, 16, 11, 27, 0);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(body, 20), body, adjustColor(body, -22), 10, adjustColor(body, -55), 1.3);

      // Jewel / Vampire bioluminescent dots
      if (isJewel || isVamp) {
        ctx.fillStyle = isVamp ? '#4cc9f0' : '#ffd166';
        [[14, -3], [6, 3], [0, -4], [-4, 2], [10, 4]].forEach(([gx, gy]) => {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      drawBackSheen(ctx, 8, -4.5, 9, 2, 0.3);
      // Big expressive squid eye
      drawEye(ctx, -4, -3.2, 3.2, isVamp ? '#38bdf8' : '#ffffff', '#0f172a', isVamp || isJewel);
      break;
    }

    case 'dumbo_octopus': {
      const body = c.body || '#ffb3c6';
      const ear = adjustColor(body, -18);
      const earFlap = Math.sin(t * 5.5) * 0.35;

      // Adorable ear-like fins on top of head!
      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(dir * 2, -10);
        ctx.rotate(dir * (0.45 + earFlap));
        ctx.fillStyle = ear;
        ctx.beginPath();
        ctx.ellipse(dir * 7, -3, 8, 4.2, dir * -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = adjustColor(body, -50);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      });

      // Soft scalloped webbed skirt of stubby tentacles
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.bezierCurveTo(-15, -16, 15, -16, 14, 2);
      ctx.quadraticCurveTo(16, 12, 9, 12);
      ctx.quadraticCurveTo(5, 7, 2, 13);
      ctx.quadraticCurveTo(-2, 8, -5, 13);
      ctx.quadraticCurveTo(-10, 8, -14, 11);
      ctx.closePath();
      fillShadedBody(ctx, '#ffe5ec', body, adjustColor(body, -15), 14, '#9d4edd', 1.3);

      drawBackSheen(ctx, -2, -8, 6, 2.5, 0.4);
      // Cute big glossy eyes + blush
      drawEye(ctx, 5, -2, 3.0, '#ffffff', '#1e1b4b');
      ctx.fillStyle = 'rgba(255, 77, 109, 0.4)';
      ctx.beginPath();
      ctx.arc(8.5, 2.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ribbon':
    case 'oarfish': {
      const isOar = resolvedType === 'oarfish';
      const body = c.body || '#e2e8f0';
      const crest = c.crest || (isOar ? '#e63946' : '#94a3b8');

      // Undulating sinuous ribbon body built from smooth wave path
      const segs = 12;
      const len = isOar ? 68 : 54;
      const topPts = [];
      const botPts = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs; // 0 = head, 1 = tail tip
        const x = len * 0.45 - u * len;
        const wy = Math.sin(t * 4.5 + u * 5.2) * (2.5 + u * 8.5);
        const halfH = (1 - u * 0.88) * (isOar ? 7.5 : 6.2);
        topPts.push([x, wy - halfH]);
        botPts.push([x, wy + halfH]);
      }

      // Flowing dorsal ribbon crest along entire back
      ctx.fillStyle = hexToRgba(crest, isOar ? 0.9 : 0.45);
      ctx.beginPath();
      ctx.moveTo(topPts[0][0] - 2, topPts[0][1]);
      for (let i = 1; i <= segs; i++) {
        ctx.lineTo(topPts[i][0], topPts[i][1] - (isOar ? 7.5 : 3.5) * (1 - i / segs * 0.5));
      }
      for (let i = segs; i >= 0; i--) {
        ctx.lineTo(topPts[i][0], topPts[i][1]);
      }
      ctx.closePath();
      ctx.fill();

      // Metallic silver body
      const bGrad = ctx.createLinearGradient(0, -10, 0, 10);
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(0.4, body);
      bGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(topPts[0][0] + 5, (topPts[0][1] + botPts[0][1]) * 0.5);
      for (let i = 0; i <= segs; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
      for (let i = segs; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Oarfish iconic crimson crown plumes!
      const hx = topPts[0][0];
      const hy = (topPts[0][1] + botPts[0][1]) * 0.5;
      if (isOar) {
        ctx.strokeStyle = crest;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(hx - k * 2, hy - 5);
          ctx.quadraticCurveTo(hx - 6 - k * 4, hy - 18 - k * 3, hx - 16 - k * 5, hy - 14 - k * 4 + Math.sin(t * 5 + k) * 3);
          ctx.stroke();
        }
      }
      drawEye(ctx, hx, hy - 1.5, 2.5, isOar ? '#ffd166' : '#ffffff', '#0f172a');
      break;
    }

    case 'turtle':
    case 'cosmic_turtle': {
      const isCosmic = resolvedType === 'cosmic_turtle';
      const flipperWag = Math.sin(t * 3.8) * 0.35;
      const bodyCol = c.body || (isCosmic ? '#4cc9f0' : '#74c69d');
      const shellCol = c.shell || (isCosmic ? '#3a0ca3' : '#2d6a4f');
      const patternCol = c.pattern || c.nebula || (isCosmic ? '#f72585' : '#1b4332');

      // Small tail
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-29, 0); ctx.lineTo(-21, 3.5);
      ctx.closePath();
      ctx.fill();

      // Back flippers
      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(-14, dir * 13);
        ctx.rotate(dir * (0.35 - flipperWag * 0.5));
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = adjustColor(bodyCol, -45);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      });

      // Graceful front sweeping flippers
      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(9, dir * 12);
        ctx.rotate(dir * (-0.5 + flipperWag));
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(6, dir * 14, 16, dir * 22, 21, dir * 21);
        ctx.bezierCurveTo(13, dir * 12, 4, dir * 4, -3, dir * 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = adjustColor(bodyCol, -45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });

      // Head & friendly beak
      ctx.beginPath();
      ctx.ellipse(23, 0, 10.5, 7.2, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, adjustColor(bodyCol, 18), bodyCol, adjustColor(bodyCol, -20), 7.2, adjustColor(bodyCol, -55), 1.3);
      drawEye(ctx, 27, -2.2, 2.5, isCosmic ? '#ffd166' : '#ffffff', '#0f172a', isCosmic);

      // Sculpted domed carapace shell
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 18.5, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, adjustColor(shellCol, 22), shellCol, adjustColor(shellCol, -28), 18.5, patternCol, 2);

      // Scute hexagonal pattern
      ctx.strokeStyle = hexToRgba(patternCol, 0.8);
      ctx.lineWidth = 1.4;
      ctx.fillStyle = hexToRgba(patternCol, 0.45);
      [[0, 0, 8.5, 6.5], [11.5, 0, 5.5, 5], [-11.5, 0, 5.5, 5], [0, -9.5, 6, 4], [0, 9.5, 6, 4]].forEach(([px, py, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      drawBackSheen(ctx, -2, -9, 11, 3.5, 0.22);
      if (isCosmic) {
        ctx.fillStyle = '#ffd166';
        [[0, 0, 2.5], [-10, -5, 1.6], [10, -5, 1.6], [-8, 7, 1.6], [8, 7, 1.6]].forEach(([sx, sy, sr]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'marlin':
    case 'sailfish': {
      const isSail = resolvedType === 'sailfish';
      const body = c.body || (isSail ? '#023e8a' : '#003566');
      const belly = c.belly || '#caf0f8';
      const fin = c.fin || '#0077b6';

      // High-speed crescent tail
      drawTailFin(ctx, -30, tailWag, 16, 18, fin, 0.62, '#03045e');

      // Majestic dorsal fin (massive billowing sail for sailfish, sleek sickle for marlin!)
      if (isSail) {
        const sailWave = Math.sin(t * 4.5) * 3;
        const sGrad = ctx.createLinearGradient(0, -34, 0, -6);
        sGrad.addColorStop(0, '#00b4d8');
        sGrad.addColorStop(0.6, '#023e8a');
        sGrad.addColorStop(1, '#03045e');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.moveTo(16, -7);
        ctx.bezierCurveTo(10, -32 + sailWave, -12, -38 - sailWave, -22, -14);
        ctx.lineTo(-22, -5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#90e0ef';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // Sail spots
        ctx.fillStyle = 'rgba(144, 224, 239, 0.55)';
        [[-10, -18], [-2, -22], [6, -16], [-14, -12], [2, -14]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        drawDorsalFin(ctx, 16, -8, -16, -5, 6, -24, fin, '#03045e');
      }
      drawDorsalFin(ctx, -6, 8, -18, 5, -13, 15, fin);

      // Sleek muscular billfish body
      traceFishBody(ctx, 32, 10.5, 0.35);
      fillShadedBody(ctx, '#03045e', body, belly, 10.5, '#001233', 1.4);

      // Subtle vertical electric-blue stripes
      ctx.save();
      traceFishBody(ctx, 32, 10.5, 0.35);
      ctx.clip();
      ctx.strokeStyle = 'rgba(144, 224, 239, 0.45)';
      ctx.lineWidth = 1.8;
      for (let x = -14; x <= 14; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, -9);
        ctx.lineTo(x - 2, 4);
        ctx.stroke();
      }
      ctx.restore();

      // Tapered razor sword bill!
      ctx.fillStyle = '#023e8a';
      ctx.beginPath();
      ctx.moveTo(28, -3.2);
      ctx.lineTo(58, -1);
      ctx.lineTo(28, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#90e0ef';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      drawGill(ctx, 17, 0.5, 6);
      drawPectoralFin(ctx, 13, 4, 15, 5, 0.35, fin, finFlutter);
      drawEye(ctx, 22, -2.5, 2.8, '#e0f2fe', '#000814');
      break;
    }

    case 'tuna': {
      const body = c.body || '#00296b';
      const belly = c.belly || '#dbeafe';
      const fin = c.fin || '#ffd166';

      drawTailFin(ctx, -26, tailWag, 15, 18, '#001d3d', 0.6);
      // Sickle dorsal & anal fins + iconic yellow tuna finlets!
      drawDorsalFin(ctx, 4, -12, -10, -10, -6, -24, '#003566');
      drawDorsalFin(ctx, -2, 12, -12, 9, -9, 21, fin);
      ctx.fillStyle = fin;
      [-13, -17, -21].forEach(fx => {
        ctx.beginPath();
        ctx.moveTo(fx, -7.5); ctx.lineTo(fx - 2.5, -11); ctx.lineTo(fx - 3.5, -7); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(fx, 7.5); ctx.lineTo(fx - 2.5, 11); ctx.lineTo(fx - 3.5, 7); ctx.fill();
      });

      traceFishBody(ctx, 29, 13.5, 0.28);
      fillShadedBody(ctx, '#001d3d', body, belly, 13.5, '#000814', 1.5);
      drawBackSheen(ctx, 4, -7.5, 15, 2.8, 0.25);
      drawGill(ctx, 14, 1, 7.5);
      drawPectoralFin(ctx, 11, 3.5, 14, 5, 0.28, '#003566', finFlutter);
      drawEye(ctx, 19.5, -2.5, 3.2, '#e0f2fe', '#000814');
      break;
    }

    case 'nautilus': {
      const shell = c.body || '#fff8f0';
      const stripe = c.stripe || '#d9480f';
      const tent = c.tentacle || '#ffd8a8';

      // Waving cluster of delicate cirri tentacles
      ctx.strokeStyle = tent;
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        const tw = Math.sin(t * 5.2 + i * 0.9) * 4.5;
        ctx.beginPath();
        ctx.moveTo(13, i * 2.1);
        ctx.quadraticCurveTo(21, i * 2.4 + tw, 28, i * 2.8 - tw * 0.6);
        ctx.stroke();
      }

      // Hood & fleshy head
      ctx.fillStyle = '#e85d04';
      ctx.beginPath();
      ctx.ellipse(10, -6, 9, 4.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tent;
      ctx.beginPath();
      ctx.ellipse(11, 1, 7, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spiral chambered nautilus shell
      ctx.beginPath();
      ctx.ellipse(-4, 0, 18.5, 16.5, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#ffffff', shell, '#e9ecef', 16.5, '#6c757d', 1.4);

      // Flame-like tiger stripes radiating from spiral center (clipped)
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 2.6;
      for (let a = -2.6; a <= 0.8; a += 0.42) {
        ctx.beginPath();
        ctx.moveTo(-2, 1);
        ctx.quadraticCurveTo(-2 + Math.cos(a) * 10, 1 + Math.sin(a) * 10 - 2, -2 + Math.cos(a) * 20, 1 + Math.sin(a) * 19);
        ctx.stroke();
      }
      // Inner spiral swirl
      ctx.strokeStyle = '#7f2b0a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.25) {
        const r = 1.2 + a * 1.1;
        const px = -2 + Math.cos(a) * r;
        const py = 1 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      drawEye(ctx, 11.5, -0.5, 3.0, '#fff3b0', '#0f172a');
      break;
    }

    // =========================================================
    // 🌌 DEEP / ABYSS / HADAL SPECIES
    // =========================================================
    case 'angler':
    case 'supernova_angler': {
      const isSuper = resolvedType === 'supernova_angler';
      const body = c.body || (isSuper ? '#1a0536' : '#3a0ca3');
      const glowCol = c.glow || (isSuper ? '#ffd166' : '#4cc9f0');
      const lureBob = Math.sin(t * 4.5) * 3;

      drawTailFin(ctx, -23, tailWag, 12, 12, adjustColor(body, 20), 0.35);
      drawDorsalFin(ctx, 2, -16, -18, -9, -10, -24, adjustColor(body, 15));
      drawDorsalFin(ctx, -2, 15, -16, 9, -10, 22, adjustColor(body, 15));

      // Bulbous menacing anglerfish body with big underbite jaw
      ctx.beginPath();
      ctx.moveTo(24, 4);
      ctx.quadraticCurveTo(22, -14, 4, -18);
      ctx.bezierCurveTo(-12, -19, -22, -10, -25, -3);
      ctx.lineTo(-25, 3);
      ctx.bezierCurveTo(-18, 16, 4, 21, 20, 15);
      ctx.quadraticCurveTo(27, 11, 24, 4);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(body, 22), body, adjustColor(body, -22), 18, '#0b090a', 1.5);

      // Gaping dark mouth + translucent needle fangs!
      ctx.fillStyle = '#0b090a';
      ctx.beginPath();
      ctx.moveTo(24, 4);
      ctx.quadraticCurveTo(14, 6, 10, 11);
      ctx.quadraticCurveTo(18, 15, 24, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      [[13, 11, 14.5, 6], [17, 12.5, 18.5, 6.5], [21, 11.5, 22, 6], [15, 6.5, 16, 10]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1 - 1.2, y1); ctx.lineTo(x2, y2); ctx.lineTo(x1 + 1.2, y1);
        ctx.fill();
      });

      // Curved fishing rod (illicium) + radiant glowing esca lantern!
      const lx = 33;
      const ly = -16 + lureBob;
      ctx.strokeStyle = adjustColor(body, 45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(12, -15);
      ctx.bezierCurveTo(22, -32, 33, -28, lx, ly);
      ctx.stroke();

      const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, isSuper ? 22 : 16);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.35, hexToRgba(glowCol, 0.85));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, isSuper ? 22 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.8, 0, Math.PI * 2);
      ctx.fill();

      if (isSuper) {
        ctx.fillStyle = '#ffd166';
        [[-8, -4], [0, 5], [-14, 2], [4, -8]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      drawPectoralFin(ctx, 2, 4, 10, 5.5, 0.25, adjustColor(body, 25), finFlutter);
      drawEye(ctx, 13, -5, 3.2, isSuper ? '#ff007f' : '#ffd166', '#0f172a', true);
      break;
    }

    case 'blobfish': {
      const body = c.body || '#ffb3c6';
      const nose = '#ff8fab';
      drawTailFin(ctx, -18, tailWag * 0.7, 9, 7, adjustColor(body, -15), 0.15);
      // Soft gelatinous droopy teardrop body
      ctx.beginPath();
      ctx.moveTo(20, 3);
      ctx.bezierCurveTo(20, -14, 0, -17, -14, -10);
      ctx.quadraticCurveTo(-21, -4, -19, 3);
      ctx.bezierCurveTo(-16, 15, 8, 18, 19, 11);
      ctx.quadraticCurveTo(22, 8, 20, 3);
      ctx.closePath();
      fillShadedBody(ctx, '#ffe5ec', body, '#ffccd5', 16, '#c97b84', 1.4);

      drawBackSheen(ctx, 0, -9, 9, 2.8, 0.35);
      drawPectoralFin(ctx, -1, 5, 8, 4.5, 0.3, nose, finFlutter * 0.7);

      // Iconic big bulbous droopy blobfish nose!
      ctx.fillStyle = nose;
      ctx.strokeStyle = '#c97b84';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(15.5, 1.5, 5.5, 6.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Melancholic downturned frown
      ctx.strokeStyle = '#8a3b48';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(13, 12, 5.5, Math.PI * 1.15, Math.PI * 1.82);
      ctx.stroke();

      // Glossy watery sad eye
      drawEye(ctx, 9.5, -4.5, 2.7, '#ffffff', '#1e293b');
      break;
    }

    case 'barreleye': {
      const body = c.body || '#1b263b';
      drawTailFin(ctx, -20, tailWag, 11, 10, '#415a77', 0.35);
      drawDorsalFin(ctx, -2, -11, -15, -7, -10, -16, '#415a77');
      drawDorsalFin(ctx, -2, 11, -15, 7, -10, 16, '#415a77');

      // Dark opaque lower/rear body
      traceFishBody(ctx, 22, 12, 0.12);
      fillShadedBody(ctx, '#334155', body, '#0f172a', 12, '#020617', 1.4);

      // Iconic CRYSTAL-TRANSPARENT domed forehead!
      const domeGrad = ctx.createRadialGradient(11, -6, 2, 11, -3, 12);
      domeGrad.addColorStop(0, 'rgba(200, 255, 240, 0.55)');
      domeGrad.addColorStop(0.7, 'rgba(72, 202, 228, 0.32)');
      domeGrad.addColorStop(1, 'rgba(255, 255, 255, 0.65)');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.ellipse(11, -3, 11, 9, 0, Math.PI, Math.PI * 2.15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(202, 240, 248, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing emerald-green upward-pointing tubular eyes inside the dome!
      [8, 14].forEach(ex => {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.ellipse(ex, -4, 2.6, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.ellipse(ex, -6.5, 2.2, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      drawPectoralFin(ctx, 4, 4.5, 11, 5.5, 0.25, '#64748b', finFlutter);
      break;
    }

    case 'gulper_eel': {
      const body = c.body || '#1b1b2f';
      // Long whip-like undulating serpentine tail ending in a glowing lure
      ctx.strokeStyle = body;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const tailPts = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        tailPts.push([4 - u * 54, Math.sin(t * 4.5 + u * 5) * (3 + u * 10)]);
      }
      for (let i = 0; i < tailPts.length - 1; i++) {
        ctx.strokeStyle = body;
        ctx.lineWidth = Math.max(1.8, 7 * (1 - i / 10));
        ctx.beginPath();
        ctx.moveTo(tailPts[i][0], tailPts[i][1]);
        ctx.lineTo(tailPts[i + 1][0], tailPts[i + 1][1]);
        ctx.stroke();
      }
      // Glowing pink tip at tail end
      const last = tailPts[tailPts.length - 1];
      ctx.fillStyle = '#ff007f';
      ctx.beginPath();
      ctx.arc(last[0], last[1], 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Enormous pelican pouch jaw!
      ctx.fillStyle = '#3c1642';
      ctx.beginPath();
      ctx.moveTo(28, -2);
      ctx.bezierCurveTo(22, 16, 4, 18, -4, 4);
      ctx.lineTo(28, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f0e17';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Upper cranium
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(29, -3);
      ctx.quadraticCurveTo(16, -12, -2, -5);
      ctx.lineTo(-2, 2);
      ctx.lineTo(29, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEye(ctx, 21, -5.5, 2.3, '#ffd166', '#0f172a', true);
      break;
    }

    case 'shark':
    case 'megamouth':
    case 'ghost_shark': {
      const isGhost = resolvedType === 'ghost_shark';
      const isMega = resolvedType === 'megamouth';
      const body = c.body || (isGhost ? '#48cae4' : isMega ? '#334155' : '#3d5a80');
      const belly = c.belly || (isGhost ? '#caf0f8' : '#e2e8f0');

      if (isGhost) ctx.globalAlpha = 0.78;

      // Asymmetric heterocercal shark tail (longer upper lobe)
      ctx.save();
      ctx.translate(-35, 0);
      ctx.rotate(tailWag);
      ctx.fillStyle = adjustColor(body, -15);
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(-14, -22, -24, -25);
      ctx.quadraticCurveTo(-14, -6, -11, 0);
      ctx.quadraticCurveTo(-14, 8, -16, 15);
      ctx.quadraticCurveTo(-6, 8, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = adjustColor(body, -50);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Iconic sweeping dorsal fin
      drawDorsalFin(ctx, 8, -13, -12, -11, -7, -32, adjustColor(body, -10), adjustColor(body, -50));

      // Torpedo shark body (bulbous snout for megamouth)
      if (isMega) {
        ctx.beginPath();
        ctx.moveTo(42, 0);
        ctx.bezierCurveTo(40, -17, 10, -18, -36, -5);
        ctx.lineTo(-36, 5);
        ctx.bezierCurveTo(10, 19, 38, 16, 42, 0);
        ctx.closePath();
      } else {
        traceFishBody(ctx, 41, 14.5, 0.35);
      }
      fillShadedBody(ctx, adjustColor(body, -15), body, belly, 15, adjustColor(body, -55), 1.5);

      // Counter-shaded pale belly (clipped)
      ctx.save();
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(4, 11, 36, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bioluminescent belly dots for lantern shark
      if (id === 'lantern_shark') {
        ctx.fillStyle = '#4cc9f0';
        for (let lx = -20; lx <= 20; lx += 7) {
          ctx.beginPath();
          ctx.arc(lx, 7, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 5 Shark gill slits
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 5; g++) {
        const gx = 16 - g * 2.8;
        ctx.beginPath();
        ctx.moveTo(gx, -4);
        ctx.lineTo(gx - 1, 5);
        ctx.stroke();
      }

      // Sweeping pectoral fin
      drawPectoralFin(ctx, 10, 8, 22, 8.5, 0.4, adjustColor(body, -12), finFlutter * 0.6);

      // Mouth & sharp teeth (or huge luminous mouth for megamouth)
      ctx.fillStyle = isMega ? '#90e0ef' : '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(35, 5);
      ctx.quadraticCurveTo(26, isMega ? 13 : 9, 19, 6);
      ctx.closePath();
      ctx.fill();
      if (!isMega) {
        ctx.fillStyle = '#ffffff';
        for (let tx = 21; tx <= 33; tx += 3.2) {
          ctx.beginPath();
          ctx.moveTo(tx, 5.5); ctx.lineTo(tx + 1.4, 8.5); ctx.lineTo(tx + 2.8, 5.5);
          ctx.fill();
        }
      }

      drawEye(ctx, 28, -3.5, 3.0, isGhost ? '#ffffff' : '#ffd166', '#0f172a', isGhost);
      break;
    }

    case 'octopus':
    case 'glass_octo':
    case 'kraken': {
      const isGlass = resolvedType === 'glass_octo';
      const isKraken = resolvedType === 'kraken';
      const body = c.body || (isGlass ? '#a8dadc' : isKraken ? '#590d22' : '#c1121f');
      const tent = c.tentacle || (isGlass ? '#e0fbfc' : isKraken ? '#a4133c' : '#9d0208');
      const r = isKraken ? 27 : 18;

      if (isGlass) ctx.globalAlpha = 0.72;

      // 6 writhing tapering tentacles with suction cups!
      for (let i = -2.5; i <= 2.5; i += 1) {
        const sway = Math.sin(t * 3.5 + i * 1.1) * (isKraken ? 16 : 11);
        const len = isKraken ? 58 : 38;
        ctx.strokeStyle = tent;
        ctx.lineWidth = isKraken ? 6.5 : 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, i * 4.2);
        ctx.bezierCurveTo(-len * 0.4, i * 5 + sway, -len * 0.75, i * 6 - sway, -len, i * 4.5 + sway * 0.6);
        ctx.stroke();

        // Subtle pale suction cups along underside
        ctx.fillStyle = isGlass ? 'rgba(255,255,255,0.65)' : 'rgba(255, 200, 200, 0.55)';
        for (let k = 1; k <= 3; k++) {
          const u = k * 0.25;
          ctx.beginPath();
          ctx.arc(-len * u, i * 4.8 + Math.sin(u * 4 + i) * 3, isKraken ? 2 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bulbous mantle dome
      ctx.beginPath();
      ctx.ellipse(r * 0.65, -2, r * 1.15, r * 0.92, -0.1, 0, Math.PI * 2);
      fillShadedBody(ctx, adjustColor(body, 22), body, adjustColor(body, -25), r, adjustColor(body, -55), 1.5);

      drawBackSheen(ctx, r * 0.55, -r * 0.48, r * 0.55, r * 0.22, isGlass ? 0.55 : 0.25);

      if (isKraken) {
        // Arcane glowing runes on mantle
        ctx.fillStyle = c.rune || '#ff4d6d';
        [[18, -10], [26, -4], [14, -2]].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      drawEye(ctx, r * 0.22, -r * 0.15, isKraken ? 5 : 3.6, isKraken ? '#ffb703' : '#ffd166', '#0f172a', isKraken);
      break;
    }

    case 'crab': {
      // Sculpted Ancient Horseshoe Crab
      const shell = c.shell || '#7f5539';
      const tail = c.tail || '#4a3b32';

      // Moving legs underneath
      ctx.strokeStyle = c.belly || '#b08968';
      ctx.lineWidth = 2;
      [-6, 0, 6, 11].forEach((lx, i) => {
        const w = Math.sin(t * 6 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(lx, 6); ctx.lineTo(lx - 4, 14 + w);
        ctx.moveTo(lx, -6); ctx.lineTo(lx - 4, -14 - w);
        ctx.stroke();
      });

      // Hinged telson spike tail
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(-12, -2.2);
      ctx.lineTo(-36, Math.sin(t * 3.5) * 3.5);
      ctx.lineTo(-12, 2.2);
      ctx.closePath();
      ctx.fill();

      // Domed horseshoe carapace
      ctx.beginPath();
      ctx.arc(4, 0, 17, -Math.PI * 0.52, Math.PI * 0.52, false);
      ctx.lineTo(-13, 13);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-13, -13);
      ctx.closePath();
      fillShadedBody(ctx, adjustColor(shell, 25), shell, adjustColor(shell, -25), 16, '#3d2817', 1.5);

      // Central armor ridge & glowing blue-blood eyes
      ctx.strokeStyle = '#3d2817';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(14, 0);
      ctx.stroke();
      drawEye(ctx, 9, -6.5, 2.1, '#38bdf8', '#0f172a', true);
      drawEye(ctx, 9, 6.5, 2.1, '#38bdf8', '#0f172a', true);
      break;
    }

    case 'coelacanth': {
      const body = c.body || '#1d3557';
      const fin = c.fin || '#14213d';
      // Iconic 3-lobed ancient diphycercal tail!
      ctx.save();
      ctx.translate(-30, 0);
      ctx.rotate(tailWag);
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(-12, -16, -18, -11);
      ctx.lineTo(-14, -3);
      ctx.lineTo(-22, 0);
      ctx.lineTo(-14, 3);
      ctx.lineTo(-18, 11);
      ctx.quadraticCurveTo(-12, 16, 0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#90e0ef';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Lobed prehistoric dorsal & pelvic fins
      drawDorsalFin(ctx, 10, -13, -4, -12, 1, -24, fin, '#90e0ef');
      drawDorsalFin(ctx, -10, -11, -22, -7, -17, -20, fin, '#90e0ef');
      drawDorsalFin(ctx, -10, 11, -22, 7, -17, 19, fin, '#90e0ef');

      traceFishBody(ctx, 35, 14.5, 0.18);
      fillShadedBody(ctx, '#14213d', body, '#457b9d', 14.5, '#0b132b', 1.5);

      // Armored dappled pearl scales (clipped)
      ctx.save();
      traceFishBody(ctx, 35, 14.5, 0.18);
      ctx.clip();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      [[-18, -4], [-10, 3], [-2, -6], [6, 2], [14, -4], [-14, 6], [2, 6], [18, 4], [-6, -1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.6, 1.8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      drawGill(ctx, 19, 1, 8);
      drawPectoralFin(ctx, 12, 7, 14, 6.5, 0.35, fin, finFlutter);
      drawEye(ctx, 25, -3.5, 3.2, '#fca311', '#0f172a', true);
      break;
    }

    case 'ray': {
      const body = c.body || '#03045e';
      const glow = '#48cae4';
      const wingWave = Math.sin(t * 3.5) * 6;

      // Whip tail
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-36, Math.sin(t * 4) * 5, -56, -Math.sin(t * 4) * 7);
      ctx.stroke();

      // Sweeping graceful manta wings
      ctx.beginPath();
      ctx.moveTo(28, -5);
      ctx.lineTo(35, -9); // Cephalic horn top
      ctx.lineTo(24, -10);
      ctx.bezierCurveTo(10, -24, -4, -36 + wingWave, -14, -34 + wingWave);
      ctx.quadraticCurveTo(-18, -14, -22, 0);
      ctx.quadraticCurveTo(-18, 14, -14, 34 - wingWave);
      ctx.bezierCurveTo(-4, 36 - wingWave, 10, 24, 24, 10);
      ctx.lineTo(35, 9); // Cephalic horn bottom
      ctx.lineTo(28, 5);
      ctx.closePath();
      fillShadedBody(ctx, '#023e8a', body, '#10002b', 34, glow, 1.6);

      // Luminous wing markings
      ctx.fillStyle = 'rgba(72, 202, 228, 0.45)';
      [[-2, -14], [-8, -20], [-2, 14], [-8, 20]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });

      drawEye(ctx, 21, -8, 2.4, '#ffd166', '#0f172a', true);
      drawEye(ctx, 21, 8, 2.4, '#ffd166', '#0f172a', true);
      break;
    }

    case 'dragonfish': {
      const body = c.body || '#0f172a';
      const glow = c.glow || '#ff007f';
      drawTailFin(ctx, -32, tailWag, 13, 10, '#1e293b', 0.45);
      drawDorsalFin(ctx, -12, -7, -28, -5, -22, -15, '#334155');
      drawDorsalFin(ctx, -12, 7, -28, 5, -22, 15, '#334155');

      traceFishBody(ctx, 35, 8.5, 0.25);
      fillShadedBody(ctx, '#334155', body, '#020617', 8.5, '#000000', 1.4);

      // Glowing bioluminescent photophore row along flank
      ctx.fillStyle = glow;
      for (let x = -22; x <= 14; x += 6) {
        ctx.beginPath();
        ctx.arc(x, 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fierce fang jaw + dangling glowing chin barbel!
      ctx.fillStyle = '#ffffff';
      for (let tx = 22; tx <= 32; tx += 3) {
        ctx.beginPath();
        ctx.moveTo(tx, 3); ctx.lineTo(tx + 1.2, 8); ctx.lineTo(tx + 2.4, 3);
        ctx.fill();
      }
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(26, 6);
      ctx.quadraticCurveTo(32, 18, 24 + Math.sin(t * 4) * 3, 22);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(24 + Math.sin(t * 4) * 3, 22, 3, 0, Math.PI * 2);
      ctx.fill();

      drawEye(ctx, 25, -2.5, 2.8, glow, '#000000', true);
      break;
    }

    case 'hadal_snailfish': {
      // Cute translucent milky-pearl Mariana snailfish
      ctx.globalAlpha = 0.82;
      const body = c.body || '#e0e1dd';
      // Continuous translucent ribbon fin
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.quadraticCurveTo(-14, -12, -24, tailWag * 8);
      ctx.quadraticCurveTo(-14, 12, 10, 8);
      ctx.closePath();
      ctx.fill();

      // Tadpole-shaped soft translucent body
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.bezierCurveTo(16, -10, 2, -10, -22, tailWag * 8);
      ctx.bezierCurveTo(2, 10, 16, 10, 18, 0);
      ctx.closePath();
      fillShadedBody(ctx, '#ffffff', body, '#cbd5e1', 9, 'rgba(148, 163, 184, 0.7)', 1.1);

      drawPectoralFin(ctx, 6, 3, 7, 4, 0.3, '#f8fafc', finFlutter);
      drawEye(ctx, 11.5, -2.2, 2.0, '#ffffff', '#1e293b');
      break;
    }

    case 'frilled_shark': {
      const body = c.body || '#2b2d42';
      // Eel-like sinuous body
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.quadraticCurveTo(15, -9, -6, -7 + tailWag * 5);
      ctx.quadraticCurveTo(-26, -5 + tailWag * 10, -46, tailWag * 16);
      ctx.quadraticCurveTo(-26, 5 + tailWag * 10, -6, 7 + tailWag * 5);
      ctx.quadraticCurveTo(15, 9, 32, 0);
      ctx.closePath();
      fillShadedBody(ctx, '#4a4e69', body, '#1b1b2f', 9, '#0f0e17', 1.4);

      // 6 iconic crimson ruffled gill collars!
      ctx.strokeStyle = '#e63946';
      ctx.lineWidth = 1.8;
      for (let g = 8; g <= 23; g += 3) {
        ctx.beginPath();
        ctx.moveTo(g, -6);
        ctx.quadraticCurveTo(g - 3, 0, g - 1, 6);
        ctx.stroke();
      }
      // Subtle trident teeth
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(26, 1, 4, 2);
      drawEye(ctx, 23, -3.5, 2.4, '#38bdf8', '#0f172a', true);
      break;
    }

    case 'chimaera': {
      const body = c.body || '#e0e1dd';
      const fin = c.fin || '#778da9';
      // Long whip-like rat tail + tapered silver body
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.bezierCurveTo(14, -12, -2, -10, -14, -4);
      ctx.lineTo(-44, tailWag * 12);
      ctx.lineTo(-14, 4);
      ctx.bezierCurveTo(-2, 10, 14, 12, 24, 0);
      ctx.closePath();
      fillShadedBody(ctx, '#ffffff', body, '#94a3b8', 11, '#415a77', 1.3);

      // Dorsal spine & sail
      drawDorsalFin(ctx, 8, -9, -4, -7, 1, -22, fin, '#1b263b');
      // Huge wing-like translucent pectoral fins
      drawPectoralFin(ctx, 5, 3, 18, 10, 0.35, fin, finFlutter);
      drawEye(ctx, 15, -3, 3.6, c.eye || '#38bdf8', '#0d1b2a', true);
      break;
    }

    case 'tripod_fish': {
      const body = c.body || '#b8c0ff';
      const stilt = c.stilt || '#ffd6ff';
      // Three ultra-long stilted abyssal tripod rays!
      ctx.strokeStyle = stilt;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7, -1); ctx.lineTo(4, 34);
      ctx.moveTo(-1, -1); ctx.lineTo(-7, 34);
      ctx.moveTo(-21, -6); ctx.lineTo(-32, 34);
      ctx.stroke();

      // Delicate upward sensory pectoral antennae
      ctx.strokeStyle = c.fin || '#c8b6ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, -10); ctx.quadraticCurveTo(10, -24, 14, -29);
      ctx.moveTo(1, -10); ctx.quadraticCurveTo(3, -22, 6, -26);
      ctx.stroke();

      ctx.save();
      ctx.translate(0, -6);
      drawTailFin(ctx, -21, tailWag, 9, 8, c.fin || '#c8b6ff', 0.4);
      traceFishBody(ctx, 23, 7.5, 0.25);
      fillShadedBody(ctx, '#e0e7ff', body, '#9381ff', 7.5, '#4c1d95', 1.25);
      drawEye(ctx, 15.5, -1.5, 2.0, '#ffffff', '#1e1b4b');
      ctx.restore();
      break;
    }

    case 'moray': {
      const body = c.body || '#03045e';
      const glow = c.glow || '#90e0ef';
      // Rippling translucent glowing dorsal crest
      ctx.fillStyle = hexToRgba(glow, 0.65);
      ctx.beginPath();
      ctx.moveTo(22, -7);
      ctx.quadraticCurveTo(0, -14 + tailWag * 6, -42, tailWag * 18 - 4);
      ctx.lineTo(-42, tailWag * 18 + 2);
      ctx.closePath();
      ctx.fill();

      // Sinuous eel body
      ctx.beginPath();
      ctx.moveTo(33, 0);
      ctx.quadraticCurveTo(16, -10, -2, -6 + tailWag * 6);
      ctx.quadraticCurveTo(-20, -4 + tailWag * 12, -42, tailWag * 18);
      ctx.quadraticCurveTo(-20, 4 + tailWag * 12, -2, 6 + tailWag * 6);
      ctx.quadraticCurveTo(16, 10, 33, 0);
      ctx.closePath();
      fillShadedBody(ctx, '#0077b6', body, '#020617', 10, glow, 1.4);

      // Sharp glowing fangs
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(26, 2); ctx.lineTo(27.5, 6); ctx.lineTo(29, 2);
      ctx.moveTo(29, 1.5); ctx.lineTo(30.5, 5); ctx.lineTo(32, 1.5);
      ctx.fill();
      drawEye(ctx, 24, -3, 2.8, '#00f5d4', '#0f172a', true);
      break;
    }

    case 'starwhale': {
      const body = c.body || '#0d1b2a';
      const star = c.star || '#ffd166';
      drawTailFin(ctx, -60, tailWag * 0.85, 24, 22, '#1b263b', 0.48, '#415a77');
      // Majestic whale body
      ctx.beginPath();
      ctx.moveTo(64, 2);
      ctx.bezierCurveTo(60, -24, 15, -28, -28, -18);
      ctx.quadraticCurveTo(-48, -12, -62, -4);
      ctx.lineTo(-62, 4);
      ctx.quadraticCurveTo(-45, 16, -15, 22);
      ctx.bezierCurveTo(25, 27, 62, 18, 64, 2);
      ctx.closePath();
      fillShadedBody(ctx, '#1b263b', body, '#415a77', 26, '#778da9', 1.6);

      // Pleated whale throat grooves
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
      ctx.lineWidth = 1.2;
      for (let gy = 10; gy <= 18; gy += 3.5) {
        ctx.beginPath();
        ctx.moveTo(52, gy - 2);
        ctx.quadraticCurveTo(25, gy + 3, 2, gy);
        ctx.stroke();
      }

      // Golden constellation lines & stars!
      const pts = [[-36, -4], [-18, -12], [2, -6], [22, -13], [40, -6], [10, 4], [-12, 3]];
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke();
      ctx.fillStyle = star;
      pts.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });

      drawPectoralFin(ctx, 16, 12, 28, 10, 0.55, '#1b263b', finFlutter * 0.5);
      drawEye(ctx, 48, 2, 3.4, star, '#0f172a', true);
      break;
    }

    case 'leviathan': {
      const body = c.body || '#0b090a';
      const scale = c.scale || '#00f5d4';
      drawTailFin(ctx, -70, tailWag, 30, 28, scale, 0.5, '#0b090a');
      // Bioluminescent dorsal dragon spines
      ctx.fillStyle = scale;
      [-46, -28, -10, 8, 26, 44].forEach((hx, idx) => {
        const h = 16 + (idx % 3) * 6;
        ctx.beginPath();
        ctx.moveTo(hx - 6, -17);
        ctx.quadraticCurveTo(hx - 2, -17 - h, hx - 10, -17 - h);
        ctx.lineTo(hx + 6, -17);
        ctx.closePath();
        ctx.fill();
      });

      traceFishBody(ctx, 76, 22, 0.25);
      fillShadedBody(ctx, '#161a1d', body, '#2b2d42', 22, scale, 2);

      // Dragon horns & glowing eye
      ctx.fillStyle = scale;
      ctx.beginPath();
      ctx.moveTo(54, -14); ctx.lineTo(74, -32); ctx.lineTo(65, -10);
      ctx.closePath();
      ctx.fill();
      drawPectoralFin(ctx, 24, 12, 28, 11, 0.4, scale, finFlutter * 0.5);
      drawEye(ctx, 56, -4, 4.6, '#ff0054', '#ffd166', true);
      break;
    }

    // =========================================================
    // 🎁 NON-LIVING TREASURES & RELICS
    // =========================================================
    case 'chest': {
      // Authentic Sunken Pirate Treasure Chest overflowing with gold & gems!
      const wood = c.wood || '#6f3e1b';
      const gold = c.gold || '#ffd166';
      // Shadow base
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Open/ajar curved lid
      ctx.fillStyle = adjustColor(wood, -15);
      ctx.strokeStyle = '#3b1f0b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-22, -18, 44, 15, [10, 10, 2, 2]);
      ctx.fill();
      ctx.stroke();

      // Overflowing glowing gold coins & ruby/emerald gems!
      ctx.fillStyle = gold;
      [[-12, -5], [-5, -7], [3, -6], [11, -5], [0, -9], [-8, -3], [7, -3]].forEach(([gx, gy]) => {
        ctx.beginPath();
        ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#ff0054';
      ctx.beginPath(); ctx.arc(-2, -6, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#06d6a0';
      ctx.beginPath(); ctx.arc(6, -7, 2.6, 0, Math.PI * 2); ctx.fill();

      // Chest wooden box body
      ctx.beginPath();
      ctx.roundRect(-21, -4, 42, 18, [2, 2, 5, 5]);
      fillShadedBody(ctx, adjustColor(wood, 15), wood, adjustColor(wood, -25), 14, '#3b1f0b', 1.6);

      // Golden iron straps & ornate lock plate
      ctx.fillStyle = gold;
      ctx.fillRect(-15, -18, 4.5, 32);
      ctx.fillRect(10.5, -18, 4.5, 32);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-4.5, -6, 9, 10, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b1f0b';
      ctx.beginPath();
      ctx.arc(0, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'relic': {
      // Atlantis Ancient Golden Pedestal & Floating Glowing Crystal
      const gold = c.gold || '#ffd166';
      const crystal = c.crystal || '#06d6a0';
      const floatY = Math.sin(t * 3) * 3;

      ctx.fillStyle = gold;
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-22, 6, 44, 10, 3);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-15, 6); ctx.lineTo(-11, -12); ctx.lineTo(11, -12); ctx.lineTo(15, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Radiant crystal halo
      const cHalo = ctx.createRadialGradient(0, -18 + floatY, 2, 0, -18 + floatY, 22);
      cHalo.addColorStop(0, hexToRgba(crystal, 0.7));
      cHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cHalo;
      ctx.beginPath();
      ctx.arc(0, -18 + floatY, 22, 0, Math.PI * 2);
      ctx.fill();

      // Faceted floating crystal
      ctx.fillStyle = crystal;
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -32 + floatY);
      ctx.lineTo(10, -18 + floatY);
      ctx.lineTo(0, -4 + floatY);
      ctx.lineTo(-10, -18 + floatY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bottle': {
      const floatTilt = Math.sin(t * 2.5) * 0.12;
      ctx.rotate(floatTilt);

      // Sea-glass bottle body with rounded shoulders
      ctx.fillStyle = 'rgba(144, 224, 239, 0.55)';
      ctx.strokeStyle = '#0077b6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-22, -12, 32, 24, 7);
      ctx.fill();
      ctx.stroke();

      // Rolled parchment scroll with red wax/ribbon
      ctx.fillStyle = '#fefae0';
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-16, -6, 20, 12, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-8, -6, 4, 12);

      // Neck, rim & cork
      ctx.fillStyle = 'rgba(144, 224, 239, 0.65)';
      ctx.strokeStyle = '#0077b6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(10, -6, 11, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(19, -8, 4, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bc6c25';
      ctx.strokeStyle = '#7f4f24';
      ctx.beginPath();
      ctx.roundRect(22, -5, 8, 10, 2);
      ctx.fill();
      ctx.stroke();

      // Glass specular shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.roundRect(-18, -9, 23, 3, 1.5);
      ctx.fill();
      break;
    }

    // =========================================================
    // 👑 10 GIANT MYTHIC BOSS FISHES (Grand Spectacular Edition)
    // =========================================================
    case 'boss_megalodon': {
      const body = c.body || '#1e293b';
      const belly = c.belly || '#e2e8f0';
      const fin = c.fin || '#0f172a';
      const eyeCol = c.eye || '#ff0054';

      // Massive heterocercal ancient tail with crimson energy rim
      drawTailFin(ctx, -76, tailWag, 52, 48, fin, 0.56, '#ff0054');
      // Towering scarred dorsal fin + secondary dorsal + pelvic fins
      drawDorsalFin(ctx, 22, -28, -22, -24, -18, -78, fin, '#ff0054');
      drawDorsalFin(ctx, -38, -18, -56, -12, -50, -34, fin, '#334155');
      drawDorsalFin(ctx, -28, 22, -48, 14, -40, 34, fin, '#334155');

      // Colossal muscular torpedo body
      traceFishBody(ctx, 92, 34, 0.32);
      fillShadedBody(ctx, '#0f172a', body, belly, 34, '#020617', 2.4);

      // Clipped armored counter-shading & glowing magma battle scars!
      ctx.save();
      traceFishBody(ctx, 92, 34, 0.32);
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(8, 24, 78, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing ancient battle scars across flank
      ctx.strokeStyle = '#ff0054';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(28, -18); ctx.lineTo(14, -2);
      ctx.moveTo(36, -15); ctx.lineTo(22, 1);
      ctx.moveTo(-12, -16); ctx.lineTo(-24, -3);
      ctx.stroke();
      ctx.restore();

      // 5 deep armored gill slits
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.4;
      for (let g = 0; g < 5; g++) {
        ctx.beginPath();
        ctx.moveTo(30 - g * 5.5, -10); ctx.lineTo(27 - g * 5.5, 11);
        ctx.stroke();
      }

      drawPectoralFin(ctx, 24, 15, 50, 19, 0.44, fin, finFlutter * 0.45);

      // Enormous gaping crimson jaws & double rows of razor teeth
      ctx.fillStyle = '#590d22';
      ctx.beginPath();
      ctx.moveTo(82, 10);
      ctx.quadraticCurveTo(56, 29, 34, 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let tx = 38; tx <= 74; tx += 6) {
        ctx.beginPath();
        ctx.moveTo(tx, 12); ctx.lineTo(tx + 3, 22); ctx.lineTo(tx + 6, 12);
        ctx.fill();
      }
      for (let tx = 41; tx <= 71; tx += 6) {
        ctx.beginPath();
        ctx.moveTo(tx, 23); ctx.lineTo(tx + 2.5, 16); ctx.lineTo(tx + 5, 23);
        ctx.fill();
      }

      // Burning predator eye + fierce lens flare streak
      drawEye(ctx, 60, -8, 6.2, eyeCol, '#000000', true);
      ctx.strokeStyle = 'rgba(255, 0, 84, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(46, -8); ctx.lineTo(74, -8);
      ctx.stroke();
      break;
    }

    case 'boss_cosmic_whale': {
      const body = c.body || '#240046';
      const belly = c.belly || '#5a189a';
      const star = c.star || '#ffd166';

      // Trailing aurora light ribbon behind tail!
      ctx.save();
      const ribbonGrad = ctx.createLinearGradient(-80, 0, -150, 0);
      ribbonGrad.addColorStop(0, 'rgba(72, 202, 228, 0.45)');
      ribbonGrad.addColorStop(0.5, 'rgba(247, 37, 133, 0.32)');
      ribbonGrad.addColorStop(1, 'rgba(247, 37, 133, 0)');
      ctx.strokeStyle = ribbonGrad;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-88, Math.sin(t * 3) * 8);
      ctx.quadraticCurveTo(-120, Math.sin(t * 3 + 1.5) * 18, -150, Math.sin(t * 3 + 3) * 14);
      ctx.stroke();
      ctx.restore();

      drawTailFin(ctx, -86, tailWag * 0.8, 50, 44, '#3c096c', 0.52, '#4cc9f0');

      // Majestic colossal whale silhouette
      ctx.beginPath();
      ctx.moveTo(96, 2);
      ctx.bezierCurveTo(90, -36, 24, -42, -42, -26);
      ctx.quadraticCurveTo(-72, -16, -88, -6);
      ctx.lineTo(-88, 6);
      ctx.quadraticCurveTo(-66, 22, -20, 32);
      ctx.bezierCurveTo(36, 38, 92, 26, 96, 2);
      ctx.closePath();
      fillShadedBody(ctx, '#3c096c', body, belly, 38, '#c77dff', 2.4);

      // Clipped swirling galaxy nebula clouds + glowing starlight constellations!
      ctx.save();
      ctx.clip();
      const neb = ctx.createLinearGradient(-60, -30, 70, 25);
      neb.addColorStop(0, 'rgba(72, 202, 228, 0.35)');
      neb.addColorStop(0.5, 'rgba(247, 37, 133, 0.35)');
      neb.addColorStop(1, 'rgba(255, 209, 102, 0.25)');
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.ellipse(5, -6, 68, 16, -0.15, 0, Math.PI * 2);
      ctx.fill();
      // Pleated celestial throat grooves
      ctx.strokeStyle = 'rgba(199, 125, 255, 0.38)';
      ctx.lineWidth = 1.6;
      for (let gy = 14; gy <= 26; gy += 4) {
        ctx.beginPath();
        ctx.moveTo(80, gy - 3); ctx.quadraticCurveTo(38, gy + 5, 4, gy);
        ctx.stroke();
      }
      ctx.restore();

      // Golden constellation network & 4-point star sparkles
      const pts = [[-52, -10], [-26, -20], [2, -10], [32, -18], [62, -6], [28, 8], [-16, 8]];
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke();
      ctx.fillStyle = star;
      pts.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Sweeping galaxy wing flipper
      drawPectoralFin(ctx, 22, 18, 48, 18, 0.52, '#7b2cbf', finFlutter * 0.4);
      drawEye(ctx, 70, -6, 5.5, star, '#10002b', true);
      break;
    }

    case 'boss_kraken_king': {
      const body = c.body || '#9d0208';
      const tent = c.tentacle || '#6a040f';

      // 8 colossal writhing tentacles with glowing golden suction cups!
      for (let i = -3.5; i <= 3.5; i += 1) {
        const sway = Math.sin(t * 3.8 + i * 0.9) * 24;
        ctx.strokeStyle = tent;
        ctx.lineWidth = 8.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, i * 8);
        ctx.bezierCurveTo(-40, i * 11 + sway, -75, i * 11 - sway, -108, i * 8 + sway * 0.9);
        ctx.stroke();
        // Golden suction cups
        ctx.fillStyle = '#ffd166';
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.arc(-k * 28, i * 9 + Math.sin(t * 3.8 + i + k) * 6, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Giant bulbous crimson mantle + glowing arcane sigils
      ctx.beginPath();
      ctx.ellipse(22, 0, 44, 38, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#e63946', body, '#370617', 38, '#ffd166', 2.6);

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(28, 0, 18, -1.2, 1.2);
      ctx.stroke();

      // Ornate 5-point Royal Golden Crown with Ruby & Emerald Gems!
      ctx.fillStyle = c.crown || '#ffd166';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4, -34); ctx.lineTo(4, -64); ctx.lineTo(15, -44);
      ctx.lineTo(26, -70); ctx.lineTo(37, -44); ctx.lineTo(48, -62); ctx.lineTo(46, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crown gems
      ctx.fillStyle = '#ff0054';
      ctx.beginPath(); ctx.arc(26, -42, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#06d6a0';
      ctx.beginPath(); ctx.arc(12, -39, 3, 0, Math.PI * 2); ctx.arc(40, -39, 3, 0, Math.PI * 2); ctx.fill();

      drawEye(ctx, 28, -5, 8.5, c.eye || '#ffba08', '#000000', true);
      break;
    }

    case 'boss_sea_dragon': {
      const body = c.body || '#0077b6';
      const lightning = c.lightning || '#00f5d4';

      // 9 undulating storm-scaled dragon body segments with flowing golden dorsal mane!
      const segPts = [];
      for (let seg = 8; seg >= 0; seg--) {
        const sx = 46 - seg * 21;
        const sy = Math.sin(t * 4.8 + seg * 0.72) * 16;
        segPts.push([sx, sy]);
        const rx = 22 - seg * 1.6;
        const ry = 16 - seg * 1.1;
        // Golden storm dorsal mane flame
        ctx.fillStyle = seg % 2 === 0 ? '#ffd166' : lightning;
        ctx.beginPath();
        ctx.moveTo(sx + 4, sy - ry + 2);
        ctx.lineTo(sx - 12, sy - ry - 16);
        ctx.lineTo(sx - 8, sy - ry + 3);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        fillShadedBody(ctx, '#00b4d8', body, '#023e8a', ry, lightning, 1.8);
      }

      // Crackling electric-cyan lightning bolt arcing along spine!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < segPts.length; i += 2) {
        const [px, py] = segPts[i];
        const j = Math.sin(t * 24 + i * 3) * 8;
        if (i === 0) ctx.moveTo(px, py + j); else ctx.lineTo(px, py + j);
      }
      ctx.stroke();

      // Majestic Dragon Head, Branching Golden Antlers & Flowing Whiskers
      const headY = Math.sin(t * 4.8) * 16;
      ctx.beginPath();
      ctx.ellipse(64, headY, 27, 17, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#48cae4', body, '#023e8a', 17, lightning, 2.2);

      // Branching golden antlers
      ctx.strokeStyle = c.horn || '#ffd166';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(56, headY - 12); ctx.lineTo(36, headY - 40);
      ctx.moveTo(46, headY - 26); ctx.lineTo(54, headY - 38);
      ctx.moveTo(48, headY - 14); ctx.lineTo(28, headY - 32);
      ctx.stroke();

      // Twin flowing lightning whiskers
      ctx.strokeStyle = lightning;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(82, headY + 2);
      ctx.quadraticCurveTo(96, headY - 10, 108, headY + Math.sin(t * 8) * 10);
      ctx.moveTo(80, headY + 7);
      ctx.quadraticCurveTo(94, headY + 14, 105, headY + 6 - Math.sin(t * 8) * 9);
      ctx.stroke();

      drawEye(ctx, 70, headY - 4, 5.2, '#ffd166', '#03045e', true);
      break;
    }

    case 'boss_trench_serpent': {
      const body = c.body || '#10002b';
      const rune = c.rune || '#c77dff';
      for (let seg = 8; seg >= 0; seg--) {
        const sx = 48 - seg * 21;
        const sy = Math.sin(t * 4.2 + seg * 0.68) * 17;
        const rx = 23 - seg * 1.6;
        const ry = 17 - seg * 1.2;
        // Jagged violet abyssal spines
        ctx.fillStyle = c.spine || '#9d4edd';
        ctx.beginPath();
        ctx.moveTo(sx + 4, sy - ry + 2);
        ctx.lineTo(sx - 12, sy - ry - 19);
        ctx.lineTo(sx - 6, sy - ry + 2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        fillShadedBody(ctx, '#3c096c', body, '#030108', ry, rune, 2);
        // Glowing amethyst rune diamond on each segment
        ctx.fillStyle = rune;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 4, sy); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 4, sy);
        ctx.closePath();
        ctx.fill();
      }
      const sHeadY = Math.sin(t * 4.2) * 17;
      // Fanged void jaw
      ctx.fillStyle = '#ffffff';
      for (let fx = 52; fx <= 64; fx += 4) {
        ctx.beginPath();
        ctx.moveTo(fx, sHeadY + 6); ctx.lineTo(fx + 2, sHeadY + 13); ctx.lineTo(fx + 4, sHeadY + 6);
        ctx.fill();
      }
      drawEye(ctx, 56, sHeadY - 4, 6.2, c.eye || '#ff0054', '#000000', true);
      break;
    }

    case 'boss_crystal_angler': {
      const body = c.body || '#00b4d8';
      drawTailFin(ctx, -50, tailWag, 28, 28, '#48cae4', 0.45, '#e0aaff');
      drawDorsalFin(ctx, 10, -28, -32, -16, -14, -48, '#90e0ef', '#e0aaff');
      traceFishBody(ctx, 56, 34, 0.16);
      fillShadedBody(ctx, '#caf0f8', body, '#023e8a', 34, '#e0aaff', 2.4);

      // Multi-faceted prismatic crystal armor plates!
      const facets = [[-22, -12, 11], [-2, 10, 12], [18, -8, 10], [-6, -18, 9], [12, 16, 10], [-28, 4, 9]];
      facets.forEach(([cx, cy, s], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(224, 170, 255, 0.85)' : 'rgba(255, 255, 255, 0.72)';
        ctx.strokeStyle = '#48cae4';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * 0.7, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s * 0.7, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Crystal needle fangs
      ctx.fillStyle = '#e0fbfc';
      for (let fx = 34; fx <= 50; fx += 5) {
        ctx.beginPath();
        ctx.moveTo(fx, 12); ctx.lineTo(fx + 2, 22); ctx.lineTo(fx + 4, 12);
        ctx.fill();
      }

      // Radiant 8-point Supernova Diamond Star Lantern!
      const lx = 70, ly = -48 + Math.sin(t * 4) * 5;
      ctx.strokeStyle = '#e0aaff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(26, -26); ctx.quadraticCurveTo(52, -64, lx, ly);
      ctx.stroke();
      const dHalo = ctx.createRadialGradient(lx, ly, 3, lx, ly, 36);
      dHalo.addColorStop(0, '#ffffff');
      dHalo.addColorStop(0.35, 'rgba(72, 202, 228, 0.9)');
      dHalo.addColorStop(0.7, 'rgba(224, 170, 255, 0.45)');
      dHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dHalo;
      ctx.beginPath();
      ctx.arc(lx, ly, 36, 0, Math.PI * 2);
      ctx.fill();
      // Diamond star core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(lx, ly - 13); ctx.lineTo(lx + 4, ly - 4); ctx.lineTo(lx + 13, ly);
      ctx.lineTo(lx + 4, ly + 4); ctx.lineTo(lx, ly + 13); ctx.lineTo(lx - 4, ly + 4);
      ctx.lineTo(lx - 13, ly); ctx.lineTo(lx - 4, ly - 4);
      ctx.closePath();
      ctx.fill();

      drawEye(ctx, 36, -6, 5.5, '#ffffff', '#03045e', true);
      break;
    }

    case 'boss_magma_turtle': {
      const flipperWagM = Math.sin(t * 3) * 0.35;
      const body = c.body || '#d90429';
      const magma = c.magma || '#ff5400';

      // Volcanic ember glow radiating from shell
      const mGlow = ctx.createRadialGradient(0, 0, 16, 0, 0, 62);
      mGlow.addColorStop(0, 'rgba(255, 190, 11, 0.55)');
      mGlow.addColorStop(0.6, 'rgba(255, 84, 0, 0.25)');
      mGlow.addColorStop(1, 'rgba(255, 84, 0, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();

      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(20, dir * 24);
        ctx.rotate(dir * (-0.5 + flipperWagM));
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 12, dir * -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });

      ctx.beginPath();
      ctx.ellipse(48, 0, 20, 15, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#ff5400', body, '#6a040f', 15, '#ffd166', 2);
      drawEye(ctx, 54, -4, 4.8, '#ffd166', '#000000', true);

      // Obsidian Volcanic Shell with Glowing Molten Lava Rivers
      ctx.beginPath();
      ctx.ellipse(0, 0, 50, 38, 0, 0, Math.PI * 2);
      fillShadedBody(ctx, '#374151', c.shell || '#1f2937', '#030712', 38, magma, 3.5);

      ctx.strokeStyle = magma;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-30, 0); ctx.lineTo(0, -18); ctx.lineTo(30, 0); ctx.lineTo(0, 18); ctx.closePath();
      ctx.moveTo(-22, -22); ctx.lineTo(0, 0); ctx.lineTo(22, 22);
      ctx.moveTo(-22, 22); ctx.lineTo(0, 0); ctx.lineTo(22, -22);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 9.5 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'boss_thunder_manta': {
      const spark = c.spark || '#00f5d4';
      const wingWave = Math.sin(t * 4.2) * 10;

      // High-voltage crackling whip tail
      ctx.strokeStyle = spark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-65, Math.sin(t * 14) * 10);
      ctx.lineTo(-88, -Math.sin(t * 14) * 12);
      ctx.lineTo(-115, Math.sin(t * 8) * 16);
      ctx.stroke();

      // Massive storm-god manta wings with cephalic horns
      ctx.beginPath();
      ctx.moveTo(68, -6);
      ctx.lineTo(80, -15);
      ctx.lineTo(58, -16);
      ctx.bezierCurveTo(22, -32, -10, -72 + wingWave, -26, -68 + wingWave);
      ctx.lineTo(-46, 0);
      ctx.lineTo(-26, 68 - wingWave);
      ctx.bezierCurveTo(-10, 72 - wingWave, 22, 32, 58, 16);
      ctx.lineTo(80, 15);
      ctx.lineTo(68, 6);
      ctx.closePath();
      fillShadedBody(ctx, '#0077b6', c.body || '#03045e', '#000814', 66, spark, 3.4);

      // Branching lightning arcs across wings!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-4, -28 + wingWave * 0.5); ctx.lineTo(-18, -52 + wingWave);
      ctx.moveTo(20, 0); ctx.lineTo(-4, 28 - wingWave * 0.5); ctx.lineTo(-18, 52 - wingWave);
      ctx.stroke();

      drawEye(ctx, 42, -16, 5.2, c.eye || '#ffd166', '#000000', true);
      drawEye(ctx, 42, 16, 5.2, c.eye || '#ffd166', '#000000', true);
      break;
    }

    case 'boss_ghost_phantom': {
      ctx.globalAlpha = 0.88;
      const body = c.body || '#06d6a0';
      // Trailing spectral will-o'-the-wisp flames
      for (let i = 0; i < 5; i++) {
        const fx = -48 - i * 18;
        const fy = Math.sin(t * 5 + i * 1.1) * 14;
        const wGrad = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12 - i * 1.4);
        wGrad.addColorStop(0, '#ffffff');
        wGrad.addColorStop(0.5, 'rgba(112, 224, 0, 0.75)');
        wGrad.addColorStop(1, 'rgba(6, 214, 160, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(fx, fy, 12 - i * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      drawTailFin(ctx, -56, tailWag, 34, 28, body, 0.55, '#70e000');
      drawDorsalFin(ctx, 18, -22, -32, -16, -8, -46, body, '#70e000');
      traceFishBody(ctx, 64, 27, 0.22);
      fillShadedBody(ctx, '#a7f3d0', body, '#065f46', 27, '#70e000', 2.2);

      // Luminous spectral ribcage & skull
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 2.8;
      for (let rx = -24; rx <= 14; rx += 9.5) {
        ctx.beginPath();
        ctx.arc(rx, 0, 14, -0.95, 0.95);
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(36, -2, 15, 0, Math.PI * 2);
      ctx.fill();
      drawEye(ctx, 41, -4, 5.5, '#70e000', '#000000', true);
      break;
    }

    case 'boss_chronos_whale': {
      const body = c.body || '#ffd166';
      drawTailFin(ctx, -88, tailWag * 0.8, 52, 42, body, 0.52, '#e85d04');
      traceFishBody(ctx, 100, 40, 0.22);
      fillShadedBody(ctx, '#fffbeb', body, c.belly || '#ffe8d6', 40, '#d97706', 2.8);

      // Interlocking Counter-Rotating Golden Clockwork Gears & Celestial Time Halo!
      const drawGear = (gx, gy, r, teeth, speed, col) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(t * speed);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
          ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
          ctx.stroke();
        }
        ctx.restore();
      };
      drawGear(-8, -5, 22, 10, 0.75, '#b45309');
      drawGear(24, 6, 13, 8, -1.2, '#38bdf8');
      drawGear(-36, 4, 11, 6, -1.5, '#e85d04');

      drawPectoralFin(ctx, 22, 18, 44, 16, 0.5, '#f4a261', finFlutter * 0.4);
      drawEye(ctx, 70, -9, 6.0, c.eye || '#38bdf8', '#0f172a', true);
      break;
    }

    default: {
      // Fallback illustrated fish (never a plain grey oval!)
      const body = c.body || '#60a5fa';
      const fin = c.fin || '#3b82f6';
      drawTailFin(ctx, -16, tailWag, 10, 9, fin, 0.4);
      drawDorsalFin(ctx, 4, -8, -10, -6, -4, -14, fin);
      traceFishBody(ctx, 18, 9, 0.2);
      fillShadedBody(ctx, adjustColor(body, 15), body, '#eff6ff', 9);
      drawGill(ctx, 9, 0.5, 5);
      drawPectoralFin(ctx, 4, 3, 7, 4, 0.3, fin, finFlutter);
      drawEye(ctx, 12, -2, 2.5, '#ffffff', '#0f172a');
      break;
    }
  }

  ctx.restore();
}
