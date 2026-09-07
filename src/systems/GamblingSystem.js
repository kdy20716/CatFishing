/**
 * 🎲 Gambling Boat & Wagering Management System
 * Handles spawn scheduling, fish wagering transactions, and payouts
 */
import { GamblerBoat } from '../entities/GamblerBoat.js?v=8.1.0';

export class GamblingSystem {
  constructor(economy, soundEngine, hud, environment = null) {
    this.economy = economy;
    this.sound = soundEngine;
    this.hud = hud;
    this.environment = environment;

    this.boat = new GamblerBoat();

    // Nightly spawn rules: Appears EVERY night!
    this.currentSeason = this.environment ? this.environment.season : 'spring';
    this.spawnedThisNight = false;

    // Night detection & spawn timing
    this.nightCheckTimer = 5.0;
    this.isNightSpawnScheduled = false;
    this.nightSpawnDelay = 0;
    this.isCheatSpawn = false;
    this.hasExperiencedNight = false;
    this.isGuestMode = false; // When true (guest in multiplayer), boat state strictly mirrors host

    this.onBoatSpawnCallback = null;
    this.onBoatDespawnCallback = null;
    this.onMorningDeparture = null;
  }

  setEnvironment(env) {
    this.environment = env;
    if (env) {
      this.currentSeason = env.season;
    }
  }

  /**
   * Synchronize boat position & status from Host in multiplayer
   */
  syncFromHostBoat(boatData) {
    if (!boatData) return;
    if (boatData.isActive) {
      if (!this.boat.isActive) {
        this.isCheatSpawn = !!boatData.isCheat;
        this.hasExperiencedNight = true;
        this.boat.spawn(boatData.x, boatData.remainingTime || 360);
      } else {
        if (typeof boatData.x === 'number' && Math.abs(this.boat.pos.x - boatData.x) > 4) {
          this.boat.pos.x = boatData.x;
        }
        if (typeof boatData.remainingTime === 'number') {
          this.boat.remainingTime = boatData.remainingTime;
        }
      }
    } else {
      if (this.boat.isActive) {
        this.boat.despawn();
      }
    }
  }

  update(dt, waterSurfaceY, playerCatPos) {
    // 1. Season change detection
    if (this.environment) {
      const activeSeason = this.environment.season;
      if (activeSeason && activeSeason !== this.currentSeason) {
        this.currentSeason = activeSeason;
        console.log(`[GamblingSystem] Season changed to ${activeSeason}.`);
      }
    }

    // 2. Update boat entity
    const wasActive = this.boat.isActive;
    this.boat.update(dt, waterSurfaceY, playerCatPos);

    if (wasActive && !this.boat.isActive) {
      // Natural duration timeout
      this.hud.showNotification('🌊 도박 어선냥이가 닻을 올리고 먼 바다로 떠났습니다냥!', '💨');
      if (typeof this.onBoatDespawnCallback === 'function') {
        this.onBoatDespawnCallback({ isActive: false });
      }
    }

    // 3. Night vs Morning Lifecycle Rules (Disabled for guests; host is master)
    if (this.isGuestMode) {
      return;
    }

    if (this.environment) {
      const isNight = (this.environment.timeOfDay === 'night');

      // A. Morning Arrival Check: Departs when morning arrives after experiencing night
      if (isNight) {
        this.hasExperiencedNight = true;
        this.hasTriggeredMorningDeparture = false;
      } else if (!isNight && this.boat.isActive && this.hasExperiencedNight) {
        if (!this.hasTriggeredMorningDeparture) {
          this.hasTriggeredMorningDeparture = true;
          this.isCheatSpawn = false;
          if (typeof this.onMorningDeparture === 'function') {
            this.onMorningDeparture();
          } else {
            this.boat.despawn();
            this.hud.showNotification('☀️ 날이 밝아와 도박 어선냥이가 닻을 올리고 떠났습니다냥! (밤에 다시 찾아옵니다)', '🌅');
          }
        }
      }

      // B. Night Spawn Scheduling: Spawns EVERY night!
      if (isNight && !this.boat.isActive && !this.spawnedThisNight) {
        if (!this.isNightSpawnScheduled) {
          this.isNightSpawnScheduled = true;
          // Spawn after 8 to 16 seconds of night falling
          this.nightSpawnDelay = 8 + Math.random() * 8;
        } else {
          this.nightSpawnDelay -= dt;
          if (this.nightSpawnDelay <= 0) {
            this.spawnedThisNight = true;
            this.triggerSpawn();
            this.isNightSpawnScheduled = false;
          }
        }
      } else if (!isNight) {
        this.isNightSpawnScheduled = false;
        this.spawnedThisNight = false;
      }
    }
  }

  /**
   * Trigger Spawn
   * @param {number|null} explicitX
   * @param {number} duration
   * @param {boolean} isCheat - If true, bypasses initial night check
   */
  triggerSpawn(explicitX = null, duration = 360, isCheat = false) {
    this.isCheatSpawn = isCheat;
    this.hasExperiencedNight = (this.environment && this.environment.timeOfDay === 'night');
    this.hasTriggeredMorningDeparture = false;
    this.boat.spawn(explicitX, duration);
    const distM = Math.max(0, Math.round((this.boat.pos.x - 200) / 20));

    this.hud.showNotification(
      `🏴‍☠️ [심야 도박 어선]이 부두 인근 약 ${distM.toLocaleString()}m 해역에 정박했습니다냥! (🌙 매일 밤 출현) 🎲`,
      '🎰'
    );
    this.sound.playCoin();

    if (typeof this.onBoatSpawnCallback === 'function') {
      this.onBoatSpawnCallback({
        isActive: true,
        x: Math.round(this.boat.pos.x),
        remainingTime: Math.round(duration),
        isCheat: this.isCheatSpawn
      });
    }
  }

  /**
   * Process Fish Wager
   */
  resolveFishWager(basketId, betChoice, rouletteResult) {
    const fish = this.economy.caughtFishBasket.find(f => f.basketId === basketId);
    if (!fish) {
      return { success: false, error: 'NO_FISH' };
    }

    const isWin = (betChoice === rouletteResult.color);
    const fishBaseValue = fish.price || 50;

    if (isWin) {
      let multiplier = 2;
      let isJackpot = false;

      if (betChoice === 'green') {
        multiplier = 30; // 🌟 30x Jackpot on Green 0!
        isJackpot = true;
      }

      const winGold = Math.round(fishBaseValue * multiplier);
      this.economy.addGold(winGold);
      this.economy.removeFishFromBasket(basketId);

      return {
        success: true,
        isWin: true,
        betChoice,
        resultColor: rouletteResult.color,
        resultNumber: rouletteResult.number,
        multiplier,
        winGold,
        isJackpot,
        fishName: fish.name || fish.speciesName || '물고기',
        fishBaseValue: fishBaseValue,
        isShiny: fish.isShiny
      };
    } else {
      this.economy.removeFishFromBasket(basketId);

      return {
        success: true,
        isWin: false,
        betChoice,
        resultColor: rouletteResult.color,
        resultNumber: rouletteResult.number,
        lostGold: fishBaseValue,
        fishName: fish.name || fish.speciesName || '물고기',
        fishBaseValue: fishBaseValue
      };
    }
  }

  /**
   * Process Gold Wager
   */
  resolveGoldWager(amount, betChoice, rouletteResult) {
    if (this.economy.gold < amount) {
      return { success: false, error: 'NO_GOLD' };
    }

    this.economy.spendGold(amount);
    const isWin = (betChoice === rouletteResult.color);

    if (isWin) {
      const multiplier = (betChoice === 'green') ? 30 : 2;
      const winGold = amount * multiplier;
      this.economy.addGold(winGold);

      return {
        success: true,
        isWin: true,
        betChoice,
        resultColor: rouletteResult.color,
        resultNumber: rouletteResult.number,
        multiplier,
        winGold,
        isJackpot: (betChoice === 'green')
      };
    } else {
      return {
        success: true,
        isWin: false,
        betChoice,
        resultColor: rouletteResult.color,
        resultNumber: rouletteResult.number,
        lostGold: amount
      };
    }
  }

  /**
   * Process Rust Big Wheel Fish Wager
   * Multipliers: 1 -> 2x, 3 -> 4x, 5 -> 6x, 10 -> 11x, 20 -> 21x
   */
  resolveRustFishWager(basketId, targetNumber, wheelResultNumber) {
    const fish = this.economy.caughtFishBasket.find(f => f.basketId === basketId);
    if (!fish) {
      return { success: false, error: 'NO_FISH' };
    }

    const isWin = (targetNumber === wheelResultNumber);
    const fishBaseValue = fish.price || 50;
    const multipliers = { 1: 2, 3: 3, 5: 5, 10: 10, 20: 20 };
    const multiplier = multipliers[targetNumber] || 2;
    const isJackpot = (targetNumber === 20 && isWin);

    if (isWin) {
      const winGold = Math.round(fishBaseValue * multiplier);
      this.economy.addGold(winGold);
      this.economy.removeFishFromBasket(basketId);

      return {
        success: true,
        isWin: true,
        targetNumber,
        resultNumber: wheelResultNumber,
        multiplier,
        winGold,
        isJackpot,
        fishName: fish.name || fish.speciesName || '물고기',
        fishBaseValue: fishBaseValue,
        isShiny: fish.isShiny
      };
    } else {
      this.economy.removeFishFromBasket(basketId);

      return {
        success: true,
        isWin: false,
        targetNumber,
        resultNumber: wheelResultNumber,
        lostGold: fishBaseValue,
        fishName: fish.name || fish.speciesName || '물고기',
        fishBaseValue: fishBaseValue
      };
    }
  }

  /**
   * Process Rust Big Wheel Gold Wager
   */
  resolveRustGoldWager(amount, targetNumber, wheelResultNumber) {
    if (this.economy.gold < amount) {
      return { success: false, error: 'NO_GOLD' };
    }

    this.economy.spendGold(amount);
    const isWin = (targetNumber === wheelResultNumber);
    const multipliers = { 1: 2, 3: 3, 5: 5, 10: 10, 20: 20 };
    const multiplier = multipliers[targetNumber] || 2;
    const isJackpot = (targetNumber === 20 && isWin);

    if (isWin) {
      const winGold = Math.round(amount * multiplier);
      this.economy.addGold(winGold);

      return {
        success: true,
        isWin: true,
        targetNumber,
        resultNumber: wheelResultNumber,
        multiplier,
        winGold,
        isJackpot
      };
    } else {
      return {
        success: true,
        isWin: false,
        targetNumber,
        resultNumber: wheelResultNumber,
        lostGold: amount
      };
    }
  }
}
