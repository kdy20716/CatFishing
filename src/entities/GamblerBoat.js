/**
 * 🏴‍☠️ Gambler Pirate Fishing Boat & Cat NPC Entity
 * Appears periodically in the near ocean (100m ~ 500m from dock pier)
 */
import { Vector2 } from '../engine/Vector.js?v=5.0.0';

export class GamblerBoat {
  constructor() {
    this.pos = new Vector2(3200, 0); // Default spawn location (~150m from dock)
    this.isActive = false;
    this.remainingTime = 0;
    this.maxDuration = 360; // 6 minutes stay
    this.animTime = 0;
    this.facing = -1; // Facing left towards dock
    this.lanternParticles = [];

    // Interaction radius
    this.interactRadius = 140;
    this.isPlayerNear = false;
  }

  spawn(x = null, durationSeconds = 360) {
    // Spawn between 100m (2,000px) and 450m (9,000px) from dock
    const spawnX = (typeof x === 'number' && !isNaN(x)) 
      ? x 
      : 2200 + Math.floor(Math.random() * 6400);

    this.pos.x = spawnX;
    this.isActive = true;
    this.remainingTime = durationSeconds;
    this.maxDuration = durationSeconds;
    this.animTime = 0;
  }

  despawn() {
    this.isActive = false;
    this.remainingTime = 0;
  }

  update(dt, waterSurfaceY, playerCatPos) {
    if (!this.isActive) return;

    this.animTime += dt;
    this.remainingTime -= dt;

    if (this.remainingTime <= 0) {
      this.despawn();
      return;
    }

    // Gentle wave floating bobbing
    const waveFreq = 1.4;
    const bobOffset = Math.sin(this.animTime * waveFreq + this.pos.x * 0.01) * 5;
    this.pos.y = waterSurfaceY + bobOffset;

    // Check player proximity
    if (playerCatPos) {
      const dist = Math.abs(playerCatPos.x - this.pos.x);
      this.isPlayerNear = (dist <= this.interactRadius);
    } else {
      this.isPlayerNear = false;
    }

    // 🏮 Lantern and Stardust Particle Emissions
    if (Math.random() < 0.25) {
      this.lanternParticles.push({
        x: this.pos.x + (Math.random() - 0.5) * 70,
        y: this.pos.y - 45 - Math.random() * 30,
        vx: (Math.random() - 0.5) * 15,
        vy: -15 - Math.random() * 20,
        size: 3 + Math.random() * 5,
        alpha: 1.0,
        symbol: Math.random() > 0.4 ? '🪙' : '✨'
      });
    }

    for (let i = this.lanternParticles.length - 1; i >= 0; i--) {
      const p = this.lanternParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= dt * 1.2;
      if (p.alpha <= 0) {
        this.lanternParticles.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    if (!this.isActive) return;

    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // 1. Water Red & Gold Underglow + Shimmering Hull Reflection
    const glowGrad = ctx.createRadialGradient(0, 12, 10, 0, 12, 105);
    glowGrad.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
    glowGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
    glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 14, 96, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Waterline foam ripple
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 21, 58 + Math.sin(this.animTime * 2.8) * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Ornate Pirate Ship Hull (Shaded Mahogany, Bowsprit & Gold Railings)
    // Bowsprit spear on left bow
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -4); ctx.lineTo(-78, -18);
    ctx.stroke();

    const hullGrad = ctx.createLinearGradient(0, -6, 0, 26);
    hullGrad.addColorStop(0, '#7f1d1d');
    hullGrad.addColorStop(0.5, '#450a0a');
    hullGrad.addColorStop(1, '#1c0505');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-60, -5);
    ctx.lineTo(60, -5);
    ctx.lineTo(48, 21);
    ctx.quadraticCurveTo(0, 29, -48, 21);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Hull Gold Trim, Planks & Glowing Porthole Windows
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-54, 4); ctx.lineTo(54, 4);
    ctx.moveTo(-48, 13); ctx.lineTo(48, 13);
    ctx.stroke();

    [-30, 30].forEach(px => {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, 9, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Skull & Dice Emblem on Hull Center
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎲', 0, 11);

    // 3. Main Mast, Rigging Ropes & Billowing Pirate Sail
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10, -70); ctx.lineTo(-56, -5);
    ctx.moveTo(10, -70); ctx.lineTo(56, -5);
    ctx.stroke();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(10, -2); ctx.lineTo(10, -72);
    ctx.stroke();

    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-22, -60); ctx.lineTo(42, -60);
    ctx.stroke();

    // Billowing Shaded Black & Crimson Pirate Sail
    const sailBillow = Math.sin(this.animTime * 2.5) * 3;
    const sailGrad = ctx.createLinearGradient(-20, -58, 40, -20);
    sailGrad.addColorStop(0, '#27272a');
    sailGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = sailGrad;
    ctx.beginPath();
    ctx.moveTo(-20, -58);
    ctx.quadraticCurveTo(10, -52, 40, -58);
    ctx.quadraticCurveTo(34 + sailBillow, -38, 32, -22);
    ctx.quadraticCurveTo(10, -15, -14, -22);
    ctx.quadraticCurveTo(-18 + sailBillow * 0.6, -38, -20, -58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Sail Emblem
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px "Pretendard", Arial';
    ctx.fillText('🎰', 10, -38);

    // Top Pirate Flag (Waving in wind)
    const waveSin = Math.sin(this.animTime * 5) * 3.5;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(10, -72);
    ctx.quadraticCurveTo(-2, -70 + waveSin, -16, -68 + waveSin * 1.2);
    ctx.lineTo(10, -64);
    ctx.closePath();
    ctx.fill();

    // 4. Glowing Red & Amber Hanging Paper Lanterns with Sway
    const drawLantern = (lx, ly) => {
      const sway = Math.sin(this.animTime * 2.5 + lx) * 2;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 9); ctx.lineTo(lx + sway, ly);
      ctx.stroke();

      const lGrad = ctx.createRadialGradient(lx + sway, ly + 6, 2, lx + sway, ly + 6, 28);
      lGrad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
      lGrad.addColorStop(0.45, 'rgba(239, 68, 68, 0.5)');
      lGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(lx + sway, ly + 6, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(lx + sway - 5.5, ly, 11, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx + sway - 4.5, ly + 4, 9, 4.5);
    };

    drawLantern(-50, -16);
    drawLantern(50, -16);

    // 5. 🐱 Gambler Pirate Cat Captain NPC (Outlined & Shaded!)
    const catX = -24;
    const catY = -4;

    // Crimson Captain Coat with Gold Buttons & Epaulettes
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(catX - 9, catY - 22);
    ctx.lineTo(catX + 9, catY - 22);
    ctx.lineTo(catX + 12, catY - 1);
    ctx.lineTo(catX - 12, catY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold buttons & epaulettes
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(catX - 9, catY - 22, 3, 0, Math.PI * 2);
    ctx.arc(catX + 9, catY - 22, 3, 0, Math.PI * 2);
    ctx.arc(catX, catY - 15, 1.5, 0, Math.PI * 2);
    ctx.arc(catX, catY - 9, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Cat Head with crisp outline
    ctx.fillStyle = '#3f3f46';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(catX, catY - 29, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cat Ears
    ctx.beginPath();
    ctx.moveTo(catX - 9, catY - 35); ctx.lineTo(catX - 4, catY - 44); ctx.lineTo(catX + 1, catY - 37);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(catX + 3, catY - 37); ctx.lineTo(catX + 8, catY - 44); ctx.lineTo(catX + 11, catY - 35);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Eye Patch (Left) & Gleaming Gold Eye (Right)
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(catX - 11, catY - 32); ctx.lineTo(catX + 4, catY - 26);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(catX - 4, catY - 29, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(catX + 4.5, catY - 29, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(catX + 4.8, catY - 29, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(catX + 3.8, catY - 30, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Snout & Confident Smirk
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(catX, catY - 25, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(catX + 1, catY - 23, 3, 0.1, 1.4);
    ctx.stroke();

    // Ornate Pirate Captain Tricorn Hat + Golden Plume
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(catX + 9, catY - 45);
    ctx.quadraticCurveTo(catX + 20, catY - 58, catX + 15, catY - 62);
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(catX - 17, catY - 37);
    ctx.lineTo(catX + 17, catY - 37);
    ctx.lineTo(catX + 13, catY - 48);
    ctx.quadraticCurveTo(catX, catY - 52, catX - 13, catY - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Draw Particles
    this.lanternParticles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.font = `${p.size * 2}px Arial`;
      ctx.fillText(p.symbol, p.x - this.pos.x, p.y - this.pos.y);
      ctx.restore();
    });

    // 7. Interactive UI Badge when Player is Near
    if (this.isPlayerNear) {
      const badgeY = -90 + Math.sin(this.animTime * 6) * 4;

      ctx.font = 'bold 12px "Pretendard", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      const label = '🎲 [G] 도박판 벌이기';
      const tw = ctx.measureText(label).width;

      // Glowing Badge Background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(- (tw + 26) / 2, badgeY - 14, tw + 26, 26, 13);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pulsing Indicator Dot
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(- (tw / 2) - 4, badgeY - 1, 4, 0, Math.PI * 2);
      ctx.fill();

      // Text
      ctx.fillStyle = '#fef08a';
      ctx.fillText(label, 4, badgeY + 3);
    }

    ctx.restore();
  }
}
