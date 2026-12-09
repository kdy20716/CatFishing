/**
 * Dynamic Environment, Sky, Day/Sunset/Night Cycles, Ocean Shaders, Caustics,
 * Parallax Coastal Horizon, Seasonal Particles, Cozy Pier & Seabed
 */

export class Environment {
  constructor() {
    this.timeOfDay = 'day'; // 'day', 'sunset', 'night'
    this.timeProgress = 0.0; // 0.0 to 1.0 (4 quadrants: 0~0.25 아침, 0.25~0.5 점심, 0.5~0.75 노을, 0.75~1.0 새벽)
    this.cycleSpeed = 1.0 / 720; // 12 minutes full cycle

    // Season system (120 minutes full annual cycle: 30 minutes per season)
    this.seasonProgress = 0.0; // 0~1 maps to spring→summer→autumn→winter
    this.season = 'spring';
    this.seasonSpeed = 1.0 / 7200;

    this.isGuestMode = false;

    this.waterSurfaceY = 0;
    this.animTime = 0;
    this.saveTimer = 0;

    // Ambient Particles & Living Scenery
    this.bubbles = [];
    this.plankton = [];
    this.shootingStars = [];
    this.clouds = [];
    this.smokeParticles = [];
    this.stars = [];
    this.birds = [];
    this.seasonParticles = [];

    // Load persisted time progress
    this.loadTimeState();

    this.initClouds();
    this.initPlankton();
    this.initStars();
    this.initBirds();
    this.initSeasonParticles();

    window.addEventListener('beforeunload', () => {
      this.saveTimeState();
    });
  }

  loadTimeState() {
    try {
      const saved = localStorage.getItem('cozy_cat_environment_time_v1');
      if (saved) {
        const data = JSON.parse(saved);
        if (typeof data.timeProgress === 'number' && !isNaN(data.timeProgress)) {
          this.timeProgress = Math.max(0, Math.min(1, data.timeProgress));
          if (this.timeProgress < 0.38) this.timeOfDay = 'day';
          else if (this.timeProgress < 0.65) this.timeOfDay = 'sunset';
          else this.timeOfDay = 'night';
        }
        if (typeof data.seasonProgress === 'number' && !isNaN(data.seasonProgress)) {
          this.seasonProgress = Math.max(0, Math.min(1, data.seasonProgress));
          this._updateSeason();
        }
      }
    } catch (e) {
      console.warn('Failed to load environment time state:', e);
    }
  }

  saveTimeState() {
    try {
      const data = {
        timeProgress: this.timeProgress,
        timeOfDay: this.timeOfDay,
        seasonProgress: this.seasonProgress,
        season: this.season
      };
      localStorage.setItem('cozy_cat_environment_time_v1', JSON.stringify(data));
    } catch (e) {}
  }

  /** Sync environment time, day/night cycle, and season from multiplayer room host */
  syncEnvironmentState(data, soundEngine = null) {
    if (!data) return;

    if (typeof data.timeProgress === 'number' && !isNaN(data.timeProgress)) {
      const targetProgress = (data.timeProgress >= 0 && data.timeProgress <= 1)
        ? data.timeProgress
        : ((data.timeProgress % 1.0) + 1.0) % 1.0;
      if (this.isGuestMode) {
        this.timeProgress = targetProgress;
      } else {
        const diff = Math.abs(this.timeProgress - targetProgress);
        if (diff > 0.08 && diff < 0.92) {
          this.timeProgress = targetProgress;
        } else {
          this.timeProgress += (targetProgress - this.timeProgress) * 0.25;
        }
        this.timeProgress = (this.timeProgress + 1.0) % 1.0;
      }

      if (data.timeOfDay) {
        this.timeOfDay = data.timeOfDay;
      } else {
        if (this.timeProgress < 0.38) this.timeOfDay = 'day';
        else if (this.timeProgress < 0.65) this.timeOfDay = 'sunset';
        else this.timeOfDay = 'night';
      }
    }

    if (data.timeOfDay && data.timeOfDay !== this.timeOfDay) {
      this.timeOfDay = data.timeOfDay;
    }

    if (typeof data.seasonProgress === 'number' && !isNaN(data.seasonProgress)) {
      this.seasonProgress = (data.seasonProgress + 1.0) % 1.0;
      this._updateSeason();
    }

    if (data.season && data.season !== this.season) {
      this.season = data.season;
    }

    if (soundEngine && typeof soundEngine.setTimeOfDay === 'function') {
      soundEngine.setTimeOfDay(this.timeOfDay);
    }
  }

  _updateSeason() {
    if (this.seasonProgress < 0.25) this.season = 'spring';
    else if (this.seasonProgress < 0.5) this.season = 'summer';
    else if (this.seasonProgress < 0.75) this.season = 'autumn';
    else this.season = 'winter';
  }

  getSeasonInfo() {
    const icons = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };
    const labels = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
    const colors = { spring: '#34d399', summer: '#fb923c', autumn: '#d97706', winter: '#60a5fa' };
    return {
      season: this.season,
      icon: icons[this.season] || '🌸',
      label: labels[this.season] || '봄',
      color: colors[this.season] || '#34d399',
      progress: this.seasonProgress
    };
  }

  initClouds() {
    this.clouds = [];
    for (let i = 0; i < 65; i++) {
      const w = 110 + Math.random() * 170;
      const h = 32 + Math.random() * 28;
      // Pre-generate organic cumulus puffs per cloud for zero-allocation smooth rendering
      const puffs = [];
      const count = 4 + Math.floor(Math.random() * 3);
      for (let p = 0; p < count; p++) {
        const u = p / (count - 1);
        const arch = Math.sin(u * Math.PI);
        puffs.push({
          ox: (u - 0.5) * w * 0.72,
          oy: -arch * h * 0.42 + (Math.random() - 0.5) * 6,
          r: h * (0.45 + arch * 0.42 + Math.random() * 0.14)
        });
      }
      this.clouds.push({
        x: -900 + Math.random() * 33000,
        y: -155 - Math.random() * 175,
        speed: 6 + Math.random() * 14,
        width: w,
        height: h,
        depth: 0.45 + Math.random() * 0.55,
        puffs
      });
    }
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 180; i++) {
      this.stars.push({
        x: -1200 + Math.random() * 34000,
        y: -440 + Math.random() * 370,
        size: 0.9 + Math.random() * 1.9,
        twinkleSpeed: 1.4 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
        isCross: Math.random() < 0.18
      });
    }
  }

  initBirds() {
    this.birds = [];
    for (let i = 0; i < 28; i++) {
      this.birds.push({
        x: -400 + Math.random() * 32000,
        y: -140 - Math.random() * 150,
        speed: 22 + Math.random() * 20,
        size: 5 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        flapSpeed: 4.5 + Math.random() * 2.5
      });
    }
  }

  initSeasonParticles() {
    this.seasonParticles = [];
    for (let i = 0; i < 120; i++) {
      this.seasonParticles.push({
        x: -600 + Math.random() * 32600,
        y: -360 + Math.random() * 360,
        vx: -14 - Math.random() * 18,
        vy: 14 + Math.random() * 18,
        size: 2.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.5,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  initPlankton() {
    this.plankton = [];
    for (let i = 0; i < 420; i++) {
      this.plankton.push({
        x: -800 + Math.random() * 32800,
        y: 50 + Math.random() * 15200,
        size: 1.3 + Math.random() * 2.8,
        alpha: 0.3 + Math.random() * 0.6,
        pulseSpeed: 1 + Math.random() * 2.2,
        driftSpeedX: (Math.random() - 0.5) * 12,
        driftSpeedY: -4 - Math.random() * 16,
        hue: Math.random() < 0.5 ? 'cyan' : (Math.random() < 0.5 ? 'gold' : 'magenta')
      });
    }
  }

  getTimeInfo() {
    let phase, icon, color;
    if (this.timeProgress < 0.25) {
      phase = '아침'; icon = '☀️'; color = '#fbbf24'; this.timeOfDay = 'day';
    } else if (this.timeProgress < 0.50) {
      phase = '점심'; icon = '🌤️'; color = '#38bdf8'; this.timeOfDay = 'day';
    } else if (this.timeProgress < 0.75) {
      phase = '노을'; icon = '🌅'; color = '#f97316'; this.timeOfDay = 'sunset';
    } else {
      phase = '새벽'; icon = '🌙'; color = '#818cf8'; this.timeOfDay = 'night';
    }
    return {
      progress: this.timeProgress,
      timeOfDay: this.timeOfDay,
      phase,
      icon,
      color
    };
  }

  update(dt, soundEngine) {
    this.animTime += dt;

    this.timeProgress = (this.timeProgress + this.cycleSpeed * dt) % 1.0;
    if (this.timeProgress < 0.38) this.timeOfDay = 'day';
    else if (this.timeProgress < 0.65) this.timeOfDay = 'sunset';
    else this.timeOfDay = 'night';

    this.seasonProgress = (this.seasonProgress + this.seasonSpeed * dt) % 1.0;
    this._updateSeason();

    if (soundEngine) {
      soundEngine.setTimeOfDay(this.timeOfDay);
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 2.0) {
      this.saveTimer = 0;
      this.saveTimeState();
    }

    // Update Clouds
    this.clouds.forEach(c => {
      c.x += c.speed * dt;
      if (c.x > 32200) c.x = -900;
    });

    // Update Seabirds
    this.birds.forEach(b => {
      b.x += b.speed * dt;
      b.y += Math.sin(this.animTime * 1.4 + b.phase) * 4 * dt;
      if (b.x > 32000) b.x = -600;
    });

    // Update Seasonal Sky Particles
    this.seasonParticles.forEach(sp => {
      sp.x += (sp.vx + Math.sin(this.animTime * 1.8 + sp.phase) * 14) * dt;
      sp.y += sp.vy * dt;
      sp.rot += sp.vrot * dt;
      if (sp.y > this.waterSurfaceY - 4) {
        sp.y = -340 - Math.random() * 60;
      }
      if (sp.x < -800) sp.x = 32000;
    });

    // Update Plankton & Deep Bioluminescent Dust
    this.plankton.forEach(p => {
      p.x += p.driftSpeedX * dt;
      p.y += p.driftSpeedY * dt;
      if (p.y < 30) p.y = 15200;
      if (p.x < -800) p.x = 32000;
      if (p.x > 32000) p.x = -800;
    });

    // Spawn Bubbles
    if (Math.random() < 0.78) {
      const bubbleCount = 1 + Math.floor(Math.random() * 3);
      for (let k = 0; k < bubbleCount; k++) {
        this.bubbles.push({
          x: -600 + Math.random() * 32600,
          y: 120 + Math.random() * 15000,
          size: 1.8 + Math.random() * 4.2,
          vy: -38 - Math.random() * 58,
          vx: (Math.random() - 0.5) * 12,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.x += (b.vx + Math.sin(this.animTime * 3.5 + b.phase) * 8) * dt;
      b.y += b.vy * dt;
      if (b.y <= this.waterSurfaceY) {
        this.bubbles.splice(i, 1);
      }
    }

    // Shooting Stars at night
    if (this.timeOfDay === 'night' && Math.random() < 0.025) {
      this.shootingStars.push({
        x: Math.random() * 31000,
        y: -360 - Math.random() * 80,
        vx: 420 + Math.random() * 260,
        vy: 190 + Math.random() * 120,
        life: 0.9
      });
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.shootingStars.splice(i, 1);
      }
    }

    // Cabin Chimney Smoke Puff Generation
    if (Math.random() < 0.22) {
      this.smokeParticles.push({
        x: 88 + (Math.random() - 0.5) * 6,
        y: -214,
        vx: 11 + Math.random() * 9,
        vy: -20 - Math.random() * 16,
        size: 5.5 + Math.random() * 4.5,
        alpha: 0.5,
        maxLife: 2.6,
        life: 2.6
      });
    }

    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const sp = this.smokeParticles[i];
      sp.x += (sp.vx + Math.sin(this.animTime * 2 + sp.y * 0.04) * 6) * dt;
      sp.y += sp.vy * dt;
      sp.size += dt * 6.5;
      sp.life -= dt;
      sp.alpha = Math.max(0, (sp.life / sp.maxLife) * 0.45);
      if (sp.life <= 0) {
        this.smokeParticles.splice(i, 1);
      }
    }
  }

  drawSky(ctx, bounds) {
    const skyTop = bounds.top - 120;
    const skyBottom = this.waterSurfaceY;
    const viewW = bounds.right - bounds.left + 400;

    // 1. Rich Multi-Stop Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, skyTop, 0, skyBottom);

    if (this.timeOfDay === 'day') {
      if (this.season === 'winter') {
        skyGrad.addColorStop(0, '#5a9bd5');
        skyGrad.addColorStop(0.5, '#a8d5f2');
        skyGrad.addColorStop(0.85, '#e2eff8');
        skyGrad.addColorStop(1, '#fff3e6');
      } else if (this.season === 'autumn') {
        skyGrad.addColorStop(0, '#4f8fc0');
        skyGrad.addColorStop(0.52, '#9cd0ec');
        skyGrad.addColorStop(0.82, '#fbe0c4');
        skyGrad.addColorStop(1, '#ffd2a6');
      } else {
        skyGrad.addColorStop(0, '#4ea8de');
        skyGrad.addColorStop(0.45, '#90d5f5');
        skyGrad.addColorStop(0.8, '#d8f3fc');
        skyGrad.addColorStop(1, '#ffe5d9');
      }
    } else if (this.timeOfDay === 'sunset') {
      skyGrad.addColorStop(0, '#2d2a5a');
      skyGrad.addColorStop(0.32, '#8b4a6f');
      skyGrad.addColorStop(0.65, '#e07a5f');
      skyGrad.addColorStop(0.88, '#f4a261');
      skyGrad.addColorStop(1, '#ffd97d');
    } else {
      skyGrad.addColorStop(0, '#020617');
      skyGrad.addColorStop(0.45, '#0b1830');
      skyGrad.addColorStop(0.82, '#162847');
      skyGrad.addColorStop(1, '#233b60');
    }

    ctx.fillStyle = skyGrad;
    ctx.fillRect(bounds.left - 200, skyTop, viewW, skyBottom - skyTop + 50);

    ctx.save();

    // 2. Celestial Bodies (Sun / Moon / Stars / Aurora)
    // Keep sun/moon gently following camera with subtle parallax so it stays scenic across the ocean!
    const camCenterX = (bounds.left + bounds.right) * 0.5;
    const celestialX = camCenterX + 180 - camCenterX * 0.04;

    if (this.timeOfDay === 'day') {
      const sunY = -225;
      // Wide atmospheric warm bloom
      const outerBloom = ctx.createRadialGradient(celestialX, sunY, 15, celestialX, sunY, 240);
      outerBloom.addColorStop(0, 'rgba(255, 248, 210, 0.55)');
      outerBloom.addColorStop(0.4, 'rgba(255, 236, 179, 0.22)');
      outerBloom.addColorStop(1, 'rgba(255, 236, 179, 0)');
      ctx.fillStyle = outerBloom;
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 240, 0, Math.PI * 2);
      ctx.fill();

      // Inner crisp solar disc
      const sunDisc = ctx.createRadialGradient(celestialX, sunY, 4, celestialX, sunY, 34);
      sunDisc.addColorStop(0, '#ffffff');
      sunDisc.addColorStop(0.65, '#fff3b0');
      sunDisc.addColorStop(1, 'rgba(255, 230, 128, 0)');
      ctx.fillStyle = sunDisc;
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 34, 0, Math.PI * 2);
      ctx.fill();

    } else if (this.timeOfDay === 'sunset') {
      const sunY = -36;
      // Wide horizon golden glow band
      const horizonGlow = ctx.createRadialGradient(celestialX, sunY, 20, celestialX, sunY, 340);
      horizonGlow.addColorStop(0, 'rgba(255, 214, 102, 0.85)');
      horizonGlow.addColorStop(0.35, 'rgba(255, 145, 77, 0.42)');
      horizonGlow.addColorStop(0.75, 'rgba(224, 122, 95, 0.14)');
      horizonGlow.addColorStop(1, 'rgba(224, 122, 95, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 340, 0, Math.PI * 2);
      ctx.fill();

      // Blazing setting sun
      const sunCore = ctx.createRadialGradient(celestialX, sunY, 5, celestialX, sunY, 42);
      sunCore.addColorStop(0, '#fff8d6');
      sunCore.addColorStop(0.65, '#ffbe0b');
      sunCore.addColorStop(1, 'rgba(255, 150, 0, 0)');
      ctx.fillStyle = sunCore;
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 42, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // Twinkling Starfield
      this.stars.forEach(s => {
        if (s.x >= bounds.left - 60 && s.x <= bounds.right + 60) {
          const twinkle = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(this.animTime * s.twinkleSpeed + s.phase));
          ctx.fillStyle = `rgba(241, 245, 255, ${twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          if (s.isCross && twinkle > 0.65) {
            ctx.strokeStyle = `rgba(224, 242, 254, ${twinkle * 0.65})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(s.x - 4.5, s.y); ctx.lineTo(s.x + 4.5, s.y);
            ctx.moveTo(s.x, s.y - 4.5); ctx.lineTo(s.x, s.y + 4.5);
            ctx.stroke();
          }
        }
      });

      // Multi-Ribbon Shimmering Aurora Borealis
      ctx.save();
      for (let layer = 0; layer < 2; layer++) {
        const yOff = layer === 0 ? -245 : -205;
        const auroraGrad = ctx.createLinearGradient(bounds.left, yOff - 50, bounds.right, yOff + 60);
        auroraGrad.addColorStop(0, 'rgba(6, 214, 160, 0)');
        auroraGrad.addColorStop(0.28, layer === 0 ? 'rgba(6, 214, 160, 0.22)' : 'rgba(56, 189, 248, 0.16)');
        auroraGrad.addColorStop(0.62, layer === 0 ? 'rgba(72, 202, 228, 0.18)' : 'rgba(168, 85, 247, 0.16)');
        auroraGrad.addColorStop(1, 'rgba(114, 9, 183, 0)');
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        ctx.moveTo(bounds.left - 40, yOff + 40);
        for (let x = bounds.left - 40; x <= bounds.right + 40; x += 70) {
          const ay = yOff + Math.sin(this.animTime * (0.65 + layer * 0.25) + x * 0.0045 + layer) * 32;
          ctx.lineTo(x, ay);
        }
        ctx.lineTo(bounds.right + 40, yOff + 95);
        ctx.lineTo(bounds.left - 40, yOff + 95);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Luminous Crescent Moon with Soft Halo
      const moonY = -235;
      const moonHalo = ctx.createRadialGradient(celestialX, moonY, 10, celestialX, moonY, 130);
      moonHalo.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
      moonHalo.addColorStop(0.45, 'rgba(147, 197, 253, 0.14)');
      moonHalo.addColorStop(1, 'rgba(147, 197, 253, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(celestialX, moonY, 130, 0, Math.PI * 2);
      ctx.fill();

      // Proper crescent shape using path arcs (no ugly background-colored circle overlay!)
      ctx.save();
      ctx.translate(celestialX, moonY);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, 0, 23, Math.PI * 0.22, Math.PI * 1.78, false);
      ctx.quadraticCurveTo(-5, 0, Math.cos(Math.PI * 0.22) * 23, Math.sin(Math.PI * 0.22) * 23);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Shooting Stars with Glowing Tails
      this.shootingStars.forEach(s => {
        const sGrad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.09, s.y - s.vy * 0.09);
        sGrad.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
        sGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = sGrad;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09);
        ctx.stroke();
      });
    }

    // 3. Puffy Layered Cumulus Clouds (with sunlit top & soft shadowed underside!)
    this.clouds.forEach(c => {
      if (c.x + c.width < bounds.left - 120 || c.x - c.width > bounds.right + 120) return;

      const topCol = this.timeOfDay === 'night'
        ? 'rgba(71, 85, 105, 0.32)'
        : this.timeOfDay === 'sunset'
        ? 'rgba(255, 232, 204, 0.85)'
        : 'rgba(255, 255, 255, 0.92)';
      const botCol = this.timeOfDay === 'night'
        ? 'rgba(15, 23, 42, 0.42)'
        : this.timeOfDay === 'sunset'
        ? 'rgba(217, 119, 118, 0.65)'
        : 'rgba(191, 219, 254, 0.72)';

      // Soft underside shadow pass
      ctx.fillStyle = botCol;
      ctx.beginPath();
      c.puffs.forEach(p => {
        ctx.moveTo(c.x + p.ox + p.r, c.y + p.oy + 5);
        ctx.arc(c.x + p.ox, c.y + p.oy + 5, p.r, 0, Math.PI * 2);
      });
      ctx.fill();

      // Bright sunlit puffy body pass
      ctx.fillStyle = topCol;
      ctx.beginPath();
      c.puffs.forEach(p => {
        ctx.moveTo(c.x + p.ox + p.r, c.y + p.oy);
        ctx.arc(c.x + p.ox, c.y + p.oy, p.r * 0.96, 0, Math.PI * 2);
      });
      ctx.fill();
    });

    // 4. Distant Soaring Seabirds (Day & Sunset)
    if (this.timeOfDay !== 'night') {
      ctx.strokeStyle = this.timeOfDay === 'sunset' ? 'rgba(74, 37, 69, 0.55)' : 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      this.birds.forEach(b => {
        if (b.x < bounds.left - 40 || b.x > bounds.right + 40) return;
        const flap = Math.sin(this.animTime * b.flapSpeed + b.phase) * b.size * 0.55;
        ctx.beginPath();
        ctx.moveTo(b.x - b.size, b.y - flap);
        ctx.quadraticCurveTo(b.x - b.size * 0.4, b.y - b.size * 0.45, b.x, b.y);
        ctx.quadraticCurveTo(b.x + b.size * 0.4, b.y - b.size * 0.45, b.x + b.size, b.y - flap);
        ctx.stroke();
      });
    }

    // 5. Multi-Layer Parallax Coastal Mountains, Islands & Distant Lighthouse
    const drawHorizonLayer = (freq, amp, baseH, color, phaseOffset) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(bounds.left - 120, this.waterSurfaceY + 4);
      const startX = Math.floor((bounds.left - 120) / 40) * 40;
      for (let x = startX; x <= bounds.right + 120; x += 40) {
        const h = baseH
          + Math.sin(x * freq + phaseOffset) * amp
          + Math.sin(x * freq * 2.3 + phaseOffset * 1.7) * (amp * 0.45);
        const y = this.waterSurfaceY - Math.max(0, h);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(bounds.right + 120, this.waterSurfaceY + 4);
      ctx.closePath();
      ctx.fill();
    };

    // Far misty mountain range
    const farCol = this.timeOfDay === 'night'
      ? 'rgba(15, 30, 56, 0.9)'
      : this.timeOfDay === 'sunset'
      ? 'rgba(131, 78, 108, 0.72)'
      : 'rgba(126, 179, 207, 0.55)';
    drawHorizonLayer(0.0014, 48, 52, farCol, 0.6);

    // Mid rolling coastal hills
    const midCol = this.timeOfDay === 'night'
      ? '#0d2137'
      : this.timeOfDay === 'sunset'
      ? '#7c4d52'
      : this.season === 'autumn'
      ? '#b07d4f'
      : this.season === 'winter'
      ? '#9db4c0'
      : '#6fa87a';
    drawHorizonLayer(0.0022, 34, 24, midCol, 2.2);

    // Charming Distant Coastal Lighthouse perched on a rocky headland (around x = 920)
    const lhX = 920;
    if (lhX >= bounds.left - 200 && lhX <= bounds.right + 200) {
      const hillH = Math.max(8, 24 + Math.sin(lhX * 0.0022 + 2.2) * 34 + Math.sin(lhX * 0.0022 * 2.3 + 2.2 * 1.7) * (34 * 0.45));
      const lhBaseY = this.waterSurfaceY - hillH + 4;
      // Small rocky headland mound directly anchoring the lighthouse to the water
      ctx.fillStyle = midCol;
      ctx.beginPath();
      ctx.moveTo(lhX - 42, this.waterSurfaceY + 4);
      ctx.quadraticCurveTo(lhX, lhBaseY - 12, lhX + 42, this.waterSurfaceY + 4);
      ctx.closePath();
      ctx.fill();
      // Rotating Lighthouse Beam at Sunset / Night
      if (this.timeOfDay !== 'day') {
        ctx.save();
        ctx.translate(lhX, lhBaseY - 46);
        const sweep = Math.sin(this.animTime * 0.9) * 0.35;
        ctx.rotate(sweep);
        const beamGrad = ctx.createLinearGradient(0, 0, -260, 0);
        beamGrad.addColorStop(0, 'rgba(255, 238, 150, 0.45)');
        beamGrad.addColorStop(1, 'rgba(255, 238, 150, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, -3); ctx.lineTo(-260, -38); ctx.lineTo(-260, 22); ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Lighthouse tower (red & white stripes)
      ctx.fillStyle = this.timeOfDay === 'night' ? '#cbd5e1' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(lhX - 8, lhBaseY);
      ctx.lineTo(lhX - 5, lhBaseY - 42);
      ctx.lineTo(lhX + 5, lhBaseY - 42);
      ctx.lineTo(lhX + 8, lhBaseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(lhX - 6.5, lhBaseY - 26, 13, 8);
      ctx.fillRect(lhX - 5.5, lhBaseY - 42, 11, 6);
      // Lantern room & red dome
      ctx.fillStyle = this.timeOfDay === 'day' ? '#fef08a' : '#fde047';
      ctx.fillRect(lhX - 4, lhBaseY - 49, 8, 7);
      ctx.fillStyle = '#c1121f';
      ctx.beginPath();
      ctx.arc(lhX, lhBaseY - 49, 5.5, Math.PI, 0);
      ctx.fill();
    }

    // 6. Seasonal Floating Particles (Sakura / Firefly Glints / Autumn Leaves / Snow)
    this.seasonParticles.forEach(sp => {
      if (sp.x < bounds.left - 30 || sp.x > bounds.right + 30) return;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      if (this.season === 'spring') {
        // Soft drifting pink sakura petal
        ctx.fillStyle = 'rgba(255, 192, 215, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, sp.size * 1.1, sp.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.season === 'autumn') {
        ctx.fillStyle = sp.phase > 3 ? 'rgba(234, 88, 12, 0.78)' : 'rgba(217, 119, 6, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, sp.size * 1.2, sp.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.season === 'winter') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.arc(0, 0, sp.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.timeOfDay === 'night') {
        // Summer night fireflies
        const glow = 0.35 + 0.55 * Math.sin(this.animTime * 4 + sp.phase);
        ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
        ctx.beginPath();
        ctx.arc(0, 0, sp.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    ctx.restore();
  }

  drawPierAndCabin(ctx, bounds, playerX = 9999) {
    if (bounds.left > 450 || bounds.right < -380) return;
    ctx.save();

    const isWarmLight = this.timeOfDay === 'night' || this.timeOfDay === 'sunset';

    // 1. Soft Chimney Smoke Puffs
    this.smokeParticles.forEach(sp => {
      const sGrad = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.size);
      sGrad.addColorStop(0, `rgba(241, 245, 249, ${sp.alpha})`);
      sGrad.addColorStop(1, 'rgba(241, 245, 249, 0)');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Wooden Pier Pilings with Underwater Reflections & Tide Moss
    const pilings = [-160, -100, -40, 20, 80, 140, 200, 235];
    pilings.forEach(px => {
      // Shimmering underwater piling reflection
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(px - 5, 4, 10, 52);

      // Main weathered timber post with cylindrical gradient
      const pGrad = ctx.createLinearGradient(px - 6, 0, px + 6, 0);
      pGrad.addColorStop(0, '#6b4423');
      pGrad.addColorStop(0.55, '#4a2810');
      pGrad.addColorStop(1, '#261408');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px - 6, -18, 12, 66);

      // Tide moss & waterline ripple ring
      ctx.fillStyle = '#2d6a4f';
      ctx.fillRect(px - 7, -5, 14, 11);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(px, 2, 10 + Math.sin(this.animTime * 2.5 + px) * 2, 2.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 3. Pier Wooden Deck (Warm Planks with Bevel Highlight)
    const deckGrad = ctx.createLinearGradient(0, -24, 0, -4);
    deckGrad.addColorStop(0, '#9c6644');
    deckGrad.addColorStop(0.45, '#7f4f24');
    deckGrad.addColorStop(1, '#4a2c16');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.roundRect(-260, -22, 512, 18, [4, 4, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Plank grooves
    ctx.strokeStyle = 'rgba(46, 25, 12, 0.55)';
    ctx.lineWidth = 1.2;
    for (let x = -246; x <= 240; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, -22);
      ctx.lineTo(x, -4);
      ctx.stroke();
    }

    // Mooring Bollard & Coiled Rope
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(236, -32, 9, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#e6ccb2';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(240.5, -24, 5, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Cozy Wooden Tackle Shop Cabin
    const cabinX = 20;
    const cabinY = -22;

    // Cabin Wall Body with warm wood gradient
    const wallGrad = ctx.createLinearGradient(cabinX - 110, cabinY - 140, cabinX + 90, cabinY);
    wallGrad.addColorStop(0, '#a47148');
    wallGrad.addColorStop(0.55, '#8b5a2b');
    wallGrad.addColorStop(1, '#6f4518');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(cabinX - 110, cabinY - 140, 200, 140);
    ctx.strokeStyle = '#3d2210';
    ctx.lineWidth = 3;
    ctx.strokeRect(cabinX - 110, cabinY - 140, 200, 140);

    // Timber Wall Planks
    ctx.strokeStyle = 'rgba(61, 34, 16, 0.38)';
    ctx.lineWidth = 1.3;
    for (let y = cabinY - 124; y <= cabinY - 10; y += 16) {
      ctx.beginPath();
      ctx.moveTo(cabinX - 110, y);
      ctx.lineTo(cabinX + 90, y);
      ctx.stroke();
    }

    // Arched Wooden Door with Brass Knob
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.roundRect(cabinX - 95, cabinY - 95, 46, 95, [8, 8, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cabinX - 58, cabinY - 46, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Warm Glowing Window + Ambient Spill Glow!
    const winCx = cabinX + 2.5;
    const winCy = cabinY - 75;
    const winSpill = ctx.createRadialGradient(winCx, winCy, 12, winCx, winCy, isWarmLight ? 115 : 65);
    winSpill.addColorStop(0, isWarmLight ? 'rgba(255, 209, 102, 0.48)' : 'rgba(255, 238, 150, 0.22)');
    winSpill.addColorStop(1, 'rgba(255, 190, 11, 0)');
    ctx.fillStyle = winSpill;
    ctx.beginPath();
    ctx.arc(winCx, winCy, isWarmLight ? 115 : 65, 0, Math.PI * 2);
    ctx.fill();

    const winGrad = ctx.createLinearGradient(0, cabinY - 100, 0, cabinY - 50);
    winGrad.addColorStop(0, '#fff3b0');
    winGrad.addColorStop(1, isWarmLight ? '#ff9f1c' : '#ffd166');
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.roundRect(cabinX - 25, cabinY - 100, 55, 50, 6);
    ctx.fill();
    // Window Frame & Mullions
    ctx.strokeStyle = '#4a2810';
    ctx.lineWidth = 3;
    ctx.strokeRect(cabinX - 25, cabinY - 100, 55, 50);
    ctx.beginPath();
    ctx.moveTo(cabinX + 2.5, cabinY - 100); ctx.lineTo(cabinX + 2.5, cabinY - 50);
    ctx.moveTo(cabinX - 25, cabinY - 75); ctx.lineTo(cabinX + 30, cabinY - 75);
    ctx.stroke();

    // Brick Chimney
    ctx.fillStyle = '#9d0208';
    ctx.fillRect(cabinX + 55, cabinY - 190, 26, 65);
    ctx.strokeStyle = '#5a0004';
    ctx.lineWidth = 2;
    ctx.strokeRect(cabinX + 55, cabinY - 190, 26, 65);
    ctx.fillStyle = '#6a040f';
    ctx.fillRect(cabinX + 51, cabinY - 196, 34, 8);

    // Gabled Terracotta Roof with Shaded Slopes & Eave Trim
    const roofGrad = ctx.createLinearGradient(cabinX - 10, cabinY - 218, cabinX - 10, cabinY - 128);
    roofGrad.addColorStop(0, '#e63946');
    roofGrad.addColorStop(0.6, '#c1121f');
    roofGrad.addColorStop(1, '#780000');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(cabinX - 134, cabinY - 128);
    ctx.lineTo(cabinX - 10, cabinY - 218);
    ctx.lineTo(cabinX + 114, cabinY - 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a0004';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Cozy Roof Shingle Rows
    ctx.strokeStyle = 'rgba(90, 0, 4, 0.35)';
    ctx.lineWidth = 1.4;
    for (let row = 1; row <= 4; row++) {
      const ry = cabinY - 218 + row * 19;
      const halfSpan = (row / 4.7) * 124;
      ctx.beginPath();
      ctx.moveTo(cabinX - 10 - halfSpan, ry);
      ctx.lineTo(cabinX - 10 + halfSpan, ry);
      ctx.stroke();
    }

    // Shop Wooden Hanging Signboard
    ctx.fillStyle = '#fff8eb';
    ctx.beginPath();
    ctx.roundRect(cabinX - 66, cabinY - 138, 122, 25, 6);
    ctx.fill();
    ctx.strokeStyle = '#7f4f24';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 12px "Pretendard", "Segoe UI", sans-serif';
    ctx.fillStyle = '#780000';
    ctx.textAlign = 'center';
    ctx.fillText('🏪 냥이 부두 상점', cabinX - 5, cabinY - 121);

    // Swaying Pier Lantern with Warm Radial Glow & Water Reflection!
    const lanternX = cabinX + 78;
    const lanternY = cabinY - 76;
    const lSway = Math.sin(this.animTime * 2.2) * 2;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lanternX, cabinY - 100);
    ctx.lineTo(lanternX + lSway, lanternY);
    ctx.stroke();

    const lGlow = ctx.createRadialGradient(lanternX + lSway, lanternY + 6, 3, lanternX + lSway, lanternY + 6, isWarmLight ? 68 : 34);
    lGlow.addColorStop(0, 'rgba(255, 232, 130, 0.85)');
    lGlow.addColorStop(0.4, 'rgba(245, 158, 11, 0.32)');
    lGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(lanternX + lSway, lanternY + 6, isWarmLight ? 68 : 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(lanternX + lSway, lanternY + 6, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Warm golden lantern reflection dancing on water below pier
    if (isWarmLight) {
      for (let r = 0; r < 4; r++) {
        const rx = lanternX + Math.sin(this.animTime * 3.2 + r) * 6;
        const ry = 10 + r * 11;
        ctx.fillStyle = `rgba(255, 209, 102, ${0.35 - r * 0.07})`;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 18 - r * 3, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cozy Harbor Fairy String Lights draped from cabin eaves to pier post!
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cabinX + 108, cabinY - 130);
    ctx.quadraticCurveTo(175, -108, 226, -124);
    ctx.stroke();
    // Wooden light post on pier
    ctx.strokeStyle = '#4a2810';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(226, -126); ctx.lineTo(226, -22);
    ctx.stroke();
    // Glowing warm string light bulbs
    const bulbPts = [[142, -120], [164, -114], [186, -113], [208, -117]];
    bulbPts.forEach(([bx, by], i) => {
      const tw = 0.75 + 0.25 * Math.sin(this.animTime * 3.5 + i * 1.4);
      if (isWarmLight) {
        const bGlow = ctx.createRadialGradient(bx, by + 3, 1, bx, by + 3, 16);
        bGlow.addColorStop(0, `rgba(254, 240, 138, ${0.7 * tw})`);
        bGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath(); ctx.arc(bx, by + 3, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isWarmLight ? '#fef08a' : '#fde68a';
      ctx.beginPath(); ctx.arc(bx, by + 3, 2.8, 0, Math.PI * 2); ctx.fill();
    });

    // Cozy Wooden Bait Barrel & Crate beside cabin
    ctx.fillStyle = '#7f4f24';
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-132, -48, 20, 26, 4);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-132, -41); ctx.lineTo(-112, -41);
    ctx.moveTo(-132, -30); ctx.lineTo(-112, -30);
    ctx.stroke();

    // Fish Drying Rack
    ctx.strokeStyle = '#6f3e1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(126, -52); ctx.lineTo(164, -52); ctx.lineTo(164, -22);
    ctx.moveTo(126, -52); ctx.lineTo(126, -22);
    ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath(); ctx.ellipse(139, -41, 4, 8.5, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath(); ctx.ellipse(152, -39, 4, 7.5, -0.15, 0, Math.PI * 2); ctx.fill();

    // 5. Merchant Cat NPC
    const npcX = 195;
    const npcY = -22;
    const isPlayerNear = (playerX <= 320);
    this.drawMerchantCat(ctx, npcX, npcY, isPlayerNear);

    ctx.restore();
  }

  drawMerchantCat(ctx, x, y, isPlayerNear = false) {
    ctx.save();
    ctx.translate(x, y);

    const tailWiggle = Math.sin(this.animTime * 3.5) * 0.25;

    // Outlined swaying tail
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.quadraticCurveTo(-22 + tailWiggle * 8, -20, -24, -30);
    ctx.stroke();
    ctx.strokeStyle = '#e76f51';
    ctx.lineWidth = 4.8;
    ctx.stroke();

    // Body (Cheese Tabby Plump Merchant with storybook outline)
    ctx.fillStyle = '#f4a261';
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -15, 14.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Green Merchant Apron with Stitched Pocket
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.roundRect(-8.5, -20, 17, 16, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#164e63';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💰', 0, -8);

    // Head with outline
    ctx.fillStyle = '#f4a261';
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -28, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears
    ctx.beginPath();
    ctx.moveTo(-8, -36); ctx.lineTo(-12, -46); ctx.lineTo(-3, -39); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -39); ctx.lineTo(12, -46); ctx.lineTo(8, -36); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Shaded Straw Merchant Hat with Crimson Band
    const hatGrad = ctx.createLinearGradient(0, -48, 0, -35);
    hatGrad.addColorStop(0, '#fef9c3');
    hatGrad.addColorStop(1, '#eab308');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -37, 19, 4.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-8.5, -47, 17, 11, [4, 4, 1, 1]);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-8.5, -40, 17, 3.2);

    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-4, -28, 2.5, Math.PI, 0, false);
    ctx.arc(4, -28, 2.5, Math.PI, 0, false);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 143, 163, 0.55)';
    ctx.beginPath();
    ctx.arc(-6, -24, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -24, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffafcc';
    ctx.beginPath();
    ctx.arc(0, -26, 1.8, 0, Math.PI * 2);
    ctx.fill();

    const waveHand = Math.sin(this.animTime * 5) * 4;
    ctx.fillStyle = '#fefae0';
    ctx.beginPath();
    ctx.arc(14, -22 + waveHand, 3.5, 0, Math.PI * 2);
    ctx.fill();

    const bounce = Math.sin(this.animTime * 4) * 3;
    const badgeY = -58 + bounce;

    if (isPlayerNear) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-52, badgeY - 14, 104, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-46, badgeY - 9, 20, 16, 4);
      ctx.fill();

      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('R', -36, badgeY + 3);

      ctx.font = 'bold 12px "Pretendard", "Segoe UI", sans-serif';
      ctx.fillStyle = '#78350f';
      ctx.textAlign = 'center';
      ctx.fillText('상점 대화', 12, badgeY + 3);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-42, badgeY - 10, 84, 20, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 11px "Pretendard", "Segoe UI", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText('🏪 냥이 상인', 0, badgeY + 4);
    }

    ctx.restore();
  }

  drawOcean(ctx, bounds) {
    const oceanTop = this.waterSurfaceY;
    const oceanBottom = 15600;

    // 1. Rich Multi-Zone Underwater Depth Gradient
    const oceanGrad = ctx.createLinearGradient(0, oceanTop, 0, oceanBottom);

    if (this.timeOfDay === 'night') {
      oceanGrad.addColorStop(0, '#0a244d');
      oceanGrad.addColorStop(0.035, '#072c5e');
      oceanGrad.addColorStop(0.14, '#05153d');
      oceanGrad.addColorStop(0.34, '#0d0426');
      oceanGrad.addColorStop(0.55, '#1a0236');
      oceanGrad.addColorStop(0.80, '#04010c');
      oceanGrad.addColorStop(1.0, '#000002');
    } else if (this.timeOfDay === 'sunset') {
      oceanGrad.addColorStop(0, '#2a7da8');
      oceanGrad.addColorStop(0.035, '#145c8c');
      oceanGrad.addColorStop(0.14, '#093466');
      oceanGrad.addColorStop(0.34, '#1b0b42');
      oceanGrad.addColorStop(0.55, '#2b094d');
      oceanGrad.addColorStop(0.80, '#09060c');
      oceanGrad.addColorStop(1.0, '#020005');
    } else {
      // Crystal clear turquoise shallows blending organically into deep sapphire & midnight indigo
      oceanGrad.addColorStop(0, '#38b6d4');
      oceanGrad.addColorStop(0.035, '#178eb8');
      oceanGrad.addColorStop(0.14, '#085b94');
      oceanGrad.addColorStop(0.34, '#062052');
      oceanGrad.addColorStop(0.55, '#0f062e');
      oceanGrad.addColorStop(0.80, '#04010a');
      oceanGrad.addColorStop(1.0, '#000002');
    }

    ctx.fillStyle = oceanGrad;
    ctx.fillRect(bounds.left - 400, oceanTop, bounds.right - bounds.left + 800, oceanBottom - oceanTop);

    // 2. Subsurface Sunlit Caustic Glow Band (0 ~ 200px depth)
    if (bounds.top < 260) {
      ctx.save();
      const causticGrad = ctx.createLinearGradient(0, oceanTop, 0, oceanTop + 190);
      if (this.timeOfDay === 'night') {
        causticGrad.addColorStop(0, 'rgba(147, 197, 253, 0.16)');
        causticGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
      } else if (this.timeOfDay === 'sunset') {
        causticGrad.addColorStop(0, 'rgba(255, 198, 120, 0.28)');
        causticGrad.addColorStop(1, 'rgba(255, 198, 120, 0)');
      } else {
        causticGrad.addColorStop(0, 'rgba(165, 243, 252, 0.34)');
        causticGrad.addColorStop(1, 'rgba(165, 243, 252, 0)');
      }
      ctx.fillStyle = causticGrad;
      ctx.fillRect(bounds.left - 200, oceanTop, bounds.right - bounds.left + 400, 190);

      // Animated shimmering caustic wave ribbons just below surface
      ctx.strokeStyle = this.timeOfDay === 'sunset'
        ? 'rgba(255, 224, 160, 0.18)'
        : this.timeOfDay === 'night'
        ? 'rgba(186, 230, 253, 0.1)'
        : 'rgba(224, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 3; row++) {
        const cy = 22 + row * 28;
        ctx.beginPath();
        const sx = Math.floor(bounds.left / 40) * 40;
        for (let x = sx; x <= bounds.right + 40; x += 28) {
          const wy = cy + Math.sin(x * 0.022 + this.animTime * (1.8 + row * 0.4) + row * 2) * 7;
          if (x === sx) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Soft Volumetric Underwater God Rays (Organic, feathered, gently swaying)
    if (bounds.top < 1100) {
      ctx.save();
      const raySpacing = 280;
      const startRayX = Math.floor((bounds.left - 300) / raySpacing) * raySpacing;
      const endRayX = bounds.right + 300;
      const rayColor = this.timeOfDay === 'night'
        ? '186, 230, 253'
        : this.timeOfDay === 'sunset'
        ? '255, 214, 140'
        : '224, 252, 255';
      const baseOpacity = this.timeOfDay === 'night' ? 0.055 : this.timeOfDay === 'sunset' ? 0.11 : 0.13;

      for (let rx = startRayX; rx <= endRayX; rx += raySpacing) {
        const seed = Math.abs(Math.sin(rx * 0.013));
        const widthTop = 36 + seed * 58;
        const rayLen = 520 + seed * 480;
        const animX = rx + Math.sin(this.animTime * 0.55 + rx * 0.004) * 45;
        const alphaPulse = baseOpacity * (0.7 + 0.3 * Math.sin(this.animTime * 0.9 + rx * 0.01));

        const rayGrad = ctx.createLinearGradient(animX, oceanTop, animX + 160, oceanTop + rayLen);
        rayGrad.addColorStop(0, `rgba(${rayColor}, ${alphaPulse})`);
        rayGrad.addColorStop(0.55, `rgba(${rayColor}, ${alphaPulse * 0.3})`);
        rayGrad.addColorStop(1, `rgba(${rayColor}, 0)`);

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(animX - widthTop * 0.5, oceanTop);
        ctx.lineTo(animX + widthTop * 0.5, oceanTop);
        ctx.lineTo(animX + widthTop * 1.45 + 170, oceanTop + rayLen);
        ctx.lineTo(animX - widthTop * 0.2 + 90, oceanTop + rayLen);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Distant Underwater Reef Silhouettes & Swaying Kelp Forest (Shallow/Mid Ambience)
    if (bounds.top < 1600 && bounds.bottom > 180) {
      ctx.save();
      const ridgeY = 580;
      const reefCol = this.timeOfDay === 'night'
        ? 'rgba(5, 20, 48, 0.35)'
        : 'rgba(6, 65, 108, 0.22)';
      ctx.fillStyle = reefCol;
      ctx.beginPath();
      ctx.moveTo(bounds.left - 100, ridgeY + 260);
      const startRx = Math.floor((bounds.left - 100) / 80) * 80;
      for (let x = startRx; x <= bounds.right + 100; x += 80) {
        const ry = ridgeY + Math.sin(x * 0.0042) * 65 + Math.cos(x * 0.011) * 28;
        ctx.lineTo(x, ry);
      }
      ctx.lineTo(bounds.right + 100, ridgeY + 260);
      ctx.closePath();
      ctx.fill();

      // Gentle swaying silhouette kelp fronds rising from reef ridges
      ctx.strokeStyle = this.timeOfDay === 'night'
        ? 'rgba(13, 59, 76, 0.35)'
        : 'rgba(14, 116, 144, 0.24)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const kelpSpacing = 220;
      const startKx = Math.floor((bounds.left - 100) / kelpSpacing) * kelpSpacing;
      for (let kx = startKx; kx <= bounds.right + 100; kx += kelpSpacing) {
        const baseRy = ridgeY + Math.sin(kx * 0.0042) * 65 + Math.cos(kx * 0.011) * 28 + 30;
        const sway = Math.sin(this.animTime * 1.4 + kx * 0.02) * 16;
        ctx.beginPath();
        ctx.moveTo(kx, baseRy);
        ctx.quadraticCurveTo(kx + sway, baseRy - 55, kx - sway * 0.6, baseRy - 110);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Refined Nautical Depth Markers & Zone Headers
    ctx.save();
    const zoneHeaders = [
      { depth: 5, title: '🌊 표층 바다 · Shallow Zone (0~30m)', color: '#e0f2fe' },
      { depth: 32, title: '🌅 중층 바다 · Twilight Zone (30~100m)', color: '#99f6e4' },
      { depth: 105, title: '🌌 심해 어둠층 · Midnight Zone (100~250m)', color: '#d8b4fe' },
      { depth: 255, title: '🪐 심연의 해구 · Abyssal Trench (250~400m)', color: '#fde68a' },
      { depth: 405, title: '👑 미지의 초심연 · Hadal Realm (400~600m)', color: '#f9a8d4' },
      { depth: 605, title: '✨ 코스믹 네뷸라 해저 · Cosmic Void (600~750m+)', color: '#bbf7d0' }
    ];

    zoneHeaders.forEach(zh => {
      const zy = zh.depth * 20;
      if (zy < bounds.top - 60 || zy > bounds.bottom + 60) return;
      ctx.font = '600 13px "Pretendard", "Segoe UI", sans-serif';
      const tw = ctx.measureText(zh.title).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.roundRect(bounds.left + 22, zy - 16, tw + 22, 24, 12);
      ctx.fill();
      ctx.fillStyle = zh.color;
      ctx.fillText(zh.title, bounds.left + 33, zy);
    });

    for (let d = 25; d <= 750; d += 25) {
      const y = d * 20;
      if (y < bounds.top - 40 || y > bounds.bottom + 40) continue;
      const isMajor = (d % 100 === 0);
      ctx.strokeStyle = isMajor ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.setLineDash(isMajor ? [8, 8] : [4, 10]);
      ctx.beginPath();
      ctx.moveTo(bounds.left, y);
      ctx.lineTo(bounds.right, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isMajor ? 'rgba(254, 240, 138, 0.78)' : 'rgba(255, 255, 255, 0.38)';
      ctx.font = isMajor ? 'bold 12px "Pretendard", sans-serif' : '11px "Pretendard", sans-serif';
      ctx.fillText(`${d}m`, bounds.left + 28, y - 5);
    }
    ctx.restore();

    // 6. Glossy Rising Bubbles with Specular Highlights
    ctx.save();
    this.bubbles.forEach(b => {
      if (b.x < bounds.left - 20 || b.x > bounds.right + 20 || b.y < bounds.top - 20 || b.y > bounds.bottom + 20) return;
      ctx.fillStyle = 'rgba(224, 247, 255, 0.18)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crisp specular highlight dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(b.x - b.size * 0.32, b.y - b.size * 0.32, Math.max(0.7, b.size * 0.26), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 7. Soft Marine Snow & Deep Bioluminescent Plankton
    ctx.save();
    this.plankton.forEach(p => {
      if (p.y > 240 && p.x >= bounds.left - 80 && p.x <= bounds.right + 80 && p.y >= bounds.top - 50 && p.y <= bounds.bottom + 50) {
        const pulse = 0.2 + 0.45 * Math.abs(Math.sin(this.animTime * p.pulseSpeed));
        const isDeep = p.y > 2000;
        if (isDeep || this.timeOfDay === 'night') {
          ctx.fillStyle = p.hue === 'cyan'
            ? `rgba(76, 201, 240, ${pulse})`
            : p.hue === 'gold'
            ? `rgba(255, 209, 102, ${pulse * 0.85})`
            : `rgba(247, 37, 133, ${pulse * 0.75})`;
        } else {
          ctx.fillStyle = `rgba(224, 247, 255, ${pulse * 0.55})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();

    // 8. Seabed Landscape
    if (bounds.bottom > 14500) {
      this.drawSeabed(ctx, bounds);
    }

    // 9. Shimmering Water Surface Waves & Sun/Moon Glint
    if (bounds.top < 120) {
      this.drawWaterSurface(ctx, bounds);
    }
  }

  drawSeabed(ctx, bounds) {
    const seabedY = 15150;
    ctx.save();

    const bedGrad = ctx.createLinearGradient(0, seabedY - 40, 0, 15800);
    bedGrad.addColorStop(0, '#100c1c');
    bedGrad.addColorStop(1, '#040308');
    ctx.fillStyle = bedGrad;
    ctx.beginPath();
    ctx.moveTo(bounds.left - 200, seabedY);
    for (let x = bounds.left - 200; x <= bounds.right + 200; x += 150) {
      const cy = seabedY + Math.sin(x * 0.005) * 40;
      ctx.lineTo(x, cy);
    }
    ctx.lineTo(bounds.right + 200, 16000);
    ctx.lineTo(bounds.left - 200, 16000);
    ctx.closePath();
    ctx.fill();

    // Ancient Sunken Atlantis Temple Ruins
    [2500, 7500, 14000, 21000, 28000].forEach(templeX => {
      if (templeX < bounds.left - 400 || templeX > bounds.right + 400) return;
      const templeY = seabedY - 40;
      ctx.fillStyle = '#1e1b18';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      for (let col = -3; col <= 3; col++) {
        const cx = templeX + col * 75;
        ctx.fillRect(cx, templeY - 120, 24, 130);
        ctx.strokeRect(cx, templeY - 120, 24, 130);
      }
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(templeX - 250, templeY - 145, 520, 25);
    });

    // Glowing Bioluminescent Crystals on Seabed
    const crystalSpacing = 200;
    const startCrystalX = Math.floor(bounds.left / crystalSpacing) * crystalSpacing + 60;
    const endCrystalX = bounds.right + 100;

    let cIdx = 0;
    for (let cx = startCrystalX; cx <= endCrystalX; cx += crystalSpacing) {
      cIdx++;
      const cy = seabedY + 5;
      const glow = ctx.createRadialGradient(cx, cy - 25, 2, cx, cy - 25, 52);
      glow.addColorStop(0, cIdx % 2 === 0 ? 'rgba(0, 245, 212, 0.75)' : 'rgba(255, 0, 127, 0.75)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 25, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cIdx % 2 === 0 ? '#00f5d4' : '#ff007f';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 8, cy - 35);
      ctx.lineTo(cx, cy - 52);
      ctx.lineTo(cx + 8, cy - 35);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawWaterSurface(ctx, bounds) {
    ctx.save();
    const t = this.animTime;

    // 1. Shimmering Sun / Moon Reflection Path Dancing on Water Surface!
    const camCenterX = (bounds.left + bounds.right) * 0.5;
    const glintX = camCenterX + 180 - camCenterX * 0.04;
    const glintCol = this.timeOfDay === 'sunset'
      ? '255, 200, 100'
      : this.timeOfDay === 'night'
      ? '224, 242, 254'
      : '255, 252, 230';
    for (let row = 0; row < 5; row++) {
      const w = 85 - row * 12 + Math.sin(t * 2.8 + row * 1.4) * 14;
      const ox = Math.sin(t * 2.2 + row * 1.9) * 12;
      ctx.fillStyle = `rgba(${glintCol}, ${0.32 - row * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(glintX + ox, 5 + row * 7, w, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Translucent Back Wave Crest Layer
    ctx.fillStyle = this.timeOfDay === 'night'
      ? 'rgba(56, 189, 248, 0.16)'
      : this.timeOfDay === 'sunset'
      ? 'rgba(255, 214, 140, 0.25)'
      : 'rgba(186, 242, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(bounds.left - 50, this.waterSurfaceY + 14);
    for (let x = bounds.left - 50; x <= bounds.right + 50; x += 18) {
      const wy = this.waterSurfaceY
        + Math.sin(x * 0.013 - t * 1.9 + 1.2) * 3.5
        + Math.cos(x * 0.025 + t * 1.4) * 2;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(bounds.right + 50, this.waterSurfaceY + 16);
    ctx.closePath();
    ctx.fill();

    // 3. Crisp Front Wave Crest & Specular Foam Ribbon
    ctx.strokeStyle = this.timeOfDay === 'sunset'
      ? 'rgba(255, 243, 210, 0.88)'
      : this.timeOfDay === 'night'
      ? 'rgba(202, 240, 248, 0.65)'
      : 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = bounds.left - 50; x <= bounds.right + 50; x += 14) {
      const wy = this.waterSurfaceY
        + Math.sin(x * 0.015 + t * 2.4) * 3.8
        + Math.cos(x * 0.032 - t * 1.7) * 1.8;
      if (x === bounds.left - 50) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    // Sparkling Foam Glints on Wave Crests
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    const startFx = Math.floor(bounds.left / 95) * 95;
    for (let x = startFx; x <= bounds.right; x += 95) {
      const wy = this.waterSurfaceY + Math.sin(x * 0.015 + t * 2.4) * 3.8;
      ctx.beginPath();
      ctx.ellipse(x, wy, 5.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
