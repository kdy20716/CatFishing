/**
 * High-Craft 2D Cozy Illustrated Renderer for:
 * - Player Cat (plush sculpted head/cheeks, expressive glossy eyes, bell collar, toe-bean paws)
 * - All 7 Hats (straw, sailor, frog, wizard, pirate, crown, aero-radar helmet)
 * - All 10 Boats (raft, duck, rowboat, motorboat, jetski, trawler, catamaran, cruiser, submarine, hyper)
 * - Detailed Curved Fishing Rod with Spinning Reel & Guides
 */

function shadeHex(hex, amount) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#888888';
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  if (isNaN(n)) return hex;
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawWaterWake(ctx, rx, y, animTime, tint = 'rgba(255, 255, 255, 0.52)') {
  ctx.save();
  // Soft water shadow under hull
  ctx.fillStyle = 'rgba(8, 24, 48, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, y + 4, rx * 0.96, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Animated waterline foam ripple
  ctx.strokeStyle = tint;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, y + 1, rx + Math.sin(animTime * 3.2) * 3, 4.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// ⛵ ALL 10 BOATS RENDERER
// ============================================================================
export function renderCatBoat(cat, ctx) {
  if (!cat.economy || typeof cat.economy.getCurrentBoat !== 'function') return;
  const boat = cat.economy.getCurrentBoat();
  if (!boat) return;
  const type = boat.drawType || 'raft';
  const t = cat.animTime || 0;

  ctx.save();
  ctx.scale(cat.facing, 1);

  if (type === 'raft') {
    drawWaterWake(ctx, 52, 12, t);
    for (let i = -2; i <= 2; i++) {
      const lx = i * 18 - 8;
      const g = ctx.createLinearGradient(lx, -2, lx, 14);
      g.addColorStop(0, '#c08b5c');
      g.addColorStop(0.5, '#8b5a2b');
      g.addColorStop(1, '#4a2c11');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#3b210d';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(lx, -2, 16.5, 15, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6ccb2';
      ctx.beginPath();
      ctx.ellipse(lx + 8.2, 5.5, 3.6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#a47148';
    ctx.strokeStyle = '#4a2c11';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-45, -4, 90, 5, 2); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f6d58e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-45, 2); ctx.lineTo(45, 2);
    ctx.moveTo(-45, 8.5); ctx.lineTo(45, 8.5);
    ctx.stroke();

    // Flag mast & waving pennant
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-37, -3); ctx.lineTo(-37, -30); ctx.stroke();
    const fw = Math.sin(t * 5.5) * 3;
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-37, -29);
    ctx.quadraticCurveTo(-26, -27 + fw, -15, -22 + fw * 1.2);
    ctx.quadraticCurveTo(-26, -17 + fw * 0.5, -37, -15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

  } else if (type === 'duck') {
    drawWaterWake(ctx, 58, 15, t);
    const dGrad = ctx.createLinearGradient(0, -14, 0, 20);
    dGrad.addColorStop(0, '#fef08a');
    dGrad.addColorStop(0.55, '#facc15');
    dGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = dGrad;
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    // Plump duck hull
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.bezierCurveTo(-56, 18, 48, 22, 54, 4);
    ctx.quadraticCurveTo(56, -8, 36, -8);
    ctx.lineTo(-38, -8);
    ctx.quadraticCurveTo(-52, -10, -52, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Sculpted duck head & neck on right bow
    ctx.beginPath();
    ctx.arc(42, -22, 13, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Orange bill
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(55, -20, 7.5, 4.2, 0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Glossy duck eye & blush
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(46, -25, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(45.2, -25.8, 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 117, 143, 0.45)';
    ctx.beginPath(); ctx.arc(43, -19, 3, 0, Math.PI * 2); ctx.fill();

    // Sculpted wing on side
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(-6, 4, 22, 9, -0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

  } else if (type === 'rowboat') {
    drawWaterWake(ctx, 60, 16, t);
    const hGrad = ctx.createLinearGradient(0, -10, 0, 18);
    hGrad.addColorStop(0, '#c88a55');
    hGrad.addColorStop(0.5, '#9c5a2b');
    hGrad.addColorStop(1, '#582f0e');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#3b1f0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-54, -8);
    ctx.quadraticCurveTo(0, -2, 58, -10);
    ctx.quadraticCurveTo(50, 14, 34, 17);
    ctx.lineTo(-36, 17);
    ctx.quadraticCurveTo(-50, 13, -54, -8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Ivory hull trim stripe & wooden plank lines
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-50, -3); ctx.quadraticCurveTo(0, 2, 54, -5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(59, 31, 11, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-45, 5); ctx.quadraticCurveTo(0, 10, 46, 4);
    ctx.stroke();

  } else if (type === 'motorboat' || type === 'jetski') {
    const isJet = type === 'jetski';
    drawWaterWake(ctx, isJet ? 54 : 66, 15, t, 'rgba(224, 250, 255, 0.65)');
    const g = ctx.createLinearGradient(0, -14, 0, 18);
    if (isJet) {
      g.addColorStop(0, '#ff6b6b');
      g.addColorStop(0.55, '#e63946');
      g.addColorStop(1, '#9d0208');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#e0f2fe');
      g.addColorStop(1, '#0284c7');
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-56, -4);
    ctx.lineTo(44, -8);
    ctx.quadraticCurveTo(64, -6, 66, 2);
    ctx.quadraticCurveTo(54, 16, 36, 16);
    ctx.lineTo(-46, 16);
    ctx.quadraticCurveTo(-56, 12, -56, -4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Racing stripe
    ctx.fillStyle = isJet ? '#ffd166' : '#0ea5e9';
    ctx.fillRect(-48, 3, 96, 4.5);

    // Tinted aerodynamic windshield
    ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(16, -7); ctx.lineTo(36, -22); ctx.lineTo(44, -7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Outboard motor at stern
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(-64, -10, 11, 22, 3); ctx.fill(); ctx.stroke();

  } else if (type === 'trawler') {
    drawWaterWake(ctx, 74, 17, t);
    // Cozy pilothouse cabin
    ctx.fillStyle = '#fff8eb';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-48, -42, 36, 36, [6, 6, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c1121f';
    ctx.beginPath(); ctx.roundRect(-52, -48, 44, 8, 3); ctx.fill(); ctx.stroke();
    // Glowing cabin window
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.roundRect(-40, -34, 20, 14, 3); ctx.fill(); ctx.stroke();

    // Deep navy & red coastal hull
    const tGrad = ctx.createLinearGradient(0, -10, 0, 18);
    tGrad.addColorStop(0, '#1d3557');
    tGrad.addColorStop(0.65, '#14213d');
    tGrad.addColorStop(1, '#9d0208');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(-64, -8); ctx.lineTo(66, -12);
    ctx.quadraticCurveTo(60, 16, 40, 18);
    ctx.lineTo(-50, 18);
    ctx.quadraticCurveTo(-64, 12, -64, -8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Lifebuoy ring on side
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(-26, 4, 6, 0, Math.PI * 2); ctx.stroke();

  } else if (type === 'catamaran' || type === 'cruiser') {
    const isCat = type === 'catamaran';
    drawWaterWake(ctx, 78, 17, t, 'rgba(255, 255, 255, 0.65)');
    if (isCat) {
      // Mast & Billowing Gradient Sail
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-18, -86); ctx.stroke();
      const sGrad = ctx.createLinearGradient(-18, -84, 30, -14);
      sGrad.addColorStop(0, '#fffbeb');
      sGrad.addColorStop(1, '#fed7aa');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-16, -82);
      ctx.quadraticCurveTo(22 + Math.sin(t * 3) * 4, -50, 26, -16);
      ctx.lineTo(-16, -16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // Cruiser luxury upper deck
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(-56, -34, 64, 26, [10, 14, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.roundRect(-44, -28, 42, 11, 5); ctx.fill();
    }
    // Sleek ivory & gold luxury hull
    const cGrad = ctx.createLinearGradient(0, -10, 0, 18);
    cGrad.addColorStop(0, '#ffffff');
    cGrad.addColorStop(0.6, '#e2e8f0');
    cGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-66, -8); ctx.lineTo(72, -10);
    ctx.quadraticCurveTo(64, 16, 44, 18);
    ctx.lineTo(-56, 18);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-62, 2); ctx.lineTo(66, 0); ctx.stroke();

  } else if (type === 'submarine') {
    drawWaterWake(ctx, 74, 17, t, 'rgba(186, 230, 253, 0.65)');
    // Conning tower & periscope
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-24, -36, 26, 26, [8, 8, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -36); ctx.lineTo(-12, -52); ctx.lineTo(-2, -52); ctx.stroke();

    // Brass-yellow riveted submarine hull
    const sGrad = ctx.createLinearGradient(0, -16, 0, 20);
    sGrad.addColorStop(0, '#fef08a');
    sGrad.addColorStop(0.5, '#eab308');
    sGrad.addColorStop(1, '#a16207');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 68, 19, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Glowing glass portholes
    [-32, -8, 18].forEach(px => {
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(px, 2, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(px - 2, 0, 2, 0, Math.PI * 2); ctx.fill();
    });

  } else {
    // 🚀 'hyper' (Cosmic Hover-Yacht / Plasma Cruiser — completely redesigned!)
    const hoverY = Math.sin(t * 3.8) * 2.5;
    ctx.save();
    ctx.translate(0, hoverY);

    // 1. Radiant Neon Cyan & Violet Plasma Levitation Aura on Water Surface
    const pGlow = ctx.createRadialGradient(0, 14, 8, 0, 14, 82);
    pGlow.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
    pGlow.addColorStop(0.45, 'rgba(168, 85, 247, 0.38)');
    pGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.ellipse(0, 14, 82, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing concentric energy levitation ring
    const ringPulse = 1 + Math.sin(t * 5) * 0.06;
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 15, 56 * ringPulse, 10 * ringPulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Aerodynamic Sleek Metallic Cosmic Hull (Obsidian-Indigo + Pearl-Silver Trim)
    const hullGrad = ctx.createLinearGradient(0, -12, 0, 18);
    hullGrad.addColorStop(0, '#c084fc');
    hullGrad.addColorStop(0.32, '#4c1d95');
    hullGrad.addColorStop(0.75, '#1e1b4b');
    hullGrad.addColorStop(1, '#090d1f');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-66, 0);
    ctx.bezierCurveTo(-58, -14, 48, -16, 70, 0);
    ctx.bezierCurveTo(56, 16, -48, 16, -66, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek pearl-white upper deck wing fairing
    const deckGrad = ctx.createLinearGradient(0, -10, 0, 6);
    deckGrad.addColorStop(0, 'rgba(248, 250, 252, 0.92)');
    deckGrad.addColorStop(1, 'rgba(196, 181, 253, 0.55)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.ellipse(2, -3, 46, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Starlight Energy Gems along hull flank
    const gems = [-40, -18, 4, 26, 46];
    gems.forEach((gx, idx) => {
      const tw = 0.65 + 0.35 * Math.sin(t * 6 + idx * 1.1);
      ctx.fillStyle = idx % 2 === 0 ? `rgba(56, 189, 248, ${tw})` : `rgba(244, 114, 182, ${tw})`;
      ctx.beginPath();
      ctx.ellipse(gx, 4.5, 4.8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Twin Rear Plasma Thruster Fins with Glowing Trails
    ctx.fillStyle = '#312e81';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-48, -4); ctx.lineTo(-72, -16); ctx.lineTo(-60, 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    const flameLen = 14 + Math.sin(t * 22) * 5;
    const fGrad = ctx.createLinearGradient(-64, 2, -64 - flameLen, 2);
    fGrad.addColorStop(0, '#ffffff');
    fGrad.addColorStop(0.4, '#38bdf8');
    fGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-62, -2); ctx.lineTo(-64 - flameLen, 2); ctx.lineTo(-62, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 🐱 PLUSH ILLUSTRATED CAT BODY RENDERER
// ============================================================================
export function renderCatBody(cat, ctx) {
  ctx.save();
  ctx.scale(cat.facing, 1);

  const skin = (cat.economy && cat.economy.getCurrentCatSkin)
    ? cat.economy.getCurrentCatSkin()
    : { id: 'skin_orange', colors: { body: '#f4a261', stripe: '#e76f51', belly: '#fefae0', innerEar: '#ffafcc', paw: '#ffafcc' } };

  const bodyColor = skin.colors.body;
  const stripeColor = skin.colors.stripe;
  const bellyColor = skin.colors.belly;
  const innerEarColor = skin.colors.innerEar || '#ffafcc';
  const outline = '#3b2416';
  const t = cat.animTime || 0;

  // 1. Fluffy Animated Tail (shaded with outline)
  const tailWiggle = Math.sin(t * 3.2) * 0.25;
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 9.2;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.bezierCurveTo(-24, -14, -30 + tailWiggle * 10, -24, -28 + tailWiggle * 6, -37);
  ctx.stroke();
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 6.4;
  ctx.stroke();
  ctx.strokeStyle = bellyColor;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(-27 + tailWiggle * 6, -32);
  ctx.lineTo(-28 + tailWiggle * 6, -37);
  ctx.stroke();

  // 2. Plump Cozy Pear-Shaped Body with Top-Down Soft Fur Gradient
  const bodyGrad = ctx.createLinearGradient(0, -32, 0, -4);
  bodyGrad.addColorStop(0, shadeHex(bodyColor, 18));
  bodyGrad.addColorStop(0.65, bodyColor);
  bodyGrad.addColorStop(1, shadeHex(bodyColor, -22));
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.bezierCurveTo(16, -29, 20, -14, 15, -6);
  ctx.quadraticCurveTo(0, -2, -15, -6);
  ctx.bezierCurveTo(-20, -14, -16, -29, 0, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clipped Skin Markings + Fluffy Belly Patch
  ctx.save();
  ctx.clip();
  if (skin.id === 'skin_calico') {
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath(); ctx.ellipse(-9, -22, 7, 5.5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.ellipse(-5, -12, 8, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(4.5, -14, skin.id === 'skin_tuxedo' ? 8 : 9.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Cozy Velvet Red Collar & 3D Gleaming Golden Bell
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(6.5, -28.5, 12.2, 0.32, 2.38);
  ctx.stroke();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1;
  ctx.stroke();

  const bellGrad = ctx.createRadialGradient(8.5, -19.5, 0.6, 9.5, -18.2, 3.6);
  bellGrad.addColorStop(0, '#fffbeb');
  bellGrad.addColorStop(0.5, '#facc15');
  bellGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = bellGrad;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(9.5, -18.2, 3.4, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 4. Fluffy Sculpted Cat Ears (behind/integrated with head)
  const isSad = (cat.currentEmote === 'sad' && cat.emoteTimer > 0);
  const isAngry = (cat.currentEmote === 'angry' && cat.emoteTimer > 0);
  const earCol = (skin.id === 'skin_siamese') ? stripeColor : bodyColor;

  const drawEar = (bx1, by1, tx, ty, bx2, by2) => {
    ctx.fillStyle = earCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo((bx1 + tx) * 0.5 - 2, (by1 + ty) * 0.5, tx, ty);
    ctx.quadraticCurveTo((bx2 + tx) * 0.5 + 2, (by2 + ty) * 0.5, bx2, by2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Soft pink inner ear
    ctx.fillStyle = innerEarColor;
    ctx.beginPath();
    ctx.moveTo(bx1 + (bx2 - bx1) * 0.25, by1 - 1);
    ctx.lineTo(tx + (bx1 + bx2 - tx * 2) * 0.18, ty + 4.5);
    ctx.lineTo(bx2 - (bx2 - bx1) * 0.25, by2 - 1);
    ctx.closePath();
    ctx.fill();
  };

  drawEar(-2, -41, isAngry ? -13 : -5, isSad ? -45 : (isAngry ? -46 : -56), 7, -45);
  drawEar(11, -45, isAngry ? 27 : 19, isSad ? -45 : (isAngry ? -46 : -56), 22, -40);

  // 5. Sculpted Plush Cat Head (Chubby Soft Cheeks — NOT a plain circle!)
  const headGrad = ctx.createRadialGradient(5, -39, 3, 8, -33, 18);
  headGrad.addColorStop(0, shadeHex(bodyColor, 24));
  headGrad.addColorStop(0.7, bodyColor);
  headGrad.addColorStop(1, shadeHex(bodyColor, -18));
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(8, -47.5);
  ctx.bezierCurveTo(19, -47.5, 24.5, -38, 23.5, -30.5);
  ctx.bezierCurveTo(22.5, -22.5, 16, -19.5, 8, -19.5);
  ctx.bezierCurveTo(0, -19.5, -6.5, -22.5, -7.5, -30.5);
  ctx.bezierCurveTo(-8.5, -38, -3, -47.5, 8, -47.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head Patterns (clipped cleanly inside sculpted head)
  ctx.save();
  ctx.clip();
  if (skin.id === 'skin_siamese') {
    ctx.fillStyle = stripeColor;
    ctx.beginPath(); ctx.ellipse(9.5, -30.5, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (skin.id === 'skin_calico') {
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.arc(1, -39, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath(); ctx.arc(17, -38, 7.5, 0, Math.PI * 2); ctx.fill();
  } else if (skin.id !== 'skin_white' && skin.id !== 'skin_tuxedo') {
    // Soft tabby forehead stripes
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5, -46); ctx.lineTo(5.5, -40);
    ctx.moveTo(8.5, -47); ctx.lineTo(8.5, -39.5);
    ctx.moveTo(12, -46); ctx.lineTo(11.5, -40);
    ctx.stroke();
  }
  // Soft top fur sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(7, -43, 8.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft Cream Muzzle Pad
  ctx.fillStyle = 'rgba(255, 252, 245, 0.55)';
  ctx.beginPath();
  ctx.ellipse(9.5, -27, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. Expressive Glossy Anime-Cozy Eyes!
  if (cat.currentEmote === 'joy' && cat.emoteTimer > 0 || cat.state === 'CATCH') {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(3.5, -33, 3.8, Math.PI, 0, false);
    ctx.arc(15, -33, 3.8, Math.PI, 0, false);
    ctx.stroke();
  } else if ((cat.currentEmote === 'clap' || cat.currentEmote === 'excited') && cat.emoteTimer > 0) {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', 3.5, -31);
    ctx.fillText('★', 15, -31);
  } else if (cat.currentEmote === 'tease' && cat.emoteTimer > 0) {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0.5, -35.5); ctx.lineTo(6, -33); ctx.lineTo(0.5, -30.5);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(15, -33, 3.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(14, -34.2, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (cat.currentEmote === 'sad' && cat.emoteTimer > 0) {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, -35); ctx.lineTo(6, -35); ctx.moveTo(3.5, -35); ctx.lineTo(3.5, -28);
    ctx.moveTo(12.5, -35); ctx.lineTo(17.5, -35); ctx.moveTo(15, -35); ctx.lineTo(15, -28);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(3.5, -27, 2.2, 0, Math.PI * 2); ctx.arc(15, -27, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (cat.currentEmote === 'angry' && cat.emoteTimer > 0) {
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0.5, -36.5); ctx.lineTo(7, -32);
    ctx.moveTo(18, -36.5); ctx.lineTo(11.5, -32);
    ctx.stroke();
  } else if (cat.isBlinking) {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(1, -33); ctx.quadraticCurveTo(3.8, -31.5, 6.8, -33);
    ctx.moveTo(12.2, -33); ctx.quadraticCurveTo(15, -31.5, 18, -33);
    ctx.stroke();
  } else {
    // Rich multi-layered glossy cozy kitty eyes!
    const r = cat.state === 'NIBBLE' ? 4.2 : 3.5;
    [3.8, 15].forEach(ex => {
      // Dark espresso iris base
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.ellipse(ex, -33, r, r * 1.08, 0, 0, Math.PI * 2); ctx.fill();
      // Subtle warm lower iris glow
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(ex, -31.8, r * 0.55, 0, Math.PI); ctx.fill();
      // Big crisp white primary catchlight + tiny secondary sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - r * 0.28, -34.3, r * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.32, -31.8, r * 0.18, 0, Math.PI * 2); ctx.fill();
    });
  }

  // Soft Glowing Rosy Cheeks
  ctx.fillStyle = (cat.currentEmote === 'joy' || cat.currentEmote === 'excited')
    ? 'rgba(255, 90, 120, 0.65)'
    : 'rgba(255, 130, 160, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, -28.5, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(18.5, -28.5, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute Pink Nose
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath();
  ctx.moveTo(9.5, -28.5); ctx.lineTo(7.4, -30.8); ctx.lineTo(11.6, -30.8);
  ctx.closePath();
  ctx.fill();

  // Mouth `:3` / Emote Mouth
  if (cat.currentEmote === 'tease' && cat.emoteTimer > 0) {
    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = '#9d174d';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(9.5, -25, 3.5, 0, Math.PI); ctx.fill(); ctx.stroke();
  } else if (cat.currentEmote === 'sad' && cat.emoteTimer > 0) {
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(9.5, -23.5, 3, Math.PI, 0); ctx.stroke();
  } else if ((cat.currentEmote === 'joy' || cat.currentEmote === 'clap' || cat.currentEmote === 'excited') && cat.emoteTimer > 0) {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath(); ctx.arc(9.5, -26.5, 3.2, 0, Math.PI); ctx.fill();
  } else {
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9.5, -28.5); ctx.lineTo(9.5, -26.5);
    ctx.quadraticCurveTo(7, -24.2, 5.5, -26.2);
    ctx.moveTo(9.5, -26.5);
    ctx.quadraticCurveTo(12, -24.2, 13.5, -26.2);
    ctx.stroke();
  }

  // Delicate Whiskers
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-1, -29.5); ctx.lineTo(-8, -31.5);
  ctx.moveTo(-1, -27); ctx.lineTo(-7.5, -25.5);
  ctx.moveTo(19, -29.5); ctx.lineTo(26, -31.5);
  ctx.moveTo(19, -27); ctx.lineTo(25.5, -25.5);
  ctx.stroke();

  // 7. Cute Plump Paws (with soft outline!)
  const pawCol = skin.colors.paw || bellyColor || '#ffffff';
  const drawPaw = (px, py, r = 4.4) => {
    ctx.fillStyle = pawCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };

  if ((cat.currentEmote === 'clap' || cat.currentEmote === 'excited') && cat.emoteTimer > 0) {
    const clapDist = Math.abs(Math.sin(t * 18)) * 5.5;
    drawPaw(7.5 - clapDist, -21);
    drawPaw(14.5 + clapDist, -21);
  } else if (cat.state === 'CATCH' || (cat.currentEmote === 'joy' && cat.emoteTimer > 0)) {
    const pawWiggle = Math.sin(t * 12) * 3;
    drawPaw(-1, -42 + pawWiggle, 4.8);
    drawPaw(19, -42 - pawWiggle, 4.8);
  } else {
    drawPaw(12, -19.5, 4.2);
    drawPaw(16.5, -21.5, 4.2);
  }

  ctx.restore();
}

// ============================================================================
// 🎩 ALL 7 HATS HIGH-CRAFT RENDERER
// ============================================================================
export function renderCatHat(cat, ctx) {
  if (!cat.economy || typeof cat.economy.getCurrentHat !== 'function') return;
  const hat = cat.economy.getCurrentHat();
  if (!hat || hat.id === 'hat_none') return;

  const t = cat.animTime || 0;
  ctx.save();
  ctx.scale(cat.facing, 1);

  const type = hat.drawType;
  if (type === 'straw') {
    const sGrad = ctx.createLinearGradient(8, -62, 8, -44);
    sGrad.addColorStop(0, '#fef9c3');
    sGrad.addColorStop(0.6, '#fde047');
    sGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.ellipse(8, -46.5, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(8, -48.5, 11.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Pleated crimson ribbon & fluttering bow tails
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-3.5, -51, 23, 3.8);
    const rw = Math.sin(t * 5) * 2.5;
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.5, -49); ctx.quadraticCurveTo(-10, -45 + rw, -14, -40 + rw);
    ctx.stroke();

  } else if (type === 'sailor') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(8, -53, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.roundRect(-2, -49, 20, 4.2, 2); ctx.fill(); ctx.stroke();
    // Golden anchor emblem
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(8, -53, 2.5, 0, Math.PI * 2); ctx.fill();

  } else if (type === 'frog') {
    const fGrad = ctx.createLinearGradient(8, -62, 8, -46);
    fGrad.addColorStop(0, '#86efac');
    fGrad.addColorStop(0.6, '#22c55e');
    fGrad.addColorStop(1, '#15803d');
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(8, -46.5, 13.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    [1.5, 14.5].forEach(ex => {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(ex, -56, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex, -56, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(ex + 0.5, -56, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 0.7, -57.2, 0.9, 0, Math.PI * 2); ctx.fill();
    });

  } else if (type === 'wizard') {
    ctx.fillStyle = '#2e1065';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.ellipse(8, -46.5, 21, 6, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const wGrad = ctx.createLinearGradient(0, -72, 16, -46);
    wGrad.addColorStop(0, '#7c3aed');
    wGrad.addColorStop(1, '#2e1065');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(-4, -46.5);
    ctx.quadraticCurveTo(1, -64, 18, -72);
    ctx.quadraticCurveTo(13, -57, 20, -46.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.ellipse(8, -47.5, 12, 2.8, -0.05, 0, Math.PI * 2); ctx.fill();
    const sp = 1 + Math.sin(t * 5) * 0.16;
    ctx.save();
    ctx.translate(18, -72);
    ctx.scale(sp, sp);
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⭐', 0, 0);
    ctx.restore();

  } else if (type === 'pirate') {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(15, -55); ctx.quadraticCurveTo(26, -66, 22, -71); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -45.5);
    ctx.quadraticCurveTo(8, -67, 24, -45.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☠️', 8, -49);

  } else if (type === 'crown') {
    // Plush velvet inner cushion
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.ellipse(8, -51, 10, 5.5, 0, Math.PI, 0); ctx.fill();
    const cGrad = ctx.createLinearGradient(8, -64, 8, -45);
    cGrad.addColorStop(0, '#fef9c3');
    cGrad.addColorStop(0.5, '#facc15');
    cGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-4, -46); ctx.lineTo(-6, -59); ctx.lineTo(1.5, -51);
    ctx.lineTo(8, -65); ctx.lineTo(14.5, -51); ctx.lineTo(22, -59); ctx.lineTo(20, -46);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath(); ctx.arc(8, -51.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(1.5, -49.5, 1.7, 0, Math.PI * 2); ctx.arc(14.5, -49.5, 1.7, 0, Math.PI * 2); ctx.fill();

  } else if (type === 'radar') {
    // 📡 Sleek Cozy Aero-Sonar Explorer Helmet with Visor Goggles & Pulsing Dish!
    const hGrad = ctx.createRadialGradient(4, -55, 2, 8, -48, 15);
    hGrad.addColorStop(0, '#e0f2fe');
    hGrad.addColorStop(0.55, '#38bdf8');
    hGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(8, -46, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Translucent cyan explorer visor band across forehead
    const vGrad = ctx.createLinearGradient(-4, -50, 20, -44);
    vGrad.addColorStop(0, '#fde047');
    vGrad.addColorStop(0.5, '#f59e0b');
    vGrad.addColorStop(1, '#fb923c');
    ctx.fillStyle = vGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-3, -49.5, 22, 5, 2.5);
    ctx.fill(); ctx.stroke();

    // Glossy helmet highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(4, -54.5, 4.5, 2, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Mini rotating satellite dish & pulsing sonar beacon!
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(8, -60); ctx.lineTo(8, -68); ctx.stroke();

    const pulse = (t * 1.4) % 1;
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.8})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(8, -69, 4 + pulse * 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ff0054';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(8, -69, 3.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// 🎣 HIGH-CRAFT FISHING ROD RENDERER
// ============================================================================
export function renderCatRod(cat, ctx) {
  if (cat.state === 'CATCH') return;
  if (!cat.economy || typeof cat.economy.getCurrentRod !== 'function') return;
  const rod = cat.economy.getCurrentRod();
  if (!rod) return;
  const rodColor = rod.color || '#8b5a2b';
  const t = cat.animTime || 0;

  ctx.save();
  ctx.scale(cat.facing, 1);

  const handX = 14;
  const handY = -20;

  let angle = -Math.PI / 4;
  if (cat.state === 'CHARGE') angle = -Math.PI * 0.65;
  else if (cat.state === 'CAST') angle = -Math.PI * 0.15;
  else if (cat.state === 'REELING') angle = -Math.PI / 3 + Math.sin(t * 15) * 0.08;

  ctx.translate(handX, handY);
  ctx.rotate(angle);

  // Subtle aura glow for high-tier rods
  if (rod.price >= 50000) {
    ctx.shadowColor = rodColor;
    ctx.shadowBlur = 10;
  }

  // Ergonomic Cork Handle & Gold Butt Cap
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(11, 0); ctx.stroke();
  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.arc(-6, 0, 2.8, 0, Math.PI * 2); ctx.fill();

  // Smooth Curved Tapered Rod Shaft
  const flexY = cat.state === 'REELING' ? 6.5 + Math.sin(t * 18) * 3 : 2;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.quadraticCurveTo(29, flexY * 0.35, 50, flexY);
  ctx.stroke();
  ctx.strokeStyle = rodColor;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Metallic Ferrules & Ceramic Guide Rings
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1.6;
  [18, 34, 49].forEach((rx, idx) => {
    const ry = (idx === 2 ? flexY : flexY * 0.35) - 2.6;
    ctx.beginPath(); ctx.arc(rx, ry, 2.3, 0, Math.PI * 2); ctx.stroke();
  });

  // Detailed Metallic Spinning Reel with Rotating Handle Crank
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(9, 5, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.arc(9, 5, 2.4, 0, Math.PI * 2); ctx.fill();
  const crankA = cat.state === 'REELING' ? t * 20 : 0.6;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(9, 5);
  ctx.lineTo(9 + Math.cos(crankA) * 5.5, 5 + Math.sin(crankA) * 5.5);
  ctx.stroke();

  ctx.restore();
}
