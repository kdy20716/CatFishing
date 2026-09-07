/**
 * 🎡 Rust Bandit Camp Big Wheel Physics & Canvas Renderer
 * Faithfully recreates the 25-sector fortune wheel from Rust:
 * Sectors: [20, 1, 3, 1, 5, 1, 3, 1, 10, 1, 3, 1, 5, 1, 5, 1, 3, 1, 10, 1, 3, 1, 5, 1, 3]
 * 
 * Payout Multipliers:
 *  - 1  (12 slots, 48%): 2x (1:1 payout)
 *  - 3  (6 slots,  24%): 4x (3:1 payout)
 *  - 5  (4 slots,  16%): 6x (5:1 payout)
 *  - 10 (2 slots,   8%): 11x (10:1 payout)
 *  - 20 (1 slot,    4%): 21x (20:1 jackpot)
 */

export const RUST_WHEEL_SECTORS = [
  { number: 20, color: '#dc2626', bgGrad: ['#ef4444', '#b91c1c'], textCol: '#ffffff', label: '20', multiplier: 20 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 5,  color: '#0284c7', bgGrad: ['#38bdf8', '#0369a1'], textCol: '#ffffff', label: '5',  multiplier: 5 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 10, color: '#9333ea', bgGrad: ['#c084fc', '#7e22ce'], textCol: '#ffffff', label: '10', multiplier: 10 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 5,  color: '#0284c7', bgGrad: ['#38bdf8', '#0369a1'], textCol: '#ffffff', label: '5',  multiplier: 5 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 5,  color: '#0284c7', bgGrad: ['#38bdf8', '#0369a1'], textCol: '#ffffff', label: '5',  multiplier: 5 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 10, color: '#9333ea', bgGrad: ['#c084fc', '#7e22ce'], textCol: '#ffffff', label: '10', multiplier: 10 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 5,  color: '#0284c7', bgGrad: ['#38bdf8', '#0369a1'], textCol: '#ffffff', label: '5',  multiplier: 5 },
  { number: 1,  color: '#eab308', bgGrad: ['#fde047', '#ca8a04'], textCol: '#1e1b4b', label: '1',  multiplier: 2 },
  { number: 3,  color: '#16a34a', bgGrad: ['#22c55e', '#15803d'], textCol: '#ffffff', label: '3',  multiplier: 3 }
];

export class RustWheelPhysics {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;

    // Dimensions
    this.cx = 175;
    this.cy = 175;
    this.radius = 160;
    this.innerHubRadius = 60;
    this.centerAxleRadius = 18;

    // Wheel rotation state
    this.wheelAngle = 0; // In radians
    this.angularVelocity = 0; // In radians per second
    this.isSpinning = false;

    // Peg / Sector properties (25 segments)
    this.numSectors = RUST_WHEEL_SECTORS.length;
    this.stepAngle = (Math.PI * 2) / this.numSectors; // 14.4 degrees

    // Flapper pointer state (Mounted at top center: 12 o'clock = -PI/2)
    this.flapperAngle = 0; // Deflection from neutral in radians
    this.flapperVelocity = 0;
    this.lastPegIndex = -1;

    // Settled outcome
    this.settledSector = null;

    // Callbacks
    this.onPegTick = null; // (intensity) => void
    this.onSettled = null; // (sector) => void

    // Highlight winning slot after settle
    this.highlightTimer = 0;
  }

  resize(width, height) {
    if (!this.canvas) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.cx = width / 2;
    this.cy = height / 2;
    this.radius = Math.min(width, height) * 0.44;
    this.innerHubRadius = this.radius * 0.38;
    this.centerAxleRadius = this.radius * 0.12;
  }

  /**
   * Spin the wheel in counter-clockwise direction (aligned with flapper motion)
   * @param {number|null} predeterminedSectorIndex - Optional predetermined winning sector index (0 to 24)
   * @param {number} spinDuration - Duration in seconds for predetermined spin
   */
  spin(predeterminedSectorIndex = null, spinDuration = 4.5) {
    this.isSpinning = true;
    this.settledSector = null;
    this.highlightTimer = 0;
    this.flapperAngle = 0;
    this.flapperVelocity = 0;

    if (predeterminedSectorIndex !== null && predeterminedSectorIndex >= 0 && predeterminedSectorIndex < this.numSectors) {
      this.isPredetermined = true;
      this.predeterminedTarget = predeterminedSectorIndex;
      this.spinDuration = Math.max(3.0, spinDuration);
      this.spinElapsedTime = 0;
      this.startWheelAngle = this.wheelAngle;

      // Calculate counter-clockwise rotation delta (decreasing angle)
      // Final angle satisfies: ((-finalAngle) % 2PI + 2PI) % 2PI = target * stepAngle
      const targetMod = ((-predeterminedSectorIndex * this.stepAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const startMod = ((this.startWheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let diff = startMod - targetMod;
      if (diff < 0) diff += Math.PI * 2;
      // Spin at least 4 full counter-clockwise turns plus target offset
      this.totalDeltaAngle = -(4 * Math.PI * 2 + diff);
      this.angularVelocity = Math.abs(this.totalDeltaAngle / this.spinDuration) * 3.0;
    } else {
      this.isPredetermined = false;
      this.predeterminedTarget = null;
      // Initial angular velocity for free counter-clockwise spin (18 to 26 rad/s)
      this.angularVelocity = 18.0 + Math.random() * 8.0;
    }
  }

  /**
   * Physics Update
   * @param {number} dt Delta time in seconds
   */
  update(dt) {
    if (this.highlightTimer > 0) {
      this.highlightTimer += dt;
    }

    if (!this.isSpinning) {
      // Idle spring back for flapper
      this.flapperAngle += (0 - this.flapperAngle) * Math.min(1, dt * 15);
      return;
    }

    if (this.isPredetermined) {
      // --- Predetermined Target Spin (Smooth Ease-Out Deceleration) ---
      this.spinElapsedTime += dt;
      const progress = Math.min(1.0, this.spinElapsedTime / this.spinDuration);
      // Cubic ease-out curve
      const eased = 1.0 - Math.pow(1.0 - progress, 3.0);
      this.wheelAngle = this.startWheelAngle + this.totalDeltaAngle * eased;

      // Instantaneous angular velocity derivative for flapper deflection and sound ticks
      const remainingFactor = Math.pow(1.0 - progress, 2.0);
      this.angularVelocity = Math.abs(this.totalDeltaAngle / this.spinDuration) * 3.0 * remainingFactor;

      if (progress >= 1.0) {
        this.angularVelocity = 0;
        this.isSpinning = false;
        this.flapperAngle = 0;

        this.settledSector = {
          ...RUST_WHEEL_SECTORS[this.predeterminedTarget],
          index: this.predeterminedTarget
        };
        this.highlightTimer = 0.01;

        if (typeof this.onSettled === 'function') {
          this.onSettled(this.settledSector);
        }
      }
    } else {
      // --- Free Physical Spin (Counter-Clockwise with Dynamic Friction) ---
      const friction = 0.988 - (this.angularVelocity < 4.0 ? 0.008 : 0.0);
      this.angularVelocity *= Math.pow(friction, dt * 60);

      // Rotate wheel counter-clockwise (decreasing angle)
      this.wheelAngle -= this.angularVelocity * dt;

      // Settle Check
      if (this.angularVelocity < 0.08) {
        this.angularVelocity = 0;
        this.isSpinning = false;
        this.flapperAngle = 0;

        // Calculate sector currently at 12 o'clock (-Math.PI / 2)
        const angle = ((-this.wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const winningIndex = Math.floor((angle + this.stepAngle / 2) / this.stepAngle) % this.numSectors;

        this.settledSector = {
          ...RUST_WHEEL_SECTORS[winningIndex],
          index: winningIndex
        };
        this.highlightTimer = 0.01;

        if (typeof this.onSettled === 'function') {
          this.onSettled(this.settledSector);
        }
      }
    }

    // Peg collision detection with top flapper (-Math.PI / 2)
    // Relative angle of pointer in wheel's local space
    const normRel = ((-this.wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const pegFloat = (normRel + this.stepAngle / 2) / this.stepAngle;
    const currentPeg = Math.floor(pegFloat);

    // Check if a peg just passed under the pointer
    if (currentPeg !== this.lastPegIndex) {
      this.lastPegIndex = currentPeg;

      // Deflect flapper in direction of wheel rotation (counter-clockwise pushes tip to the left)
      const hitIntensity = Math.min(1.0, this.angularVelocity / 12.0);
      this.flapperAngle = 0.42 * hitIntensity;

      if (typeof this.onPegTick === 'function') {
        this.onPegTick(hitIntensity);
      }
    } else {
      // Spring back flapper towards resting position
      this.flapperAngle += (0 - this.flapperAngle) * Math.min(1, dt * 24);
    }
  }

  /**
   * Draw the authentic Big Fortune Wheel
   */
  draw() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const cx = this.cx;
    const cy = this.cy;
    const r = this.radius;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();

    // 1. Wheel Outer Shadow
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.filter = 'blur(10px)';
    ctx.fill();
    ctx.filter = 'none';

    // 2. Heavy Rusted Steel Outer Rim
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    const rimGrad = ctx.createRadialGradient(cx, cy, r - 6, cx, cy, r + 10);
    rimGrad.addColorStop(0, '#332724');
    rimGrad.addColorStop(0.5, '#4a3832');
    rimGrad.addColorStop(0.8, '#2a1f1c');
    rimGrad.addColorStop(1, '#1a1311');
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5a423a';
    ctx.stroke();

    // 3. Draw 25 Wheel Sectors
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.wheelAngle);

    // --- PASS 1: Draw All 25 Wedge Backgrounds First (Never overlap text) ---
    for (let i = 0; i < this.numSectors; i++) {
      const sector = RUST_WHEEL_SECTORS[i];
      const midAngle = -Math.PI / 2 + i * this.stepAngle;
      const startAngle = midAngle - this.stepAngle / 2;
      const endAngle = midAngle + this.stepAngle / 2;

      // Sector Wedge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, startAngle, endAngle);
      ctx.closePath();

      // Sector Gradient
      const secGrad = ctx.createRadialGradient(0, 0, this.innerHubRadius, 0, 0, r);
      secGrad.addColorStop(0, sector.bgGrad[0]);
      secGrad.addColorStop(1, sector.bgGrad[1]);
      ctx.fillStyle = secGrad;
      ctx.fill();

      // Sector Border Line
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(30, 20, 15, 0.85)';
      ctx.stroke();
    }

    // --- PASS 2: Draw Numbers in Center of Each Sector (Crisp, Clear, Correct Position) ---
    const textRadius = r * 0.73;

    for (let i = 0; i < this.numSectors; i++) {
      const sector = RUST_WHEEL_SECTORS[i];
      const midAngle = -Math.PI / 2 + i * this.stepAngle;

      ctx.save();
      // Rotate to the center of this sector
      ctx.rotate(midAngle);
      // Move out along sector centerline to text position
      ctx.translate(textRadius, 0);
      // Rotate 90 deg so text stands upright facing outer rim
      ctx.rotate(Math.PI / 2);

      ctx.fillStyle = sector.textCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (sector.number === 20) {
        ctx.font = '900 15px -apple-system, BlinkMacSystemFont, "Pretendard", "Arial Black", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.strokeText('20', 0, 0);
        ctx.fillText('20', 0, 0);
      } else if (sector.number === 10) {
        ctx.font = '900 14px -apple-system, BlinkMacSystemFont, "Pretendard", "Arial Black", sans-serif';
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = '#000000';
        ctx.strokeText('10', 0, 0);
        ctx.fillText('10', 0, 0);
      } else {
        ctx.font = '900 15px -apple-system, BlinkMacSystemFont, "Pretendard", "Arial Black", sans-serif';
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = sector.number === 1 ? '#713f12' : '#000000';
        ctx.strokeText(sector.label, 0, 0);
        ctx.fillText(sector.label, 0, 0);
      }

      ctx.restore();
    }

    // --- PASS 3: Sector Boundary Pegs (Metal Pins near outer edge) ---
    for (let i = 0; i < this.numSectors; i++) {
      const pegAngle = -Math.PI / 2 + i * this.stepAngle - this.stepAngle / 2;
      const px = Math.cos(pegAngle) * (r - 2);
      const py = Math.sin(pegAngle) * (r - 2);

      // Peg Base
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1410';
      ctx.fill();

      // Shiny Metal Pin
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
    }

    // --- PASS 4: Winning Slot Highlight when settled ---
    if (this.settledSector && this.highlightTimer > 0) {
      const winIdx = this.settledSector.index;
      const winMidAngle = -Math.PI / 2 + winIdx * this.stepAngle;
      const winStartAngle = winMidAngle - this.stepAngle / 2;
      const winEndAngle = winMidAngle + this.stepAngle / 2;
      const alpha = Math.sin(this.highlightTimer * 10) * 0.4 + 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r + 2, winStartAngle, winEndAngle);
      ctx.closePath();
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, alpha)})`;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore(); // Restore wheel rotation transform

    // 5. Central Distressed Steel Hub (White-ish rusted plate with 4 welded crossbars)
    // Base hub circle
    ctx.beginPath();
    ctx.arc(cx, cy, this.innerHubRadius, 0, Math.PI * 2);
    const hubGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.innerHubRadius);
    hubGrad.addColorStop(0, '#e5e5e5');
    hubGrad.addColorStop(0.65, '#c4b5a5');
    hubGrad.addColorStop(0.9, '#785d4f');
    hubGrad.addColorStop(1, '#3b2820');
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#291b15';
    ctx.stroke();

    // Welded cross braces on the center plate (as seen in Rust screenshot)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.wheelAngle); // Braces rotate with wheel!

    ctx.strokeStyle = '#4a372f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    // Horizontal beam
    ctx.moveTo(-this.innerHubRadius + 4, 0);
    ctx.lineTo(this.innerHubRadius - 4, 0);
    // Vertical beam
    ctx.moveTo(0, -this.innerHubRadius + 4);
    ctx.lineTo(0, this.innerHubRadius - 4);
    ctx.stroke();

    // Rivets around inner hub
    for (let a = 0; a < 8; a++) {
      const angle = (a * Math.PI * 2) / 8;
      const rx = Math.cos(angle) * (this.innerHubRadius - 8);
      const ry = Math.sin(angle) * (this.innerHubRadius - 8);
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#261b17';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx - 0.5, ry - 0.5, 1, 0, Math.PI * 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
    }
    ctx.restore();

    // Center Axle Hub Cap
    ctx.beginPath();
    ctx.arc(cx, cy, this.centerAxleRadius, 0, Math.PI * 2);
    const axleGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, this.centerAxleRadius);
    axleGrad.addColorStop(0, '#78716c');
    axleGrad.addColorStop(0.5, '#44403c');
    axleGrad.addColorStop(1, '#1c1917');
    ctx.fillStyle = axleGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();

    // Center Bolt
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();

    // 6. Top Flapper Pointer (Rust-colored metal triangular pointer mounted at 12 o'clock)
    const pointerPivotX = cx;
    const pointerPivotY = cy - r - 10;
    const pointerLength = 26;

    ctx.save();
    ctx.translate(pointerPivotX, pointerPivotY);
    ctx.rotate(this.flapperAngle);

    // Metal Mounting Bracket
    ctx.beginPath();
    ctx.rect(-10, -8, 20, 10);
    ctx.fillStyle = '#1c1917';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Downward Pointing Rust Arrow / Flapper
    ctx.beginPath();
    ctx.moveTo(0, pointerLength);
    ctx.lineTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.closePath();

    const ptrGrad = ctx.createLinearGradient(-8, 0, 8, pointerLength);
    ptrGrad.addColorStop(0, '#ea580c');
    ptrGrad.addColorStop(0.5, '#c2410c');
    ptrGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = ptrGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fed7aa';
    ctx.stroke();

    // Pivot Pin
    ctx.beginPath();
    ctx.arc(0, 3, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();

    ctx.restore();

    // 7. Winning Slot Flash Highlight
    if (this.settledSector && this.highlightTimer > 0) {
      const alpha = Math.sin(this.highlightTimer * 10) * 0.4 + 0.4;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0, alpha)})`;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
