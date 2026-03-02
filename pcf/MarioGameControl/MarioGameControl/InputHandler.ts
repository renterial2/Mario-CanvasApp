// ============================================================
// InputHandler.ts – Keyboard + touch virtual gamepad
// Handles both desktop keyboard and mobile touch controls
// ============================================================

export interface InputState {
  left:  boolean;
  right: boolean;
  jump:  boolean;
  run:   boolean;
  jumpPressed: boolean;   // true only on the first frame of press
  start: boolean;         // start/restart
  mute:  boolean;         // toggle mute (M key)
}

// Touch zone IDs for virtual D-pad
const enum Zone { LEFT, RIGHT, JUMP, RUN, NONE }

export class InputHandler {
  public state: InputState = {
    left: false, right: false, jump: false, run: false,
    jumpPressed: false, start: false, mute: false,
  };

  private prevJump = false;
  private activeTouches = new Map<number, Zone>(); // touchId → zone

  // ── Layout constants for virtual buttons (updated each frame) ─────
  private btnLeft!:  DOMRect;
  private btnRight!: DOMRect;
  private btnJump!:  DOMRect;
  private btnRun!:   DOMRect;

  constructor(private canvas: HTMLCanvasElement) {
    this.onKeyDown   = this.onKeyDown.bind(this);
    this.onKeyUp     = this.onKeyUp.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchMove  = this.onTouchMove.bind(this);
    this.onTouchEnd   = this.onTouchEnd.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup',   this.onKeyUp);
    canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    canvas.addEventListener('touchmove',  this.onTouchMove,  { passive: false });
    canvas.addEventListener('touchend',   this.onTouchEnd,   { passive: false });
    canvas.addEventListener('touchcancel',this.onTouchEnd,   { passive: false });
  }

  /** Call once per frame to compute jumpPressed edge */
  update(): void {
    this.state.jumpPressed = this.state.jump && !this.prevJump;
    this.prevJump = this.state.jump;
    this.state.mute  = false;   // edge flags reset each frame
    this.state.start = false;
  }

  /** Update button layout based on current canvas CSS size */
  updateLayout(cssW: number, cssH: number): void {
    const BW = Math.round(cssW * 0.14);    // button width
    const BH = Math.round(cssW * 0.14);    // button height (square)
    const bottom = cssH - BH - 12;
    const pad = 12;

    this.btnLeft  = new DOMRect(pad,          bottom,   BW,  BH);
    this.btnRight = new DOMRect(pad + BW + 8, bottom,   BW,  BH);
    this.btnRun   = new DOMRect(cssW - (BW * 2 + 8 + pad), bottom, BW, BH);
    this.btnJump  = new DOMRect(cssW - BW - pad,           bottom, BW, BH);
  }

  // ── Keyboard ──────────────────────────────────────────────────────
  private onKeyDown(e: KeyboardEvent): void {
    switch (e.code) {
      case 'ArrowLeft':  case 'KeyA': this.state.left  = true;  break;
      case 'ArrowRight': case 'KeyD': this.state.right = true;  break;
      case 'ArrowUp': case 'Space': case 'KeyW': case 'KeyZ':
        this.state.jump = true;
        e.preventDefault();
        break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyX':
        this.state.run = true;
        break;
      case 'Enter':      this.state.start = true;   break;
      case 'KeyM':       this.state.mute  = true;   break;
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    switch (e.code) {
      case 'ArrowLeft':  case 'KeyA': this.state.left  = false; break;
      case 'ArrowRight': case 'KeyD': this.state.right = false; break;
      case 'ArrowUp': case 'Space': case 'KeyW': case 'KeyZ':
        this.state.jump = false;
        break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyX':
        this.state.run = false;
        break;
    }
  }

  // ── Touch ─────────────────────────────────────────────────────────
  private getZone(x: number, y: number): Zone {
    if (this.inRect(x, y, this.btnLeft))  return Zone.LEFT;
    if (this.inRect(x, y, this.btnRight)) return Zone.RIGHT;
    if (this.inRect(x, y, this.btnJump))  return Zone.JUMP;
    if (this.inRect(x, y, this.btnRun))   return Zone.RUN;
    return Zone.NONE;
  }

  private inRect(x: number, y: number, r: DOMRect): boolean {
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  private getTouchPos(touch: Touch): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    };
  }

  private applyZone(zone: Zone, active: boolean): void {
    if (zone === Zone.LEFT)  this.state.left  = active;
    if (zone === Zone.RIGHT) this.state.right = active;
    if (zone === Zone.JUMP)  this.state.jump  = active;
    if (zone === Zone.RUN)   this.state.run   = active;
  }

  private onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    Array.from(e.changedTouches).forEach(t => {
      const pos  = this.getTouchPos(t);
      const zone = this.getZone(pos.x, pos.y);
      this.activeTouches.set(t.identifier, zone);
      this.applyZone(zone, true);
    });
  }

  private onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    Array.from(e.changedTouches).forEach(t => {
      const oldZone = this.activeTouches.get(t.identifier) ?? Zone.NONE;
      const pos     = this.getTouchPos(t);
      const newZone = this.getZone(pos.x, pos.y);
      if (oldZone !== newZone) {
        this.applyZone(oldZone, false);
        this.applyZone(newZone, true);
        this.activeTouches.set(t.identifier, newZone);
      }
    });
  }

  private onTouchEnd(e: TouchEvent): void {
    e.preventDefault();
    Array.from(e.changedTouches).forEach(t => {
      const zone = this.activeTouches.get(t.identifier) ?? Zone.NONE;
      this.applyZone(zone, false);
      this.activeTouches.delete(t.identifier);
    });
  }

  // ── Render virtual gamepad on canvas ──────────────────────────────
  renderControls(
    ctx: CanvasRenderingContext2D,
    cssW: number, cssH: number,
    dpr: number,
  ): void {
    const s = dpr;

    const drawBtn = (
      r: DOMRect,
      label: string,
      pressed: boolean,
    ) => {
      const x = r.left * s, y = r.top * s, w = r.width * s, h = r.height * s;
      ctx.save();
      ctx.globalAlpha = pressed ? 0.75 : 0.40;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2 * s;

      // Rounded rect
      const rad = 10 * s;
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = pressed ? 1.0 : 0.70;
      ctx.fillStyle = '#000000';
      ctx.font = `bold ${Math.round(16 * s)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, y + h / 2);
      ctx.restore();
    };

    drawBtn(this.btnLeft,  '◀', this.state.left);
    drawBtn(this.btnRight, '▶', this.state.right);
    drawBtn(this.btnRun,   'B',  this.state.run);
    drawBtn(this.btnJump,  'A',  this.state.jump);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup',   this.onKeyUp);
    this.canvas.removeEventListener('touchstart',  this.onTouchStart);
    this.canvas.removeEventListener('touchmove',   this.onTouchMove);
    this.canvas.removeEventListener('touchend',    this.onTouchEnd);
    this.canvas.removeEventListener('touchcancel', this.onTouchEnd);
  }
}
