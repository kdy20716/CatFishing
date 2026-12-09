/**
 * Cat Character & Boat Rendering & Animation Entity
 */
import { Vector2 } from '../engine/Vector.js?v=5.0.0';
import { renderCatBoat, renderCatBody, renderCatHat, renderCatRod } from './CatBoatRenderer.js?v=8.5.0';

export class Cat {
  constructor(economy) {
    this.economy = economy;
    this.pos = new Vector2(240, 0); // World coordinates at Dock Pier
    this.state = 'IDLE'; // 'IDLE', 'CHARGE', 'CAST', 'WAITING', 'NIBBLE', 'REELING', 'CATCH'
    
    // Animation timers
    this.animTime = 0;
    this.blinkTimer = 2.0;
    this.isBlinking = false;
    this.celebrateTimer = 0;
    this.exclamationTimer = 0;
    this.saveTimer = 0;

    // 🎭 Radial Mood Emote System
    this.currentEmote = null; // 'joy', 'sad', 'angry', 'excited', 'tease'
    this.emoteTimer = 0;
    this.emoteIcon = '';
    this.emoteLabel = '';
    this.emoteParticles = [];
    
    // Facing direction: 1 (right) or -1 (left)
    this.facing = 1;

    // Water bobbing
    this.waterY = 0;
    this.bobOffset = 0;
    this.bobAngle = 0;

    // Movement speed
    this.velX = 0;

    // Load persisted position
    this.loadPosition();

    // Auto-save on page unload/refresh
    window.addEventListener('beforeunload', () => {
      this.savePosition();
    });
  }

  loadPosition() {
    try {
      const saved = localStorage.getItem('cozy_cat_player_pos_v1');
      if (saved) {
        const data = JSON.parse(saved);
        if (typeof data.x === 'number' && !isNaN(data.x)) {
          // Clamp to valid zone
          const currentBoat = this.economy ? this.economy.getCurrentBoat() : null;
          const maxX = currentBoat ? (currentBoat.maxTravelX || 2000) : 2000;
          this.pos.x = Math.max(230, Math.min(maxX, data.x));
        }
        if (data.facing === 1 || data.facing === -1) {
          this.facing = data.facing;
        }
      }
    } catch (e) {
      console.warn("Failed to load cat position:", e);
    }
  }

  savePosition() {
    try {
      const data = {
        x: this.pos.x,
        facing: this.facing
      };
      localStorage.setItem('cozy_cat_player_pos_v1', JSON.stringify(data));
    } catch (e) {}
  }

  update(dt, waterSurfaceY, boatInputAxis = 0) {
    this.animTime += dt;
    this.waterY = waterSurfaceY;

    // Boat movement
    const prevX = this.pos.x;
    const currentBoat = this.economy.getCurrentBoat();
    const speed = currentBoat.speed;
    const targetVelX = boatInputAxis * speed;
    this.velX += (targetVelX - this.velX) * 0.1;
    this.pos.x += this.velX * dt;

    // Periodic position save
    this.saveTimer += dt;
    if (this.saveTimer >= 1.5) {
      this.saveTimer = 0;
      this.savePosition();
    }

    // Clamp boat position to allowed zone (minX is right beside the wooden dock pier)
    const minX = 230;
    const maxX = currentBoat.maxTravelX || 2000;
    this.pos.x = Math.max(minX, Math.min(maxX, this.pos.x));
    this.deltaX = this.pos.x - prevX;

    if (boatInputAxis !== 0) {
      this.facing = boatInputAxis > 0 ? 1 : -1;
    }

    // Gentle wave floating physics
    const waveFreq = 1.8;
    let extraBob = 0;    // 🎭 Emote-specific body bobs & wobbles
    if (this.currentEmote === 'joy' && this.emoteTimer > 0) {
      extraBob = Math.sin(this.animTime * 14) * 6; // Happy hopping!
    } else if ((this.currentEmote === 'clap' || this.currentEmote === 'excited') && this.emoteTimer > 0) {
      extraBob = Math.abs(Math.sin(this.animTime * 16)) * 4; // Rhythmic clapping bounce!
    } else if (this.currentEmote === 'sad' && this.emoteTimer > 0) {
      extraBob = 3; // Slouching down
    }

    this.bobOffset = Math.sin(this.animTime * waveFreq + this.pos.x * 0.01) * 4 + extraBob;
    this.bobAngle = Math.cos(this.animTime * waveFreq + this.pos.x * 0.01) * 0.04;
    this.pos.y = this.waterY + this.bobOffset;

    // Eye blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = true;
      if (this.blinkTimer <= -0.15) {
        this.isBlinking = false;
        this.blinkTimer = 2.5 + Math.random() * 3.0;
      }
    }

    // State timers
    if (this.celebrateTimer > 0) {
      this.celebrateTimer -= dt;
      if (this.celebrateTimer <= 0) {
        this.state = 'IDLE';
      }
    }

    if (this.exclamationTimer > 0) {
      this.exclamationTimer -= dt;
    }

    // 🎭 Update Emote Timer & Particles
    if (this.emoteTimer > 0) {
      this.emoteTimer -= dt;
      if (this.emoteTimer <= 0) {
        this.currentEmote = null;
      }

      // Continuous particle emissions
      if (Math.random() < 0.35) {
        if (this.currentEmote === 'joy') {
          this.emoteParticles.push({
            x: (Math.random() - 0.5) * 35,
            y: -50 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 25,
            vy: -20 - Math.random() * 25,
            symbol: Math.random() > 0.4 ? '✨' : '💛',
            size: 14 + Math.random() * 6,
            alpha: 1.0,
            fadeSpeed: 1.2
          });
        } else if (this.currentEmote === 'sad') {
          this.emoteParticles.push({
            x: (Math.random() - 0.5) * 20 + 8 * this.facing,
            y: -30,
            vx: (Math.random() - 0.5) * 15,
            vy: 25 + Math.random() * 35,
            symbol: Math.random() > 0.5 ? '💧' : '🫧',
            size: 14 + Math.random() * 4,
            alpha: 1.0,
            fadeSpeed: 1.4
          });
        } else if (this.currentEmote === 'angry') {
          this.emoteParticles.push({
            x: (Math.random() - 0.5) * 30,
            y: -55 - Math.random() * 15,
            vx: (Math.random() - 0.5) * 20,
            vy: -25 - Math.random() * 25,
            symbol: Math.random() > 0.4 ? '💢' : '💨',
            size: 15 + Math.random() * 6,
            alpha: 1.0,
            fadeSpeed: 1.5
          });
        } else if (this.currentEmote === 'clap' || this.currentEmote === 'excited') {
          this.emoteParticles.push({
            x: (Math.random() - 0.5) * 35,
            y: -45 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 30,
            vy: -25 - Math.random() * 30,
            symbol: ['👏', '✨', '🎵', '🌟'][Math.floor(Math.random() * 4)],
            size: 15 + Math.random() * 6,
            alpha: 1.0,
            fadeSpeed: 1.1
          });
        } else if (this.currentEmote === 'tease') {
          this.emoteParticles.push({
            x: (Math.random() - 0.5) * 30,
            y: -45 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 25,
            vy: -15 - Math.random() * 25,
            symbol: Math.random() > 0.4 ? '🐾' : '💖',
            size: 14 + Math.random() * 6,
            alpha: 1.0,
            fadeSpeed: 1.2
          });
        }
      }
    }

    // Update emote particles
    for (let i = this.emoteParticles.length - 1; i >= 0; i--) {
      const p = this.emoteParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= dt * (p.fadeSpeed || 1.2);
      if (p.alpha <= 0) this.emoteParticles.splice(i, 1);
    }
  }

  triggerEmote(emoteId) {
    this.currentEmote = emoteId;
    this.emoteTimer = 4.0;

    const emoteMap = {
      joy: { icon: '😊', label: '기쁨' },
      clap: { icon: '👏', label: '박수' },
      excited: { icon: '👏', label: '박수' },
      tease: { icon: '😜', label: '조롱' },
      sad: { icon: '😭', label: '슬픔' },
      angry: { icon: '😡', label: '분노' }
    };

    const info = emoteMap[emoteId] || { icon: '🐾', label: '이모션' };
    this.emoteIcon = info.icon;
    this.emoteLabel = info.label;

    // Burst initial particles
    for (let i = 0; i < 5; i++) {
      this.emoteParticles.push({
        x: (Math.random() - 0.5) * 30,
        y: -45 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 45,
        vy: -25 - Math.random() * 35,
        symbol: info.icon,
        size: 16 + Math.random() * 6,
        alpha: 1.0,
        fadeSpeed: 1.0
      });
    }
  }

  triggerNibble() {
    this.exclamationTimer = 1.2;
    this.state = 'NIBBLE';
  }

  triggerCatch() {
    this.celebrateTimer = 2.2;
    this.state = 'CATCH';
  }

  getRodTipPos() {
    // Returns world coordinate where the fishing line starts from rod tip
    const rodLength = 48;
    let angle = -Math.PI / 4; // 45 deg upwards to the right

    if (this.state === 'CHARGE') {
      angle = -Math.PI * 0.65; // Pulled back
    } else if (this.state === 'CAST') {
      angle = -Math.PI * 0.15; // Whipped forward
    } else if (this.state === 'REELING') {
      angle = -Math.PI / 3 + Math.sin(this.animTime * 15) * 0.08; // Straining
    }

    const catHandX = this.pos.x + 14 * this.facing;
    const catHandY = this.pos.y - 20;

    const tipX = catHandX + Math.cos(angle) * rodLength * this.facing;
    const tipY = catHandY + Math.sin(angle) * rodLength;

    return new Vector2(tipX, tipY);
  }

  draw(ctx, customName = null) {
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(this.bobAngle);

    // Draw Boat first (under cat)
    this.drawBoat(ctx);

    // Draw Cat
    this.drawCatBody(ctx);

    // Draw Hat
    this.drawHat(ctx);

    // Draw Fishing Rod in hands
    this.drawFishingRod(ctx);

    // Draw Exclamation / Emotion Popups
    this.drawEmotions(ctx);

    ctx.restore();

    // Draw Player Name Tag above Cat
    if (customName) {
      this.drawNameTag(ctx, customName);
    }
  }

  drawNameTag(ctx, name) {
    if (!name) return;
    ctx.save();
    const tagX = this.pos.x;
    const tagY = this.pos.y - 65;

    ctx.font = 'bold 12px "Pretendard", "Gaegu", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textWidth = ctx.measureText(name).width;
    const tagWidth = textWidth + 22;
    const tagHeight = 20;

    // Background Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;

    // Background Pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(tagX - tagWidth / 2, tagY - tagHeight / 2, tagWidth, tagHeight, 10);
    ctx.fill();

    // Reset shadow for crisp border
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Online Green / Gold Dot
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(tagX - textWidth / 2 - 2, tagY, 3, 0, Math.PI * 2);
    ctx.fill();

    // Text
    ctx.fillStyle = '#1e293b';
    ctx.fillText(name, tagX + 4, tagY + 0.5);

    ctx.restore();
  }

  drawBoat(ctx) {
    renderCatBoat(this, ctx);
  }

  drawCatBody(ctx) {
    renderCatBody(this, ctx);
  }

  drawHat(ctx) {
    renderCatHat(this, ctx);
  }

  drawFishingRod(ctx) {
    renderCatRod(this, ctx);
  }

  drawEmotions(ctx) {
    // 1. Exclamation `!` on nibble
    if (this.exclamationTimer > 0) {
      ctx.save();
      ctx.translate(0, -70);
      const scale = Math.min(1.2, (1.2 - this.exclamationTimer) * 5);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#ff0054';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('❗', 0, 0);
      ctx.restore();
    }

    // 2. Sparkles on Catch
    if (this.celebrateTimer > 0) {
      ctx.save();
      const sparkleCount = 6;
      for (let i = 0; i < sparkleCount; i++) {
        const ang = (i / sparkleCount) * Math.PI * 2 + this.animTime * 2;
        const rad = 40 + Math.sin(this.animTime * 6 + i) * 10;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad - 35;

        ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#06d6a0';
        ctx.beginPath();
        ctx.arc(sx, sy, 3 + Math.sin(this.animTime * 8 + i) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // "냐앙~!" Speech bubble
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-30, -85, 60, 26, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d90429';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('냐앙~! 🐟', 0, -68);
      ctx.restore();
    }

    // 3. 🎭 Active Mood Emote Floating Badge & Particles
    if (this.emoteTimer > 0 && this.emoteIcon) {
      ctx.save();
      const floatY = -85 + Math.sin(this.animTime * 4) * 3;
      const alpha = Math.min(1.0, this.emoteTimer * 2.0);
      ctx.globalAlpha = alpha;

      // Floating Emote Bubble Card
      const badgeWidth = 60;
      const badgeHeight = 28;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.4)';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.roundRect(-badgeWidth / 2, floatY - badgeHeight / 2, badgeWidth, badgeHeight, 14);
      ctx.fill();
      ctx.stroke();

      // Tail triangle pointing to cat
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-4, floatY + badgeHeight / 2);
      ctx.lineTo(4, floatY + badgeHeight / 2);
      ctx.lineTo(0, floatY + badgeHeight / 2 + 5);
      ctx.closePath();
      ctx.fill();

      // Emoji & Label Text
      ctx.shadowColor = 'transparent';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.emoteIcon, -12, floatY);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px "Pretendard", "Segoe UI", sans-serif';
      ctx.fillText(this.emoteLabel, 12, floatY);

      ctx.restore();
    }

    // 4. Draw Emote Floating Particles
    if (this.emoteParticles && this.emoteParticles.length > 0) {
      ctx.save();
      this.emoteParticles.forEach(p => {
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = `${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.symbol, p.x, p.y);
      });
      ctx.restore();
    }
  }
}
