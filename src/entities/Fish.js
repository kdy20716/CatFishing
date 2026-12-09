/**
 * Fish Entity, Procedural Biological Renderer, ✨ Shiny (이로치) Variant System,
 * and Tiring / Slack-Line Escape Mechanics
 */
import { Vector2 } from '../engine/Vector.js?v=5.0.0';
import { renderFishSpecies } from './FishRenderer.js?v=8.0.0';

export class Fish {
  constructor(speciesData, startPos, isShiny = false, swimBounds = null, uid = null) {
    this.uid = uid || ('f_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now());
    this.data = speciesData;
    this.pos = (startPos && typeof startPos.clone === 'function') 
      ? startPos.clone() 
      : new Vector2(startPos?.x || 0, startPos?.y || 0);
    this.vel = new Vector2(0, 0);
    this.swimBounds = swimBounds; // { minX, maxX }
    
    // Facing direction: 1 (right) or -1 (left)
    this.facing = Math.random() < 0.5 ? 1 : -1;
    
    // Randomized individual size within species range
    const [minCm, maxCm] = this.data.sizeRange;
    this.sizeCm = Math.round(minCm + Math.random() * (maxCm - minCm));
    this.isBoss = !!this.data.isBoss;

    // 🌟 Visual scale: Clear, readable illustrated proportions (Boss fish is truly colossal!)
    const baseScale = 0.92 + (this.sizeCm / maxCm) * 0.52;
    this.scale = this.isBoss ? baseScale * 3.15 : baseScale;

    // ✨ Shiny (이로치) & 👑 Boss States
    this.isShiny = isShiny;
    this.shinyParticles = [];
    this.bossParticles = [];

    // AI States: 'WANDER', 'CURIOUS', 'HOOKED', 'FLEE'
    this.state = 'WANDER';
    this.target = null; // Hook target
    this.targetSlot = null;
    this.wanderTimer = Math.random() * 5;
    this.wanderAngle = this.facing > 0 ? 0 : Math.PI;

    // Struggle & Tiring (탈진 & 방치 탈출 줄타기) Mechanics
    // The struggle gauge is applied strictly to Bosses and Shiny (이로치) variants!
    this.hasStruggleGauge = this.isBoss || this.isShiny;
    this.rage = 0; // 0 ~ 100
    this.fightDuration = 0;
    this.maxFightDuration = this.isBoss 
      ? 14.0 + (this.data.strength || 100) * 0.08 
      : 8.0 + (this.data.strength || 20) * 0.07;
    this.isExhausted = false;
    this.exhaustedTimer = 0; // 10초 후 체력 회복 및 재분노 타이머
    this.slackEscapeTimer = 0; // Tracks idle slack line without reeling
    this.onEscapeCallback = null;

    // Animation time
    this.animTime = Math.random() * 10;
    this.tailSpeed = (this.data.speed / 30);

    // Special state
    this.isPuffed = false;
    this.inkParticles = [];
    this.curiousTimer = 0;
    this.ignoreCooldown = 0;
    this.isInspecting = false;
    this.inspectTimer = 0;
    this.inspectDuration = 1.0;

    // 🌊 Multiplayer Network Sync Properties
    this.targetPos = null;       // Smooth lerp target for multiplayer synchronization
    this.remoteHookPos = null;   // Attached remote hook position
    this.remoteHookFacing = 1;
    this.wanderStep = 0;
    this._seed = undefined;
  }

  getSeed() {
    if (this._seed === undefined) {
      let s = 0;
      const str = this.uid || 'fish_' + this.data.id;
      for (let i = 0; i < str.length; i++) {
        s = ((s << 5) - s) + str.charCodeAt(i);
        s |= 0;
      }
      this._seed = Math.abs(s) || 12345;
    }
    return this._seed;
  }

  update(dt, hookOrHooks, waterBounds, cat) {
    this.animTime += dt;
    if (this.ignoreCooldown > 0) {
      this.ignoreCooldown -= dt;
    }

    // ✨ Update Shiny Stardust & 👑 Boss Aura Particles
    if (this.isShiny || this.isBoss) {
      if (Math.random() < (this.isBoss ? 0.6 : 0.35)) {
        this.shinyParticles.push({
          x: this.pos.x + (Math.random() - 0.5) * 50 * this.scale,
          y: this.pos.y + (Math.random() - 0.5) * 35 * this.scale,
          size: (this.isBoss ? 4 : 3) + Math.random() * 6,
          alpha: 1.0,
          vy: -18 - Math.random() * 25,
          color: this.isBoss ? (Math.random() > 0.5 ? '#ff0054' : '#ffd166') : (Math.random() > 0.5 ? '#ffd166' : '#ff007f'),
          symbol: this.isBoss ? (Math.random() > 0.5 ? '👑' : '⚡') : '✦'
        });
      }
      for (let i = this.shinyParticles.length - 1; i >= 0; i--) {
        const p = this.shinyParticles[i];
        p.y += p.vy * dt;
        p.alpha -= dt * 1.6;
        if (p.alpha <= 0) this.shinyParticles.splice(i, 1);
      }
    }

    // Handle primary local hook or first hook in array for state logic
    const primaryHook = Array.isArray(hookOrHooks) ? hookOrHooks[0] : hookOrHooks;

    if (this.state === 'WANDER') {
      this.updateWander(dt, waterBounds);
      this.checkBaitInterest(hookOrHooks);

    } else if (this.state === 'CURIOUS') {
      this.updateCurious(dt, this.target || primaryHook);

    } else if (this.state === 'HOOKED') {
      this.updateHooked(dt, this.target || primaryHook, cat);

    } else if (this.state === 'FLEE') {
      this.updateFlee(dt, waterBounds);
    }

    // Update Ink particles (if squid)
    if (this.inkParticles.length > 0) {
      for (let i = this.inkParticles.length - 1; i >= 0; i--) {
        const p = this.inkParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 0.4;
        p.size += dt * 8;
        if (p.alpha <= 0) this.inkParticles.splice(i, 1);
      }
    }
  }

  updateWander(dt, bounds) {
    if (this.isNonLiving) {
      // 🎁 무생물(보물상자, 유리병 편지, 고대 유물): 유영하거나 배회하지 않고 제자리에 완전히 고정
      this.vel.x = 0;
      this.vel.y = 0;
      return;
    }

    // Smooth multiplayer interpolation if targetPos is assigned from host
    if (this.targetPos) {
      const dist = Math.hypot(this.targetPos.x - this.pos.x, this.targetPos.y - this.pos.y);
      if (dist > 120) {
        // Snap immediately if large discrepancy
        this.pos.x = this.targetPos.x;
        this.pos.y = this.targetPos.y;
        this.targetPos = null;
      } else {
        const lerpFactor = Math.min(1.0, dt * 10.0);
        this.pos.x += (this.targetPos.x - this.pos.x) * lerpFactor;
        this.pos.y += (this.targetPos.y - this.pos.y) * lerpFactor;
        if (dist < 2) {
          this.targetPos = null;
        }
      }
      return;
    }

    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderStep = (this.wanderStep || 0) + 1;
      const s = this.getSeed();
      const r1 = Math.sin(s * 997.13 + this.wanderStep * 1013.77) * 10000;
      const frac1 = r1 - Math.floor(r1);
      const r2 = Math.sin(s * 433.89 + this.wanderStep * 811.23) * 10000;
      const frac2 = r2 - Math.floor(r2);

      this.wanderTimer = 3 + frac1 * 4;
      const angleDelta = (frac2 - 0.5) * 0.8;
      this.wanderAngle += angleDelta;
      this.facing = Math.cos(this.wanderAngle) >= 0 ? 1 : -1;
    }

    const wave = Math.sin(this.animTime * 2) * 6;
    const speed = this.data.speed * (0.8 + Math.sin(this.animTime) * 0.2);

    this.vel.x = Math.cos(this.wanderAngle) * speed;
    this.vel.y = Math.sin(this.wanderAngle) * speed * 0.3 + wave * 0.2;

    this.pos.add(Vector2.mult(this.vel, dt));

    // Keep fish within its depth range (Clamped strictly to 750m+ Seabed Floor 15060px)
    const minPixelY = this.data.minDepth * 20; // 1m = 20px
    const maxPixelY = Math.min(15060, this.data.maxDepth * 20);

    if (this.pos.y < minPixelY) {
      this.pos.y = minPixelY;
      this.wanderAngle = Math.abs(this.wanderAngle);
    } else if (this.pos.y > maxPixelY) {
      this.pos.y = maxPixelY;
      this.wanderAngle = -Math.abs(this.wanderAngle);
    }

    // Keep within horizontal bounds (Respect custom species swimBounds)
    const defaultLeft = bounds ? bounds.left : -600;
    const defaultRight = bounds ? bounds.right : 14000;
    const minX = this.swimBounds?.minX ?? defaultLeft;
    const maxX = this.swimBounds?.maxX ?? defaultRight;

    if (this.pos.x < minX) {
      this.pos.x = minX;
      this.wanderAngle = 0;
      this.facing = 1;
    } else if (this.pos.x > maxX) {
      this.pos.x = maxX;
      this.wanderAngle = Math.PI;
      this.facing = -1;
    }
  }

  get isNonLiving() {
    const type = this.data.drawType || this.data.id;
    return (
      type === 'chest' || 
      type === 'bottle' || 
      type === 'relic' || 
      this.data.id === 'sunken_chest' || 
      this.data.id === 'message_bottle' || 
      this.data.id === 'ancient_relic'
    );
  }

  checkBaitInterest(hookOrHooks) {
    if (!hookOrHooks) return;
    if (this.ignoreCooldown > 0) return;

    const hooks = Array.isArray(hookOrHooks) ? hookOrHooks : [hookOrHooks];
    let bestHook = null;
    let bestSlot = null;
    let bestDist = Infinity;

    for (const hook of hooks) {
      if (!hook || !hook.isSubmerged) continue;

      const isLiveBait = hook.isLiveBait;
      const currentBaitId = hook.currentBaitId;
      const liveBaitData = hook.liveBaitFish ? hook.liveBaitFish.data : null;

      // 🎁 0. 무생물 오브젝트(보물상자, 유리병 편지, 아틀란티스 고대 유물) 특수 처리
      if (this.isNonLiving) {
        if ((this.data.id === 'ancient_relic' || this.data.drawType === 'relic') && currentBaitId !== 'golden') {
          continue;
        }

        let freeSlot = null;
        if (hook.hooks && hook.hooks.length > 0) {
          const emptySlots = hook.hooks.filter(h => !h.hookedFish);
          if (emptySlots.length === 0) continue;
          freeSlot = emptySlots.reduce((closest, slot) => {
            const slotPos = slot.pos || hook.hookPos;
            const d = this.pos.dist(slotPos);
            return (!closest || d < closest.dist) ? { slot, dist: d } : closest;
          }, null)?.slot;
        } else {
          freeSlot = (!hook.hookedFish && !hook.hookedFishUid) ? { pos: hook.hookPos || hook.pos } : null;
        }
        if (!freeSlot) continue;

        const targetPos = freeSlot.pos || hook.hookPos || hook.pos;
        if (!targetPos) continue;

        const dist = this.pos.dist(targetPos);
        if (dist < 46 && dist < bestDist) {
          bestDist = dist;
          bestHook = hook;
          bestSlot = freeSlot;
        }
        continue;
      }

      let isAttractive = false;

      if (hook.isAllureActive) {
        isAttractive = true;
      } else if (isLiveBait && liveBaitData) {
        if (this.data.favBait && this.data.favBait.includes('live_small') && liveBaitData.baitSize === 'small') {
          isAttractive = true;
        }
      } else if (this.isBoss) {
        if (currentBaitId === 'golden') {
          isAttractive = true;
        } else {
          continue;
        }
      } else {
        const zone = this.data.zone || 'shallow';
        const isDeepSea = (zone === 'deep' || zone === 'abyss' || zone === 'hadal');

        if (currentBaitId === 'bread') {
          if (zone === 'shallow' && !isDeepSea) isAttractive = true;
        } else if (currentBaitId === 'worm') {
          if ((zone === 'shallow' || zone === 'mid') && !isDeepSea) isAttractive = true;
        } else if (currentBaitId === 'shrimp') {
          if ((zone === 'shallow' || zone === 'mid') && !isDeepSea) isAttractive = true;
        } else if (currentBaitId === 'lure') {
          if (zone === 'deep' || zone === 'mid' || zone === 'shallow') isAttractive = true;
        } else if (currentBaitId === 'jelly') {
          if (zone !== 'hadal') isAttractive = true;
        } else if (currentBaitId === 'pearl' || currentBaitId === 'golden') {
          isAttractive = true;
        }
      }

      if (!isAttractive) continue;

      const isFastSinking = !hook.isDepthLocked && hook.hookVel && hook.hookVel.y > 35;
      if (isFastSinking && !hook.isAllureActive && !this.isNonLiving) {
        continue;
      }

      let freeSlot = null;
      if (hook.hooks && hook.hooks.length > 0) {
        const emptySlots = hook.hooks.filter(h => !h.hookedFish);
        if (emptySlots.length === 0) continue;
        freeSlot = emptySlots.reduce((closest, slot) => {
          const slotPos = slot.pos || hook.hookPos;
          const d = this.pos.dist(slotPos);
          return (!closest || d < closest.dist) ? { slot, dist: d } : closest;
        }, null)?.slot;
      } else {
        freeSlot = (!hook.hookedFish && !hook.hookedFishUid) ? { pos: hook.hookPos || hook.pos } : null;
      }
      if (!freeSlot) continue;

      const targetPos = freeSlot.pos || hook.hookPos || hook.pos;
      if (!targetPos) continue;

      const dist = this.pos.dist(targetPos);
      const detectRadius = (hook.isAllureActive ? 600 : 150) * (hook.attractionBonus || 1.0);

      if (dist < detectRadius && dist < bestDist) {
        bestDist = dist;
        bestHook = hook;
        bestSlot = freeSlot;
      }
    }

    if (bestHook) {
      if (this.isNonLiving && bestDist < 46) {
        const attached = bestHook.attachFish(this, bestSlot);
        if (attached) {
          this.state = 'HOOKED';
          this.target = bestHook;
          this.targetSlot = bestSlot;
          this.isInspecting = false;
          return;
        }
      }

      this.state = 'CURIOUS';
      this.curiousTimer = 0;
      this.target = bestHook;
      this.targetSlot = bestSlot;
      this.isInspecting = false;
      this.inspectTimer = 0;
      this.inspectDuration = 0.8 + Math.random() * 1.4;
    }
  }

  updateCurious(dt, hook) {
    if (!hook || !hook.isSubmerged) {
      this.state = 'WANDER';
      this.isInspecting = false;
      return;
    }

    // 🛑 입질하러 가던 중 찌가 빠르게 내려가면 입질을 포기하고 배회 상태로 복귀!
    const isFastSinking = !hook.isDepthLocked && hook.hookVel && hook.hookVel.y > 35;
    if (isFastSinking && !hook.isAllureActive && !this.isNonLiving) {
      this.state = 'WANDER';
      this.ignoreCooldown = 2.0;
      this.isInspecting = false;
      this.target = null;
      this.targetSlot = null;
      return;
    }

    if (this.targetSlot && this.targetSlot.hookedFish && this.targetSlot.hookedFish !== this) {
      const anotherSlot = hook.hooks ? hook.hooks.find(h => !h.hookedFish) : null;
      if (anotherSlot) {
        this.targetSlot = anotherSlot;
      } else {
        this.state = 'WANDER';
        this.isInspecting = false;
        return;
      }
    }

    const hookPos = (this.targetSlot && this.targetSlot.pos) ? this.targetSlot.pos : (hook.hookPos || hook.pos);
    if (!hookPos) {
      this.state = 'WANDER';
      this.isInspecting = false;
      return;
    }

    const dist = this.pos.dist(hookPos);

    if (dist > 350 || hookPos.y > (this.data.maxDepth + 4) * 20) {
      this.state = 'WANDER';
      this.ignoreCooldown = 2.5;
      this.isInspecting = false;
      return;
    }

    const dir = Vector2.sub(hookPos, this.pos).normalize();
    this.facing = dir.x >= 0 ? 1 : -1;

    const isBaitMoving = hook.isJiggling || hook.isReeling;

    // 💖 환상의 현혹 페로몬 활성화 시 즉시 덥석 뭄!
    if (hook.isAllureActive) {
      if (dist < 42) {
        // Try attaching to target slot or any other remaining empty slot
        let attached = hook.attachFish(this, this.targetSlot);
        if (!attached) {
          attached = hook.attachFish(this, null);
        }
        if (attached) {
          this.state = 'HOOKED';
          this.isInspecting = false;
          if (this.data.id === 'pufferfish') this.isPuffed = true;
          if (this.data.id === 'inky_squid') this.spawnInk();
        } else {
          this.state = 'WANDER';
          this.ignoreCooldown = 2.0;
          this.isInspecting = false;
          this.targetSlot = null;
        }
      } else {
        this.pos.add(Vector2.mult(dir, this.data.speed * 2.6 * dt));
      }
      return;
    }

    // 🎁 보물상자, 유리병 편지, 고대 유물 등 무생물 오브젝트: 생물이 아니므로 쪼기 시늉/도망 없이 닿는 즉시 100% 바늘에 걸림!
    if (this.isNonLiving) {
      if (dist < 46) {
        const attached = hook.attachFish(this, this.targetSlot);
        if (attached) {
          this.state = 'HOOKED';
          this.isInspecting = false;
        } else {
          this.state = 'WANDER';
          this.ignoreCooldown = 3.0;
          this.targetSlot = null;
        }
      } else {
        this.pos.add(Vector2.mult(dir, 26 * dt));
      }
      return;
    }

    // 🎣 미끼 앞 도달 전: 미끼 쪽으로 헤엄쳐 다가감
    if (dist > 32) {
      this.isInspecting = false;
      const approachSpeed = this.data.speed * (isBaitMoving ? 1.6 : 1.0);
      this.pos.add(Vector2.mult(dir, approachSpeed * dt));

    } else {
      // 🧐 미끼 앞 도달! 바로 물지 않고 호기심 가득하게 쪼기 시늉(밀당 & 관찰) 단계
      this.isInspecting = true;
      this.inspectTimer += dt;

      // 미끼 앞에서 콕콕 쪼는 미세 진동 애니메이션
      const nibbleBob = Math.sin(this.inspectTimer * 16) * 3.5;
      this.pos.x = hookPos.x - dir.x * (20 + nibbleBob);
      this.pos.y = hookPos.y - dir.y * (10 + nibbleBob * 0.5);

      // 쪼기 시간 완료 -> 수심별 & 유혹별 입질 확률 판정!
      if (this.inspectTimer >= this.inspectDuration) {
        this.isInspecting = false;

        // 수심 계산 (1m = 20px)
        const depthM = Math.max(1, this.pos.y / 20);

        // 🌊 얕은 수심일수록 경계심이 높아 물 확률이 낮고, 심해는 먹이가 귀해 물 확률이 매우 높음!
        // 0~30m: ~45% | 100m: ~65% | 300m: ~82% | 500m+: ~95%
        let biteChance = 0.40 + Math.min(0.55, (depthM / 250) * 0.55);

        // 낚싯대 릴링/흔들기 유혹 보너스 (+20%)
        if (isBaitMoving) {
          biteChance += 0.20;
        }

        // 🎯 냥냥 매혹 유혹술 패시브 보너스 (+Lv당 +2.5%)
        if (hook.economy && typeof hook.economy.getBiteRateBonus === 'function') {
          biteChance += hook.economy.getBiteRateBonus();
        }

        // 보스는 황금 미끼에 높은 반응 (85%)
        if (this.isBoss) {
          biteChance = 0.85;
        }

        const roll = Math.random();
        if (roll < biteChance) {
          // 🎣 입질 성공! 미끼를 덥석 뭄!
          let attached = hook.attachFish(this, this.targetSlot);
          if (!attached) {
            attached = hook.attachFish(this, null);
          }
          if (attached) {
            this.state = 'HOOKED';
            if (this.data.id === 'pufferfish') this.isPuffed = true;
            if (this.data.id === 'inky_squid') this.spawnInk();
          } else {
            this.state = 'WANDER';
            this.ignoreCooldown = 2.0;
            this.targetSlot = null;
          }
        } else {
          // 💨 의심하고 뒤로 슬쩍 빠져나감 (도망 & 쿨다운)
          this.state = 'FLEE';
          this.ignoreCooldown = 4.0;
          this.wanderTimer = 3.5;
          this.wanderAngle = this.facing > 0 ? Math.PI * 0.85 : Math.PI * 0.15;
        }
      }
    }
  }

  /**
   * 🐟 물고기 주둥이/머리(Mouth) 오프셋 계산
   * 바늘이 물고기 배가 아닌 머리/입에 물리도록 정확한 좌표 보정
   */
  getMouthOffset() {
    if (this.isBoss) {
      // 👑 10 Boss Fishes have 3x massive bodies (Snout at ~60 - 80px)
      const bossType = this.data.id;
      if (bossType === 'boss_megalodon' || bossType === 'boss_cosmic_whale' || bossType === 'boss_leviathan') {
        return 72 * this.scale;
      }
      return 58 * this.scale;
    }
    const type = this.data.drawType || this.data.id;
    if (type === 'anchovy' || type === 'guppy') return 12 * this.scale;
    if (type === 'clownfish' || type === 'pufferfish' || type === 'butterfly') return 15 * this.scale;
    if (type === 'bream' || type === 'koibream' || type === 'flounder' || type === 'mackerel' || type === 'flying') return 20 * this.scale;
    if (type === 'tuna' || type === 'salmon' || type === 'sea_bass' || type === 'angler') return 28 * this.scale;
    if (type === 'swordfish' || type === 'sawshark' || type === 'coelacanth') return 36 * this.scale;
    if (type === 'oarfish' || type === 'whale' || type === 'kraken' || type === 'turtle' || type === 'cosmic_turtle') return 38 * this.scale;
    if (type === 'squid' || type === 'octopus' || type === 'dumbo') return 18 * this.scale;
    if (type === 'bottle') return 22 * this.scale; // Cork mouth
    if (type === 'crab') return 18 * this.scale;
    
    // Default fallback based on fish body size
    return Math.min(40, Math.max(14, (this.data.length || 25) * 0.45)) * this.scale;
  }

  updateHooked(dt, hook, cat) {
    // 🌊 Remote player hooked fish support
    if (this.remoteHookPos) {
      const mouthOffset = this.getMouthOffset();
      this.pos.x = this.remoteHookPos.x - (this.remoteHookFacing || this.facing) * mouthOffset;
      this.pos.y = Math.min(15070, this.remoteHookPos.y + Math.sin(this.animTime * 6) * 2);
      this.animTime += dt * (this.isNonLiving ? 0.5 : 3);
      return;
    }

    // 🛡️ 유령 물고기 방지: 낚싯대가 없거나 READY 상태이거나 등록된 물고기 목록에 없으면 즉시 유영 상태로 복귀
    if (!hook || hook.state === 'READY' || (hook.allHookedFishes && !hook.allHookedFishes.includes(this))) {
      this.state = 'WANDER';
      this.ignoreCooldown = 4.0;
      this.targetSlot = null;
      return;
    }

    const targetSlotPos = (this.targetSlot && this.targetSlot.pos) ? this.targetSlot.pos : (hook.hookPos || hook.pos);
    if (targetSlotPos) {
      // 🎣 바늘(Hook)이 물고기의 입/머리(Mouth)에 물리도록 오프셋 계산 적용 & 해저 바닥(15070px) 뚫림 방지!
      const mouthOffset = this.getMouthOffset();
      this.pos.x = targetSlotPos.x - this.facing * mouthOffset;
      this.pos.y = Math.min(15070, targetSlotPos.y + Math.sin(this.animTime * 6) * 2);
    }

    this.animTime += dt * (this.isNonLiving ? 0.5 : 3);

    // 🎁 무생물 오브젝트(보물상자, 유리병, 유물)는 힘싸움 및 줄 풀림 탈출 없음
    if (this.isNonLiving) return;

    // --- Struggle, Tiring, and Slack-Line Escape Dynamics ---
    if (this.hasStruggleGauge) {
      const econ = cat && cat.economy ? cat.economy : null;
      const tugPowerMult = (econ && typeof econ.getTugPowerMultiplier === 'function')
        ? econ.getTugPowerMultiplier()
        : 1.0;
      const rageSuppress = (econ && typeof econ.getRageSuppressionFactor === 'function')
        ? econ.getRageSuppressionFactor()
        : 1.0;
      const exhaustBonus = (econ && typeof econ.getBossExhaustBonusSeconds === 'function')
        ? econ.getBossExhaustBonusSeconds()
        : 0;

      // Base exhausted duration halved: Boss 7.5s (was 15s), Shiny 5.0s + upgrade bonus!
      this.maxExhaustedDuration = (this.isBoss ? 7.5 : 5.0) + exhaustBonus;

      if (!this.isExhausted) {
        // Reeling actively drains boss stamina faster with Tug Power upgrade
        this.fightDuration += dt * (hook.isReeling ? tugPowerMult : 0.65);

        // 1. Tiring / Exhaustion Check
        if (this.fightDuration >= this.maxFightDuration) {
          this.isExhausted = true;
          this.exhaustedTimer = 0;
          this.rage = 0;
        }
      }

      if (!this.isExhausted) {
        if (hook.isReeling) {
          // Reeling -> Builds fish rage (mitigated by Tug Power upgrade)
          const rageGainRate = (30 + (this.data.strength || 20) * 0.8) * rageSuppress;
          this.rage = Math.min(100, this.rage + rageGainRate * dt);
          this.slackEscapeTimer = 0;
        } else {
          // Slack line -> Fish calms down, BUT slack escape timer ticks up!
          this.rage = Math.max(0, this.rage - 50 * dt);
          this.slackEscapeTimer += dt;

          // 2. Slack Line Escape: If neglected for >3.2 seconds, fish spits hook and flees!
          if (this.slackEscapeTimer >= 3.2) {
            this.state = 'FLEE';
            this.wanderTimer = 4.0;
            this.ignoreCooldown = 6.0;

            if (this.targetSlot) this.targetSlot.hookedFish = null;
            if (hook.hooks) hook.hooks.forEach(h => { if (h.hookedFish === this) h.hookedFish = null; });
            if (hook.hookedFish === this) hook.hookedFish = null;

            if (this.onEscapeCallback) {
              this.onEscapeCallback(this);
            }
            return;
          }
        }
      } else {
        // ⚡ Exhausted State: Halved base time (+ upgrade bonus), then recovers & resumes tug-of-war!
        this.rage = 0;
        this.slackEscapeTimer = 0;
        this.exhaustedTimer += dt;

        if (this.exhaustedTimer >= this.maxExhaustedDuration) {
          this.isExhausted = false;
          this.exhaustedTimer = 0;
          this.fightDuration = 0;
          this.rage = 35; // Initial burst of rage upon waking up
        }
      }
    }

    if (this.data.id === 'inky_squid' && Math.random() < 0.03) {
      this.spawnInk();
    }
  }

  updateFlee(dt, bounds) {
    this.wanderTimer -= dt;
    const fleeSpeed = this.data.speed * 2.2;
    this.pos.x += this.facing * fleeSpeed * dt;
    if (this.wanderTimer <= 0) {
      this.state = 'WANDER';
    }
  }

  spawnInk() {
    for (let i = 0; i < 5; i++) {
      this.inkParticles.push({
        x: this.pos.x,
        y: this.pos.y,
        vx: (Math.random() - 0.5) * 40 - this.facing * 30,
        vy: (Math.random() - 0.5) * 40,
        size: 8 + Math.random() * 8,
        alpha: 0.85
      });
    }
  }

  draw(ctx) {
    // Draw Ink Particles
    if (this.inkParticles.length > 0) {
      ctx.save();
      this.inkParticles.forEach(p => {
        ctx.fillStyle = `rgba(18, 18, 20, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Draw ✨ Shiny Stardust Particles
    if (this.shinyParticles.length > 0) {
      ctx.save();
      this.shinyParticles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.font = this.isBoss ? 'bold 14px sans-serif' : 'bold 12px sans-serif';
        ctx.fillText(p.symbol || '✦', p.x, p.y);
      });
      ctx.restore();
    }

    // Draw Fish Body
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // Subtle organic swim pitch/bobbing tilt (skip for non-living objects and vertical swimmers)
    const drawType = this.data.drawType || 'anchovy';
    const isVertical = drawType === 'jellyfish' || drawType === 'gold_jelly' || drawType === 'seahorse';
    if (!this.isNonLiving && !isVertical) {
      const vyTilt = Math.max(-0.28, Math.min(0.28, (this.vel?.y || 0) * 0.0045));
      const gentleRock = Math.sin(this.animTime * 2.6) * 0.04;
      ctx.rotate((vyTilt + gentleRock) * this.facing);
    }

    ctx.scale(this.facing * this.scale, this.scale);

    // 👑 Boss Mythic Radiant Aura & Rotating Arcane Halo behind body
    if (this.isBoss) {
      ctx.save();
      const pulse = 1 + Math.sin(this.animTime * 4) * 0.08;
      const auraGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, 115 * pulse);
      auraGrad.addColorStop(0, 'rgba(255, 209, 102, 0.28)');
      auraGrad.addColorStop(0.45, 'rgba(255, 0, 84, 0.16)');
      auraGrad.addColorStop(1, 'rgba(255, 0, 84, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 115 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.animTime * 0.45);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 82 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.shadowColor = '#ff0054';
      ctx.shadowBlur = 28 + Math.sin(this.animTime * 6) * 10;
    } else if (this.isShiny) {
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 14 + Math.sin(this.animTime * 6) * 6;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
    }

    this.renderSpecies(ctx, drawType);

    ctx.restore();

    // Render In-Water Struggle Rage Gauge above hooked Boss / Shiny fish
    if (this.state === 'HOOKED' && this.hasStruggleGauge) {
      this.drawStruggleGauge(ctx);
    }
  }

  drawStruggleGauge(ctx) {
    const x = this.pos.x;
    const y = this.pos.y - 36 * this.scale;
    const barW = this.isBoss ? 96 : 68;
    const barH = this.isBoss ? 11 : 8;
    const pct = Math.min(100, Math.max(0, this.rage)) / 100;

    ctx.save();

    // 1. Drop shadow & Gauge Background Pill
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(15, 17, 26, 0.95)';
    ctx.strokeStyle = this.isExhausted ? '#06d6a0' : (this.rage >= 85 ? '#ff0054' : (this.isBoss ? '#ffd166' : '#ffd166'));
    ctx.lineWidth = this.isBoss ? 2.5 : 2;
    ctx.beginPath();
    ctx.roundRect(x - barW / 2, y - barH / 2, barW, barH, 5);
    ctx.fill();
    ctx.stroke();

    // 2. Fill Bar
    const maxExh = this.maxExhaustedDuration || (this.isBoss ? 7.5 : 5.0);
    if (this.isExhausted) {
      // Exhausted Countdown Bar synced to actual maxExhaustedDuration
      const remainRatio = Math.max(0, 1.0 - (this.exhaustedTimer / maxExh));
      ctx.fillStyle = '#06d6a0';
      ctx.beginPath();
      ctx.roundRect(x - barW / 2 + 1, y - barH / 2 + 1, (barW - 2) * remainRatio, barH - 2, 4);
      ctx.fill();
    } else if (pct > 0.02) {
      let grad = ctx.createLinearGradient(x - barW / 2, y, x - barW / 2 + barW * pct, y);
      if (pct < 0.45) {
        grad.addColorStop(0, '#ffd166');
        grad.addColorStop(1, '#ffb703');
      } else if (pct < 0.85) {
        grad.addColorStop(0, '#ffb703');
        grad.addColorStop(1, '#ff0054');
      } else {
        grad.addColorStop(0, '#ff0054');
        grad.addColorStop(1, '#d90429');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x - barW / 2 + 1, y - barH / 2 + 1, (barW - 2) * pct, barH - 2, 4);
      ctx.fill();
    }

    // 3. Status Text Badge
    ctx.shadowBlur = 0;
    ctx.font = this.isBoss ? 'bold 12px sans-serif' : 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    if (this.isExhausted) {
      const remainSec = Math.max(0, maxExh - this.exhaustedTimer).toFixed(1);
      ctx.fillStyle = '#06d6a0';
      ctx.fillText(this.isBoss ? `👑 보스 탈진! (${remainSec}초 후 재분노! 서둘러 감기!)` : `✨ 탈진! (${remainSec}초 후 회복)`, x, y - 5);
    } else if (this.slackEscapeTimer > 1.4) {
      // Blinking Escape Warning!
      const blink = Math.sin(this.animTime * 14) > 0;
      ctx.fillStyle = blink ? '#ff0054' : '#ffd166';
      ctx.fillText('⚠️ 바늘 털림 주의! (가끔 감아주세요!)', x, y - 5);
    } else if (this.rage >= 85) {
      ctx.fillStyle = '#ff0054';
      ctx.fillText(this.isBoss ? '💥 보스 분노 폭발! (릴 멈추기!)' : '💢 분노 폭발! (릴 멈추기!)', x, y - 5);
    } else if (this.rage <= 15) {
      ctx.fillStyle = '#4cc9f0';
      ctx.fillText('💤 힘 빠지는 중...', x, y - 5);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.fillText(this.isBoss ? `👑 [보스 대물 저항] ${Math.round(this.rage)}%` : `✨ 이로치 저항 ${Math.round(this.rage)}%`, x, y - 5);
    }

    ctx.restore();
  }

  renderSpecies(ctx, type) {
    renderFishSpecies(this, ctx, type);
  }

  /**
   * Static renderer for Fish Encyclopedia previews
   */
  static drawPreview(canvas, species, isDiscovered = true, isShiny = false) {
    if (!canvas || !species) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);

    // Calibrated preview scale per species so every fish fits crisply inside encyclopedia cards
    const dt = species.drawType || 'anchovy';
    let scale = 1.25;
    if (dt.startsWith('boss_') || dt === 'leviathan' || dt === 'starwhale') {
      scale = 0.36;
    } else if (dt === 'oarfish' || dt === 'marlin' || dt === 'sailfish' || dt === 'ray' || dt === 'kraken') {
      scale = 0.56;
    } else if (dt === 'shark' || dt === 'megamouth' || dt === 'ghost_shark' || dt === 'frilled_shark' || dt === 'moray' || dt === 'ribbon' || dt === 'dragonfish') {
      scale = 0.68;
    } else if (dt === 'coelacanth' || dt === 'tuna' || dt === 'chimaera' || dt === 'turtle' || dt === 'cosmic_turtle' || dt === 'octopus' || dt === 'glass_octo' || dt === 'squid') {
      scale = 0.82;
    } else if (dt === 'bream' || dt === 'koibream' || dt === 'mackerel' || dt === 'flying' || dt === 'angler' || dt === 'nautilus' || dt === 'tripod_fish' || dt === 'crab') {
      scale = 0.92;
    } else if (dt === 'sunfish' || dt === 'seahorse' || dt === 'jellyfish' || dt === 'gold_jelly' || dt === 'lionfish') {
      scale = 1.05;
    }

    ctx.scale(scale, scale);

    if (!isDiscovered) {
      ctx.filter = 'grayscale(100%) brightness(35%) opacity(0.45)';
    } else if (isShiny) {
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 12;
    }

    try {
      const mockFish = new Fish(species, new Vector2(0, 0), isShiny);
      mockFish.animTime = 0.8;
      mockFish.tailSpeed = 0.5;
      mockFish.renderSpecies(ctx, dt);

      if (isShiny) {
        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('✦', -24, -14);
        ctx.fillText('✦', 20, -12);
        ctx.fillText('✦', -10, 16);
      }
    } catch (err) {
      console.warn('Fish preview render error:', err);
    }

    ctx.restore();
  }
}
