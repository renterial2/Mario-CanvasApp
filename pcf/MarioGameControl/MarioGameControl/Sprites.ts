// ============================================================
// Sprites.ts – Programmatic pixel-art renderer
// All sprites are drawn with canvas 2D API (no binary assets)
// Colour palette matches the original NES Super Mario Bros.
// ============================================================

import { TileType } from './LevelData';

// ── NES colour palette (key colours) ─────────────────────────────────
const C = {
  SKY:         '#5C94FC',
  GROUND_TOP:  '#E06C10',
  GROUND_FILL: '#C84C0C',
  GROUND_DARK: '#A83808',
  BRICK:       '#C84C0C',
  BRICK_LINE:  '#8C1800',
  QBLOCK_YEL:  '#FAB000',
  QBLOCK_ORG:  '#F87858',
  QBLOCK_MARK: '#FFFFFF',
  USED_BLOCK:  '#8C6930',
  PIPE_GRN:    '#00A800',
  PIPE_LIGHT:  '#54FC4E',
  PIPE_DARK:   '#007000',
  MARIO_HAT:   '#CC0000',
  MARIO_SKIN:  '#FAB000',
  MARIO_SHIRT: '#0000CC',
  MARIO_SHOES: '#8B4513',
  MARIO_HAIR:  '#6B3A2A',
  GOOMBA_BR:   '#C84C0C',
  GOOMBA_DARK: '#8B2500',
  GOOMBA_FOOT: '#723000',
  KOOPA_GRN:   '#005000',
  KOOPA_SHELL: '#007800',
  KOOPA_SKIN:  '#FFDD00',
  CLOUD_WHITE: '#FFFFFF',
  CLOUD_LINE:  '#CCCCCC',
  HILL_GRN:    '#00A800',
  HILL_DARK:   '#007000',
  BUSH_GRN:    '#005000',
  COIN_YEL:    '#FAB000',
  COIN_LIGHT:  '#FFFF00',
  FLAG_POLE:   '#888888',
  FLAG_GRN:    '#00A800',
  CASTLE_GRY:  '#8C8CA0',
  CASTLE_DARK: '#504060',
  WHITE:       '#FFFFFF',
  BLACK:       '#000000',
  TRANSP:      'rgba(0,0,0,0)',
};

export class SpriteRenderer {
  private scale: number;

  constructor(scale: number) {
    this.scale = scale;
  }

  setScale(s: number) { this.scale = s; }

  // ── Shorthand pixel-block fill ─────────────────────────────────────
  private px(
    ctx: CanvasRenderingContext2D,
    col: string,
    gx: number, gy: number,  // grid position in pixels (pre-scaled)
    w: number, h: number,
  ): void {
    const s = this.scale;
    ctx.fillStyle = col;
    ctx.fillRect(gx * s, gy * s, w * s, h * s);
  }

  // ── Tiles ──────────────────────────────────────────────────────────

  drawTile(
    ctx: CanvasRenderingContext2D,
    tile: number,
    px: number,   // screen pixel X (already scaled)
    py: number,   // screen pixel Y (already scaled)
    tileRenderSize: number,
    frame: number = 0,
  ): void {
    const T = tileRenderSize;
    ctx.save();
    ctx.translate(px, py);

    switch (tile) {
      case TileType.GROUND:
        this.drawGroundTile(ctx, T);
        break;
      case TileType.BRICK:
        this.drawBrickTile(ctx, T);
        break;
      case TileType.QCOIN:
      case TileType.QPOWER:
        this.drawQuestionTile(ctx, T, frame);
        break;
      case TileType.USED:
        this.drawUsedTile(ctx, T);
        break;
      case TileType.PIPE_TL:
        this.drawPipeTL(ctx, T);
        break;
      case TileType.PIPE_TR:
        this.drawPipeTR(ctx, T);
        break;
      case TileType.PIPE_BL:
        this.drawPipeBL(ctx, T);
        break;
      case TileType.PIPE_BR:
        this.drawPipeBR(ctx, T);
        break;
      case TileType.STAIR:
        this.drawStairTile(ctx, T);
        break;
      case TileType.CASTLE:
        this.drawCastleTile(ctx, T);
        break;
      case TileType.FLAG:
        this.drawFlagPoleTile(ctx, T);
        break;
    }
    ctx.restore();
  }

  private drawGroundTile(ctx: CanvasRenderingContext2D, T: number): void {
    // Top highlight row
    ctx.fillStyle = C.GROUND_TOP;
    ctx.fillRect(0, 0, T, T * 0.1875);
    // Main fill
    ctx.fillStyle = C.GROUND_FILL;
    ctx.fillRect(0, T * 0.1875, T, T * 0.625);
    // Dark base
    ctx.fillStyle = C.GROUND_DARK;
    ctx.fillRect(0, T * 0.8125, T, T * 0.1875);
    // Grid lines
    ctx.fillStyle = C.GROUND_DARK;
    ctx.fillRect(0, T * 0.1875, T, 1);
    ctx.fillRect(T * 0.5, T * 0.1875, 1, T * 0.625);
  }

  private drawBrickTile(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.BRICK;
    ctx.fillRect(0, 0, T, T);
    ctx.fillStyle = C.BRICK_LINE;
    // Horizontal mortar lines
    ctx.fillRect(0, T * 0.375, T, 2);
    ctx.fillRect(0, T * 0.75,  T, 2);
    // Vertical mortar (offset per row)
    ctx.fillRect(T * 0.5, 0,          1, T * 0.375);
    ctx.fillRect(0,        T * 0.375,  1, T * 0.375);
    ctx.fillRect(T * 0.5, T * 0.375,  1, T * 0.375);
    ctx.fillRect(T * 0.25, T * 0.75,  1, T * 0.25);
    ctx.fillRect(T * 0.75, T * 0.75,  1, T * 0.25);
  }

  private drawQuestionTile(ctx: CanvasRenderingContext2D, T: number, frame: number): void {
    const blink = Math.floor(frame / 8) % 2 === 0;
    ctx.fillStyle = blink ? C.QBLOCK_YEL : C.QBLOCK_ORG;
    ctx.fillRect(0, 0, T, T);
    // Border
    ctx.fillStyle = C.QBLOCK_ORG;
    ctx.fillRect(0, 0, T, 2); ctx.fillRect(0, T - 2, T, 2);
    ctx.fillRect(0, 0, 2, T); ctx.fillRect(T - 2, 0, 2, T);
    // '?' character
    ctx.fillStyle = C.QBLOCK_MARK;
    const cx = T / 2, cy = T / 2;
    // Top arc
    ctx.fillRect(cx - T * 0.18, cy - T * 0.3, T * 0.38, T * 0.1);
    ctx.fillRect(cx + T * 0.08, cy - T * 0.3, T * 0.12, T * 0.12);
    ctx.fillRect(cx + T * 0.08, cy - T * 0.18, T * 0.12, T * 0.12);
    // Stem / dot
    ctx.fillRect(cx - T * 0.06, cy - T * 0.06, T * 0.12, T * 0.12);
    ctx.fillRect(cx - T * 0.06, cy + T * 0.1, T * 0.12, T * 0.1);
  }

  private drawUsedTile(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.USED_BLOCK;
    ctx.fillRect(0, 0, T, T);
    ctx.fillStyle = C.GROUND_DARK;
    ctx.fillRect(0, 0, T, 2); ctx.fillRect(0, T - 2, T, 2);
    ctx.fillRect(0, 0, 2, T); ctx.fillRect(T - 2, 0, 2, T);
  }

  private drawPipeTL(ctx: CanvasRenderingContext2D, T: number): void {
    // Top-left of pipe cap
    ctx.fillStyle = C.PIPE_LIGHT;
    ctx.fillRect(0, 0, T * 0.18, T); // left highlight
    ctx.fillStyle = C.PIPE_GRN;
    ctx.fillRect(T * 0.18, 0, T * 0.82, T);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(T * 0.7, 0, T * 0.3, T); // right shadow
    // Cap top bar
    ctx.fillStyle = C.PIPE_LIGHT;
    ctx.fillRect(0, 0, T, T * 0.15);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(0, T * 0.15, T, 2);
  }

  private drawPipeTR(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.PIPE_GRN;
    ctx.fillRect(0, 0, T * 0.82, T);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(T * 0.82, 0, T * 0.18, T);
    // Cap top bar
    ctx.fillStyle = C.PIPE_GRN;
    ctx.fillRect(0, 0, T, T * 0.15);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(0, T * 0.15, T, 2);
  }

  private drawPipeBL(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.PIPE_LIGHT;
    ctx.fillRect(T * 0.1, 0, T * 0.1, T);
    ctx.fillStyle = C.PIPE_GRN;
    ctx.fillRect(T * 0.2, 0, T * 0.6, T);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(T * 0.8, 0, T * 0.2, T);
  }

  private drawPipeBR(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.PIPE_GRN;
    ctx.fillRect(0, 0, T * 0.8, T);
    ctx.fillStyle = C.PIPE_DARK;
    ctx.fillRect(T * 0.8, 0, T * 0.2, T);
  }

  private drawStairTile(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.GROUND_FILL;
    ctx.fillRect(0, 0, T, T);
    ctx.fillStyle = C.GROUND_DARK;
    ctx.fillRect(0, 0, T, 2);
    ctx.fillRect(0, 0, 2, T);
  }

  private drawCastleTile(ctx: CanvasRenderingContext2D, T: number): void {
    ctx.fillStyle = C.CASTLE_GRY;
    ctx.fillRect(0, 0, T, T);
    ctx.fillStyle = C.CASTLE_DARK;
    ctx.fillRect(0, 0, T, 2);
    ctx.fillRect(T - 2, 0, 2, T);
    ctx.fillRect(0, T - 2, T, 2);
    // Brick texture
    ctx.fillRect(T * 0.5, 0, 1, T * 0.5);
    ctx.fillRect(0, T * 0.5, 1, T * 0.5);
    ctx.fillRect(T * 0.5, T * 0.5, 1, T * 0.5);
  }

  private drawFlagPoleTile(ctx: CanvasRenderingContext2D, T: number): void {
    // Thin pole in center
    ctx.fillStyle = C.FLAG_POLE;
    ctx.fillRect(T * 0.46, 0, T * 0.08, T);
  }

  // ── Mario sprites ──────────────────────────────────────────────────

  drawMario(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    w: number, h: number,
    state: string,
    dir: number,
    frame: number,
    invincibleFlash: boolean,
    big: boolean,
  ): void {
    if (invincibleFlash && Math.floor(frame / 3) % 2 === 1) return;

    ctx.save();
    if (dir === 1) {
      // Flip horizontally when facing left
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, y);
    }

    if (big) {
      this.drawMarioBig(ctx, w, h, state, frame);
    } else {
      this.drawMarioSmall(ctx, w, h, state, frame);
    }
    ctx.restore();
  }

  private drawMarioSmall(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
    state: string, frame: number,
  ): void {
    const animStep = Math.floor(frame / 6) % 2;
    const jumping  = state === 'jump' || state === 'fall';

    // Hat (top 6px of 16)
    ctx.fillStyle = C.MARIO_HAT;
    ctx.fillRect(W * 0.2, 0, W * 0.6, H * 0.2);
    ctx.fillRect(W * 0.06, H * 0.2, W * 0.88, H * 0.12);

    // Face / skin
    ctx.fillStyle = C.MARIO_SKIN;
    ctx.fillRect(W * 0.18, H * 0.3, W * 0.64, H * 0.18);

    // Eyes
    ctx.fillStyle = C.BLACK;
    ctx.fillRect(W * 0.18, H * 0.3, W * 0.12, H * 0.1);

    // Body (shirt)
    ctx.fillStyle = C.MARIO_SHIRT;
    ctx.fillRect(W * 0.12, H * 0.5, W * 0.76, H * 0.25);

    // Overalls (darker blue patch)
    ctx.fillStyle = C.MARIO_SHIRT;
    ctx.fillRect(W * 0.25, H * 0.5, W * 0.5, H * 0.12);

    // Legs
    ctx.fillStyle = C.MARIO_HAIR;
    if (jumping) {
      ctx.fillRect(W * 0.1,  H * 0.75, W * 0.35, H * 0.15);
      ctx.fillRect(W * 0.55, H * 0.75, W * 0.35, H * 0.15);
    } else if (animStep === 0) {
      ctx.fillRect(W * 0.1,  H * 0.75, W * 0.3, H * 0.25);
      ctx.fillRect(W * 0.6,  H * 0.75, W * 0.3, H * 0.15);
    } else {
      ctx.fillRect(W * 0.1,  H * 0.75, W * 0.3, H * 0.15);
      ctx.fillRect(W * 0.6,  H * 0.75, W * 0.3, H * 0.25);
    }

    // Shoes
    ctx.fillStyle = C.MARIO_SHOES;
    ctx.fillRect(W * 0.06, H * 0.88, W * 0.38, H * 0.12);
    ctx.fillRect(W * 0.56, H * 0.88, W * 0.38, H * 0.12);
  }

  private drawMarioBig(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
    state: string, frame: number,
  ): void {
    const animStep = Math.floor(frame / 6) % 2;
    const jumping  = state === 'jump' || state === 'fall';

    // Hat
    ctx.fillStyle = C.MARIO_HAT;
    ctx.fillRect(W * 0.2,  0,         W * 0.6, H * 0.12);
    ctx.fillRect(W * 0.06, H * 0.12, W * 0.88, H * 0.08);

    // Hair / back of head
    ctx.fillStyle = C.MARIO_HAIR;
    ctx.fillRect(W * 0.06, H * 0.2, W * 0.14, H * 0.12);

    // Face
    ctx.fillStyle = C.MARIO_SKIN;
    ctx.fillRect(W * 0.2,  H * 0.18, W * 0.64, H * 0.2);

    // Moustache
    ctx.fillStyle = C.MARIO_HAIR;
    ctx.fillRect(W * 0.2,  H * 0.32, W * 0.3,  H * 0.06);
    ctx.fillRect(W * 0.5,  H * 0.32, W * 0.3,  H * 0.06);

    // Body
    ctx.fillStyle = C.MARIO_SHIRT;
    ctx.fillRect(W * 0.1,  H * 0.38, W * 0.8, H * 0.3);

    // Overall bib
    ctx.fillStyle = C.MARIO_HAIR;
    ctx.fillRect(W * 0.28, H * 0.38, W * 0.44, H * 0.14);

    // Legs
    ctx.fillStyle = C.MARIO_HAIR;
    if (jumping) {
      ctx.fillRect(W * 0.06, H * 0.68, W * 0.38, H * 0.14);
      ctx.fillRect(W * 0.56, H * 0.68, W * 0.38, H * 0.14);
    } else if (animStep === 0) {
      ctx.fillRect(W * 0.06, H * 0.68, W * 0.36, H * 0.22);
      ctx.fillRect(W * 0.58, H * 0.68, W * 0.36, H * 0.14);
    } else {
      ctx.fillRect(W * 0.06, H * 0.68, W * 0.36, H * 0.14);
      ctx.fillRect(W * 0.58, H * 0.68, W * 0.36, H * 0.22);
    }

    // Shoes
    ctx.fillStyle = C.MARIO_SHOES;
    ctx.fillRect(W * 0.02, H * 0.88, W * 0.42, H * 0.12);
    ctx.fillRect(W * 0.56, H * 0.88, W * 0.42, H * 0.12);

    // Arms / hands
    ctx.fillStyle = C.MARIO_SKIN;
    if (jumping) {
      ctx.fillRect(0,        H * 0.45, W * 0.1, H * 0.15);
      ctx.fillRect(W * 0.9,  H * 0.45, W * 0.1, H * 0.15);
    }
  }

  // ── Goomba ─────────────────────────────────────────────────────────

  drawGoomba(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    w: number, h: number,
    frame: number,
    squished: boolean,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (squished) {
      this.drawGoombaSquishedInternal(ctx, w, h);
    } else {
      this.drawGoombaInternal(ctx, w, h, frame);
    }
    ctx.restore();
  }

  private drawGoombaInternal(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
    frame: number,
  ): void {
    const step = Math.floor(frame / 8) % 2;
    // Head
    ctx.fillStyle = C.GOOMBA_BR;
    ctx.fillRect(W * 0.05, H * 0.12, W * 0.9, H * 0.55);
    // Dark top
    ctx.fillStyle = C.GOOMBA_DARK;
    ctx.fillRect(W * 0.15, H * 0.06, W * 0.7, H * 0.12);
    // Eyes
    ctx.fillStyle = C.WHITE;
    ctx.fillRect(W * 0.12, H * 0.22, W * 0.25, H * 0.2);
    ctx.fillRect(W * 0.63, H * 0.22, W * 0.25, H * 0.2);
    ctx.fillStyle = C.BLACK;
    ctx.fillRect(W * 0.12, H * 0.28, W * 0.14, H * 0.14);
    ctx.fillRect(W * 0.74, H * 0.28, W * 0.14, H * 0.14);
    // Teeth
    ctx.fillStyle = C.WHITE;
    ctx.fillRect(W * 0.1,  H * 0.55, W * 0.2, H * 0.1);
    ctx.fillRect(W * 0.7,  H * 0.55, W * 0.2, H * 0.1);
    // Feet
    ctx.fillStyle = C.GOOMBA_FOOT;
    if (step === 0) {
      ctx.fillRect(0,        H * 0.72, W * 0.36, H * 0.28);
      ctx.fillRect(W * 0.64, H * 0.78, W * 0.36, H * 0.22);
    } else {
      ctx.fillRect(0,        H * 0.78, W * 0.36, H * 0.22);
      ctx.fillRect(W * 0.64, H * 0.72, W * 0.36, H * 0.28);
    }
  }

  private drawGoombaSquishedInternal(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
  ): void {
    ctx.fillStyle = C.GOOMBA_BR;
    ctx.fillRect(0, H * 0.6, W, H * 0.4);
    ctx.fillStyle = C.WHITE;
    ctx.fillRect(W * 0.1, H * 0.66, W * 0.2, H * 0.12);
    ctx.fillRect(W * 0.7, H * 0.66, W * 0.2, H * 0.12);
    ctx.fillStyle = C.BLACK;
    ctx.fillRect(W * 0.1, H * 0.7,  W * 0.1, H * 0.08);
    ctx.fillRect(W * 0.8, H * 0.7,  W * 0.1, H * 0.08);
  }

  // ── Koopa ──────────────────────────────────────────────────────────

  drawKoopa(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    w: number, h: number,
    frame: number,
    inShell: boolean,
    dir: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (dir === 1) {
      ctx.translate(w, 0); ctx.scale(-1, 1);
    }
    if (inShell) {
      this.drawKoopaShell(ctx, w, h, frame);
    } else {
      this.drawKoopaWalking(ctx, w, h, frame);
    }
    ctx.restore();
  }

  private drawKoopaWalking(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
    frame: number,
  ): void {
    const step = Math.floor(frame / 8) % 2;
    // Shell
    ctx.fillStyle = C.KOOPA_SHELL;
    ctx.fillRect(W * 0.1, H * 0.3, W * 0.8, H * 0.5);
    ctx.fillStyle = C.KOOPA_GRN;
    ctx.fillRect(W * 0.2, H * 0.35, W * 0.6, H * 0.15);
    // Head
    ctx.fillStyle = C.KOOPA_SKIN;
    ctx.fillRect(W * 0.25, H * 0.08, W * 0.5, H * 0.25);
    ctx.fillStyle = C.BLACK;
    ctx.fillRect(W * 0.3, H * 0.12, W * 0.12, H * 0.1);
    // Legs
    ctx.fillStyle = C.KOOPA_SKIN;
    if (step === 0) {
      ctx.fillRect(W * 0.1, H * 0.78, W * 0.25, H * 0.22);
      ctx.fillRect(W * 0.65, H * 0.82, W * 0.25, H * 0.18);
    } else {
      ctx.fillRect(W * 0.1, H * 0.82, W * 0.25, H * 0.18);
      ctx.fillRect(W * 0.65, H * 0.78, W * 0.25, H * 0.22);
    }
  }

  private drawKoopaShell(
    ctx: CanvasRenderingContext2D,
    W: number, H: number,
    frame: number,
  ): void {
    ctx.fillStyle = C.KOOPA_SHELL;
    ctx.fillRect(W * 0.06, H * 0.3, W * 0.88, H * 0.6);
    ctx.fillStyle = C.KOOPA_GRN;
    ctx.fillRect(W * 0.16, H * 0.38, W * 0.68, H * 0.2);
    ctx.fillRect(W * 0.16, H * 0.66, W * 0.68, H * 0.16);
    ctx.fillRect(W * 0.42, H * 0.38, W * 0.16, H * 0.44);
    // Spinning indicator
    if (Math.floor(frame / 4) % 2 === 1) {
      ctx.fillStyle = C.KOOPA_SKIN;
      ctx.fillRect(W * 0.1, H * 0.4, W * 0.8, H * 0.12);
    }
  }

  // ── Coin (animated, floating) ──────────────────────────────────────

  drawCoin(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    w: number, h: number,
    frame: number,
  ): void {
    const anim = Math.floor(frame / 4) % 4;
    const widths = [1.0, 0.6, 0.1, 0.6];
    const wScale = widths[anim];
    const cx = x + w / 2;
    const cw = w * wScale;

    ctx.fillStyle = C.COIN_YEL;
    ctx.fillRect(cx - cw / 2, y + h * 0.1, cw, h * 0.8);
    ctx.fillStyle = C.COIN_LIGHT;
    ctx.fillRect(cx - cw / 2, y + h * 0.1, cw * 0.3, h * 0.3);
  }

  // ── Popup coin (when hitting ? block) ─────────────────────────────

  drawPopCoin(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    size: number,
  ): void {
    ctx.fillStyle = C.COIN_YEL;
    ctx.fillRect(x, y, size, size * 1.5);
    ctx.fillStyle = C.COIN_LIGHT;
    ctx.fillRect(x, y, size * 0.4, size * 0.5);
  }

  // ── Mushroom (power-up) ────────────────────────────────────────────

  drawMushroom(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    w: number, h: number,
  ): void {
    // Cap
    ctx.fillStyle = C.MARIO_HAT;
    ctx.fillRect(x + w * 0.1, y, w * 0.8, h * 0.6);
    // Spots
    ctx.fillStyle = C.WHITE;
    ctx.fillRect(x + w * 0.15, y + h * 0.08, w * 0.2, h * 0.18);
    ctx.fillRect(x + w * 0.62, y + h * 0.08, w * 0.2, h * 0.18);
    // Stem / face
    ctx.fillStyle = C.MARIO_SKIN;
    ctx.fillRect(x + w * 0.16, y + h * 0.58, w * 0.68, h * 0.4);
    // Eyes
    ctx.fillStyle = C.BLACK;
    ctx.fillRect(x + w * 0.25, y + h * 0.66, w * 0.15, h * 0.14);
    ctx.fillRect(x + w * 0.6,  y + h * 0.66, w * 0.15, h * 0.14);
  }

  // ── Flag (atop flagpole) ───────────────────────────────────────────

  drawFlag(
    ctx: CanvasRenderingContext2D,
    poleX: number, topY: number,
    poleHeight: number,
    flagProgress: number, // 0.0 (top) → 1.0 (bottom)
    tileSize: number,
  ): void {
    const s = tileSize;
    // Pole
    ctx.fillStyle = C.FLAG_POLE;
    ctx.fillRect(poleX + s * 0.46, topY, s * 0.08, poleHeight);
    // Ball on top
    ctx.fillStyle = C.WHITE;
    ctx.fillRect(poleX + s * 0.38, topY - s * 0.3, s * 0.24, s * 0.3);
    // Flag itself
    const flagY = topY + poleHeight * flagProgress;
    ctx.fillStyle = C.FLAG_GRN;
    ctx.fillRect(poleX + s * 0.54, flagY, s * 0.8, s * 0.6);
  }

  // ── Background elements ────────────────────────────────────────────

  drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    size: number, // 1 | 2 | 3
  ): void {
    const w = size * 48, h = size * 32;
    ctx.fillStyle = C.CLOUD_WHITE;
    // Bottom rect
    ctx.fillRect(x + w * 0.1, y + h * 0.45, w * 0.8, h * 0.55);
    // Bumps
    ctx.fillRect(x + w * 0.2, y + h * 0.15, w * 0.25, h * 0.45);
    ctx.fillRect(x + w * 0.4, y,             w * 0.3,  h * 0.55);
    ctx.fillRect(x + w * 0.62, y + h * 0.2,  w * 0.2,  h * 0.4);
    // Outline detail
    ctx.fillStyle = C.CLOUD_LINE;
    ctx.fillRect(x + w * 0.1, y + h * 0.44, w * 0.8, 2);
  }

  drawHill(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    size: number,
  ): void {
    const w = size * 64, h = size * 40;
    ctx.fillStyle = C.HILL_GRN;
    // Simple triangle-like hill
    for (let row = 0; row < h; row++) {
      const t = row / h;
      const hw = w * Math.sin(t * Math.PI) * 0.5;
      ctx.fillRect(x + w / 2 - hw, y + row, hw * 2, 1);
    }
    // Dots texture
    ctx.fillStyle = C.HILL_DARK;
    for (let i = 0; i < 6; i++) {
      const dx = (i % 3) * w * 0.2 + w * 0.1;
      const dy = Math.floor(i / 3) * h * 0.3 + h * 0.3;
      ctx.fillRect(x + dx, y + dy, 3, 3);
    }
  }

  drawBush(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    size: number,
  ): void {
    const w = size * 48, h = size * 24;
    ctx.fillStyle = C.BUSH_GRN;
    ctx.fillRect(x, y + h * 0.3, w, h * 0.7);
    ctx.fillRect(x + w * 0.15, y, w * 0.25, h * 0.7);
    ctx.fillRect(x + w * 0.4,  y - h * 0.15, w * 0.25, h * 0.85);
    ctx.fillRect(x + w * 0.62, y + h * 0.1,  w * 0.22, h * 0.6);
  }

  // ── HUD elements ───────────────────────────────────────────────────

  drawHUD(
    ctx: CanvasRenderingContext2D,
    score: number, coins: number, lives: number, timeLeft: number,
    cssW: number, dpr: number, playerName: string,
  ): void {
    const s = dpr;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, cssW * s, 26 * s);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${11 * s}px "Courier New", monospace`;
    ctx.textBaseline = 'top';

    const pad = 8 * s;
    // Name + Score
    ctx.textAlign = 'left';
    const name = playerName.substring(0, 8).toUpperCase().padEnd(8);
    ctx.fillText(name, pad, 4 * s);
    ctx.fillText(String(score).padStart(6, '0'), pad, 14 * s);

    // Coins
    ctx.textAlign = 'center';
    const mid = cssW * s / 2;
    ctx.fillStyle = C.COIN_YEL;
    ctx.fillText('×' + String(coins).padStart(2, '0'), mid, 9 * s);

    // World label
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('WORLD', mid - 32 * s, 4 * s);
    ctx.fillText('1-1',   mid - 32 * s, 14 * s);

    // Time
    ctx.textAlign = 'right';
    ctx.fillText('TIME', cssW * s - pad, 4 * s);
    const timeColor = timeLeft < 100 ? '#FF4444' : '#FFFFFF';
    ctx.fillStyle = timeColor;
    ctx.fillText(String(Math.ceil(timeLeft)).padStart(3, ' '), cssW * s - pad, 14 * s);

    // Lives (top-right corner)
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.fillText('♥' + lives, cssW * s - pad, 4 * s);

    ctx.restore();
  }

  // ── Score popup ────────────────────────────────────────────────────
  drawScorePopup(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    value: number,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${10 * this.scale}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(String(value), x, y);
    ctx.restore();
  }

  // ── Title / Start screen ───────────────────────────────────────────
  drawStartScreen(
    ctx: CanvasRenderingContext2D,
    cssW: number, cssH: number, dpr: number,
    frame: number, playerName: string,
  ): void {
    const s = dpr;
    const W = cssW * s, H = cssH * s;

    // Background
    ctx.fillStyle = C.SKY;
    ctx.fillRect(0, 0, W, H);

    // Ground stripe
    ctx.fillStyle = C.GROUND_FILL;
    ctx.fillRect(0, H * 0.82, W, H * 0.18);
    ctx.fillStyle = C.GROUND_TOP;
    ctx.fillRect(0, H * 0.82, W, H * 0.03);

    // Title
    ctx.fillStyle = C.MARIO_HAT;
    ctx.font = `bold ${Math.round(28 * s)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('SUPER MARIO BROS', W / 2, H * 0.25);
    ctx.fillStyle = C.WHITE;
    ctx.font = `bold ${Math.round(12 * s)}px "Courier New", monospace`;
    ctx.fillText('POWER PLATFORM EDITION', W / 2, H * 0.34);

    // World info
    ctx.fillStyle = C.WHITE;
    ctx.font = `bold ${Math.round(10 * s)}px "Courier New", monospace`;
    ctx.fillText('WORLD 1-1', W / 2, H * 0.48);

    // Player name
    ctx.fillStyle = C.COIN_YEL;
    ctx.fillText(`PLAYER: ${playerName.toUpperCase()}`, W / 2, H * 0.56);

    // Blinking start
    if (Math.floor(frame / 30) % 2 === 0) {
      ctx.fillStyle = C.WHITE;
      ctx.fillText('PRESS  ENTER  /  TAP  TO  START', W / 2, H * 0.68);
    }

    // Copyright note (fan-made attribution)
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `${Math.round(7 * s)}px sans-serif`;
    ctx.fillText('Fan-made recreation · Original © Nintendo 1985', W / 2, H * 0.92);
  }

  // ── Game Over screen ───────────────────────────────────────────────
  drawGameOverScreen(
    ctx: CanvasRenderingContext2D,
    cssW: number, cssH: number, dpr: number,
    score: number, coins: number,
  ): void {
    const s = dpr;
    const W = cssW * s, H = cssH * s;
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = C.MARIO_HAT;
    ctx.font = `bold ${Math.round(24 * s)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', W / 2, H * 0.35);

    ctx.fillStyle = C.WHITE;
    ctx.font = `bold ${Math.round(10 * s)}px "Courier New", monospace`;
    ctx.fillText(`SCORE:  ${String(score).padStart(6, '0')}`, W / 2, H * 0.5);
    ctx.fillText(`COINS:  ${coins}`, W / 2, H * 0.58);

    if (Math.floor(Date.now() / 600) % 2 === 0) {
      ctx.fillStyle = C.COIN_YEL;
      ctx.fillText('PRESS  ENTER  /  TAP  TO  RETRY', W / 2, H * 0.72);
    }
  }

  // ── Level Clear screen ─────────────────────────────────────────────
  drawLevelClearScreen(
    ctx: CanvasRenderingContext2D,
    cssW: number, cssH: number, dpr: number,
    score: number, timeBonus: number,
  ): void {
    const s = dpr;
    const W = cssW * s, H = cssH * s;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = C.COIN_YEL;
    ctx.font = `bold ${Math.round(20 * s)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('COURSE CLEAR!', W / 2, H * 0.3);

    ctx.fillStyle = C.WHITE;
    ctx.font = `bold ${Math.round(10 * s)}px "Courier New", monospace`;
    ctx.fillText(`SCORE:      ${String(score).padStart(6, '0')}`, W / 2, H * 0.46);
    ctx.fillText(`TIME BONUS: ${timeBonus * 50}`, W / 2, H * 0.56);

    if (Math.floor(Date.now() / 600) % 2 === 0) {
      ctx.fillStyle = C.COIN_YEL;
      ctx.fillText('PRESS  ENTER  /  TAP  TO  PLAY  AGAIN', W / 2, H * 0.72);
    }
  }
}
