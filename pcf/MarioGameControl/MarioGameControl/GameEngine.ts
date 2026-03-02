// ============================================================
// GameEngine.ts – Core game loop, physics, collision detection
// Faithful NES Super Mario Bros World 1-1 mechanics
// ============================================================

import {
  TILE_SIZE, LEVEL_COLS, LEVEL_ROWS,
  TileType, TileGrid,
  buildWorld11, getEnemySpawns, getBackgroundDecors,
  isSolidTile, BackgroundDecor,
} from './LevelData';
import { SpriteRenderer } from './Sprites';
import { AudioManager } from './Audio';
import { InputHandler } from './InputHandler';

// ── Physics constants (pixel-space, 60 fps) ───────────────────────────
const GRAVITY        = 1400;   // px/s²
const JUMP_VELOCITY  = -380;   // px/s (initial jump)
const JUMP_HOLD_ACCEL = -600;  // extra upward acceleration while holding jump
const JUMP_HOLD_TIME =  0.18;  // seconds Mario gets extra lift
const WALK_SPEED     =  130;   // px/s
const RUN_SPEED      =  200;   // px/s
const FRICTION       = 1800;   // px/s² deceleration
const MAX_FALL       =  400;   // px/s terminal velocity
const MARIO_W_SMALL  =  12;    // tile pixels
const MARIO_H_SMALL  =  14;
const MARIO_W_BIG    =  12;
const MARIO_H_BIG    =  26;
const ENEMY_SPEED    =   60;   // px/s
const KOOPA_SHELL_SPD = 220;   // px/s
const FLAGPOLE_COL   = 206;
const LEVEL_PX_W     = LEVEL_COLS * TILE_SIZE;
const LEVEL_PX_H     = LEVEL_ROWS * TILE_SIZE;

// ── Types ──────────────────────────────────────────────────────────────

interface Vec2 { x: number; y: number; }

interface Mario {
  x: number; y: number;
  vx: number; vy: number;
  w: number; h: number;
  big: boolean;
  grounded: boolean;
  dir: -1 | 1;    // -1 = facing right, 1 = facing left (mirror flag)
  state: 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'dead' | 'win';
  jumpHeld: boolean;
  jumpHeldTime: number;
  invincible: boolean;
  invTimer: number;
  deathTimer: number;
  deathVy: number;
  frame: number;
}

interface Enemy {
  id: number;
  kind: 'goomba' | 'koopa';
  x: number; y: number;
  vx: number; vy: number;
  w: number; h: number;
  dir: -1 | 1;
  grounded: boolean;
  alive: boolean;
  squished: boolean;
  squishTimer: number;
  inShell: boolean;
  shellMoving: boolean;
  frame: number;
  spawned: boolean;  // only active after camera reaches it
}

interface PowerUp {
  id: number;
  kind: 'mushroom';
  x: number; y: number;
  vx: number; vy: number;
  w: number; h: number;
  grounded: boolean;
  active: boolean;
  emerging: boolean;
  emergeY: number;
  originY: number;
}

interface Particle {
  id: number;
  x: number; y: number;
  vx: number; vy: number;
  life: number;       // seconds
  maxLife: number;
  kind: 'brick' | 'score' | 'coin';
  value?: number;
  color?: string;
}

interface QuestionState {
  key: string;  // `${col},${row}`
  used: boolean;
  animTimer: number;
}

// ── Callbacks exposed to PCF wrapper ──────────────────────────────────
export interface GameCallbacks {
  onScore(score: number, coins: number, lives: number, time: number): void;
  onStateChange(state: 'playing' | 'gameover' | 'win'): void;
}

// ── Main GameEngine class ──────────────────────────────────────────────
export class GameEngine {
  // Canvas / rendering
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private cssW: number = 0;
  private cssH: number = 0;
  private renderer: SpriteRenderer;

  // Systems
  private audio: AudioManager;
  private input: InputHandler;

  // Level state
  private grid!: TileGrid;
  private qStates: Map<string, QuestionState> = new Map();
  private decors: BackgroundDecor[] = [];

  // Entities
  private mario!: Mario;
  private enemies: Enemy[] = [];
  private powerUps: PowerUp[] = [];
  private particles: Particle[] = [];
  private nextId = 1;

  // Camera
  private camX: number = 0;

  // Game state
  private gameState: 'title' | 'playing' | 'dead' | 'gameover' | 'win' | 'levelclear' = 'title';
  private score: number = 0;
  private coins: number = 0;
  private lives: number = 3;
  private timeLeft: number = 400;
  private globalFrame: number = 0;
  private deathResetTimer: number = 0;
  private clearTimer: number = 0;

  // Flagpole animation
  private flagProgress: number = 0;
  private flagSliding: boolean = false;

  // Callback
  private callbacks: GameCallbacks;
  private playerName: string = 'MARIO';

  // Loop
  private rafId: number = 0;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly FIXED_DT = 1 / 60;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: GameCallbacks,
  ) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d')!;
    this.dpr    = window.devicePixelRatio || 1;
    this.renderer = new SpriteRenderer(1);
    this.audio  = new AudioManager();
    this.input  = new InputHandler(canvas);
    this.callbacks = callbacks;
    this.resize();
    this.initLevel();
  }

  // ── Public API ────────────────────────────────────────────────────────

  start(): void {
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop.bind(this));
  }

  setPlayerName(name: string): void {
    this.playerName = name || 'MARIO';
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect()
               ?? { width: 375, height: 667 };
    this.cssW = Math.round(rect.width)  || 375;
    this.cssH = Math.round(rect.height) || 667;
    this.dpr  = window.devicePixelRatio || 1;
    this.canvas.width  = this.cssW * this.dpr;
    this.canvas.height = this.cssH * this.dpr;
    this.canvas.style.width  = this.cssW + 'px';
    this.canvas.style.height = this.cssH + 'px';
    this.input.updateLayout(this.cssW, this.cssH);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.audio.destroy();
    this.input.destroy();
  }

  // ── Initialisation ────────────────────────────────────────────────────

  private initLevel(): void {
    this.grid    = buildWorld11();
    this.decors  = getBackgroundDecors();
    this.qStates = new Map();
    this.enemies = getEnemySpawns().map((s, i) => ({
      id:          this.nextId++,
      kind:        s.kind,
      x:           s.col * TILE_SIZE,
      y:           (s.row - 1) * TILE_SIZE,
      vx:          s.dir * ENEMY_SPEED,
      vy:          0,
      w:           14,
      h:           s.kind === 'koopa' ? 22 : 14,
      dir:         s.dir as -1 | 1,
      grounded:    false,
      alive:       true,
      squished:    false,
      squishTimer: 0,
      inShell:     false,
      shellMoving: false,
      frame:       0,
      spawned:     false,
    }));
    this.powerUps = [];
    this.particles = [];
    this.camX  = 0;
    this.timeLeft = 400;
    this.flagProgress = 0;
    this.flagSliding  = false;
    this.spawnMario();
  }

  private spawnMario(): void {
    this.mario = {
      x: 48, y: 12 * TILE_SIZE - MARIO_H_SMALL,
      vx: 0, vy: 0,
      w: MARIO_W_SMALL, h: MARIO_H_SMALL,
      big: false,
      grounded: false,
      dir: -1,
      state: 'idle',
      jumpHeld: false,
      jumpHeldTime: 0,
      invincible: false,
      invTimer: 0,
      deathTimer: 0,
      deathVy: 0,
      frame: 0,
    };
  }

  // ── Main loop ─────────────────────────────────────────────────────────

  private loop(ts: number): void {
    const rawDt = Math.min((ts - this.lastTime) / 1000, 0.1);
    this.lastTime = ts;
    this.input.update();

    // Fixed-step update
    this.accumulator += rawDt;
    while (this.accumulator >= this.FIXED_DT) {
      this.update(this.FIXED_DT);
      this.accumulator -= this.FIXED_DT;
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop.bind(this));
  }

  // ── Update ────────────────────────────────────────────────────────────

  private update(dt: number): void {
    this.globalFrame++;

    switch (this.gameState) {
      case 'title':
        if (this.input.state.start || this.input.state.jumpPressed) {
          this.startGame();
        }
        break;

      case 'playing':
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.killMario();
        }
        this.updateMario(dt);
        this.updateEnemies(dt);
        this.updatePowerUps(dt);
        this.updateParticles(dt);
        this.updateCamera();
        this.spawnEnemiesInView();
        this.checkFlagpole();
        this.emitCallbacks();
        break;

      case 'dead':
        this.deathResetTimer -= dt;
        // Animate death arc
        this.mario.deathVy += GRAVITY * dt;
        this.mario.y += this.mario.deathVy * dt;
        if (this.deathResetTimer <= 0) {
          if (this.lives > 0) {
            this.resetAfterDeath();
          } else {
            this.audio.playGameOver();
            this.gameState = 'gameover';
            this.callbacks.onStateChange('gameover');
          }
        }
        break;

      case 'levelclear':
        this.clearTimer -= dt;
        if (!this.flagSliding) {
          this.flagProgress = Math.min(1, this.flagProgress + dt * 0.7);
          if (this.flagProgress >= 1) { this.flagSliding = false; }
        }
        if (this.clearTimer <= 0) {
          this.gameState = 'win';
          this.callbacks.onStateChange('win');
        }
        break;

      case 'gameover':
      case 'win':
        if (this.input.state.start || this.input.state.jumpPressed) {
          this.restartGame();
        }
        break;
    }
  }

  private startGame(): void {
    this.score = 0; this.coins = 0; this.lives = 3;
    this.initLevel();
    this.gameState = 'playing';
    this.audio.playMusic();
    this.emitCallbacks();
  }

  private restartGame(): void {
    this.score = 0; this.coins = 0; this.lives = 3;
    this.initLevel();
    this.gameState = 'playing';
    this.audio.stopMusic();
    this.audio.playMusic();
    this.emitCallbacks();
  }

  private resetAfterDeath(): void {
    this.initLevel();
    this.gameState = 'playing';
    this.audio.playMusic();
  }

  private killMario(): void {
    if (this.mario.invincible) return;
    this.audio.playDeath();
    this.audio.stopMusic();
    this.lives--;
    this.mario.state = 'dead';
    this.mario.deathVy = -320;
    this.mario.vx = 0;
    this.gameState = 'dead';
    this.deathResetTimer = 3.0;
    this.emitCallbacks();
  }

  // ── Mario update ──────────────────────────────────────────────────────

  private updateMario(dt: number): void {
    const m = this.mario;
    const inp = this.input.state;

    if (m.state === 'dead') return;

    // Invincibility
    if (m.invincible) {
      m.invTimer -= dt;
      if (m.invTimer <= 0) { m.invincible = false; }
    }

    // Horizontal movement
    const speed = (inp.run && m.grounded) ? RUN_SPEED : WALK_SPEED;
    if (inp.left) {
      m.vx -= speed * 2.5 * dt;
      m.dir = 1;
    } else if (inp.right) {
      m.vx += speed * 2.5 * dt;
      m.dir = -1;
    } else {
      // Friction
      const frict = FRICTION * dt;
      if (Math.abs(m.vx) <= frict) m.vx = 0;
      else m.vx -= Math.sign(m.vx) * frict;
    }
    m.vx = Math.max(-speed, Math.min(speed, m.vx));

    // Jump initiation
    if (inp.jumpPressed && m.grounded) {
      m.vy = JUMP_VELOCITY;
      m.grounded = false;
      m.jumpHeld = true;
      m.jumpHeldTime = 0;
      this.audio.playJump();
    }

    // Jump hold extra lift
    if (m.jumpHeld) {
      if (inp.jump && m.jumpHeldTime < JUMP_HOLD_TIME) {
        m.vy += JUMP_HOLD_ACCEL * dt;
        m.jumpHeldTime += dt;
      } else {
        m.jumpHeld = false;
      }
    }

    // Gravity
    m.vy += GRAVITY * dt;
    m.vy  = Math.min(m.vy, MAX_FALL);

    // Move and collide
    m.grounded = false;
    this.moveMarioX(m.vx * dt);
    this.moveMarioY(m.vy * dt);

    // Update animation state
    if (!m.grounded) {
      m.state = m.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(m.vx) > 0.5) {
      m.state = Math.abs(m.vx) >= RUN_SPEED * 0.8 ? 'run' : 'walk';
    } else {
      m.state = 'idle';
    }

    // Check death (fell below level)
    if (m.y > LEVEL_PX_H + 32) {
      this.killMario();
    }

    m.frame = this.globalFrame;
  }

  private moveMarioX(dx: number): void {
    const m = this.mario;
    m.x += dx;
    // Level left boundary
    if (m.x < 0) { m.x = 0; m.vx = 0; }

    const tL = Math.floor(m.x / TILE_SIZE);
    const tR = Math.floor((m.x + m.w - 1) / TILE_SIZE);
    const tTop = Math.floor(m.y / TILE_SIZE);
    const tBot = Math.floor((m.y + m.h - 1) / TILE_SIZE);

    for (let row = tTop; row <= tBot; row++) {
      if (dx > 0 && isSolidTile(this.getTile(tR, row))) {
        m.x = tR * TILE_SIZE - m.w;
        m.vx = 0;
        break;
      }
      if (dx < 0 && isSolidTile(this.getTile(tL, row))) {
        m.x = (tL + 1) * TILE_SIZE;
        m.vx = 0;
        break;
      }
    }
  }

  private moveMarioY(dy: number): void {
    const m = this.mario;
    m.y += dy;

    const tL = Math.floor(m.x / TILE_SIZE);
    const tR = Math.floor((m.x + m.w - 1) / TILE_SIZE);

    if (dy > 0) {
      // Falling – check floor
      const tBot = Math.floor((m.y + m.h - 1) / TILE_SIZE);
      if (isSolidTile(this.getTile(tL, tBot)) || isSolidTile(this.getTile(tR, tBot))) {
        m.y = tBot * TILE_SIZE - m.h;
        m.vy = 0;
        m.grounded = true;
        m.jumpHeld = false;
      }
    } else if (dy < 0) {
      // Rising – check ceiling
      const tTop = Math.floor(m.y / TILE_SIZE);
      for (const col of [tL, tR]) {
        const tile = this.getTile(col, tTop);
        if (isSolidTile(tile)) {
          m.y = (tTop + 1) * TILE_SIZE;
          m.vy = 0;
          m.jumpHeld = false;
          this.handleBlockHitFromBelow(col, tTop);
          break;
        }
      }
    }
  }

  private handleBlockHitFromBelow(col: number, row: number): void {
    const tile = this.getTile(col, row);
    const key  = `${col},${row}`;

    if (tile === TileType.QCOIN || tile === TileType.QPOWER) {
      const already = this.qStates.get(key);
      if (already?.used) return;
      this.qStates.set(key, { key, used: true, animTimer: 0 });
      this.setTile(col, row, TileType.USED);
      this.audio.playCoin();
      this.addScore(200);
      this.coins++;

      if (tile === TileType.QPOWER && !this.mario.big) {
        // Spawn mushroom above block
        this.spawnMushroom(col * TILE_SIZE, row * TILE_SIZE - TILE_SIZE);
      } else {
        // Pop coin particle
        this.particles.push({
          id: this.nextId++,
          x: col * TILE_SIZE + TILE_SIZE / 2,
          y: row * TILE_SIZE,
          vx: 0, vy: -200,
          life: 0.6, maxLife: 0.6,
          kind: 'coin',
        });
        this.particles.push({
          id: this.nextId++,
          x: col * TILE_SIZE + TILE_SIZE / 2,
          y: row * TILE_SIZE - TILE_SIZE * 0.5,
          vx: 0, vy: -80,
          life: 0.8, maxLife: 0.8,
          kind: 'score',
          value: 200,
        });
      }
    } else if (tile === TileType.BRICK) {
      if (this.mario.big) {
        // Break brick
        this.setTile(col, row, TileType.EMPTY);
        this.audio.playBrickBreak();
        this.addScore(50);
        // Brick fragment particles
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            id: this.nextId++,
            x: col * TILE_SIZE + TILE_SIZE / 2,
            y: row * TILE_SIZE,
            vx: (i < 2 ? -1 : 1) * (80 + Math.random() * 60),
            vy: -200 - Math.random() * 100,
            life: 0.8, maxLife: 0.8,
            kind: 'brick',
            color: '#C84C0C',
          });
        }
      } else {
        // Just bump
        this.audio.playBlockHit();
      }
    }
  }

  // ── Enemy update ──────────────────────────────────────────────────────

  private updateEnemies(dt: number): void {
    this.enemies.forEach(e => {
      if (!e.spawned || !e.alive) return;

      if (e.squished) {
        e.squishTimer -= dt;
        if (e.squishTimer <= 0) { e.alive = false; }
        return;
      }

      // Gravity
      e.vy += GRAVITY * dt;
      e.vy  = Math.min(e.vy, MAX_FALL);

      // Horizontal movement
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Tile collision
      this.resolveEnemyTiles(e);

      // Reverse at level edges
      if (e.x < 0) { e.x = 0; e.vx = Math.abs(e.vx); e.dir = -1; }

      // Check enemy vs Mario
      if (!this.mario.invincible && this.mario.state !== 'dead') {
        this.checkEnemyMarioCollision(e);
      }

      e.frame++;
    });

    // Shell-shell and shell-enemy collisions
    this.enemies.forEach(e => {
      if (!e.alive || !e.inShell || !e.shellMoving) return;
      this.enemies.forEach(other => {
        if (other === e || !other.alive || other.squished) return;
        if (this.overlapping(e, other)) {
          other.squished   = true;
          other.squishTimer = 0.5;
          other.vx = 0;
          this.addScore(200);
        }
      });
    });
  }

  private resolveEnemyTiles(e: Enemy): void {
    // Horizontal
    const tL = Math.floor(e.x / TILE_SIZE);
    const tR = Math.floor((e.x + e.w - 1) / TILE_SIZE);
    const tTop = Math.floor(e.y / TILE_SIZE);
    const tBot = Math.floor((e.y + e.h - 1) / TILE_SIZE);

    if (e.vx > 0 && isSolidTile(this.getTile(tR, Math.floor((e.y + e.h / 2) / TILE_SIZE)))) {
      e.x = tR * TILE_SIZE - e.w;
      e.vx *= -1; e.dir = e.dir === 1 ? -1 : 1;
    }
    if (e.vx < 0 && isSolidTile(this.getTile(tL, Math.floor((e.y + e.h / 2) / TILE_SIZE)))) {
      e.x = (tL + 1) * TILE_SIZE;
      e.vx *= -1; e.dir = e.dir === 1 ? -1 : 1;
    }

    // Vertical
    e.grounded = false;
    if (e.vy > 0) {
      const botTile = Math.floor((e.y + e.h - 1) / TILE_SIZE);
      if (isSolidTile(this.getTile(tL, botTile)) || isSolidTile(this.getTile(tR, botTile))) {
        e.y = botTile * TILE_SIZE - e.h;
        e.vy = 0;
        e.grounded = true;
      }
    }

    // Turn at ledge edges (detect no tile below ahead)
    if (e.grounded) {
      const aheadCol = Math.floor((e.x + (e.vx > 0 ? e.w + 2 : -2)) / TILE_SIZE);
      const belowRow = Math.floor((e.y + e.h + 1) / TILE_SIZE);
      if (!isSolidTile(this.getTile(aheadCol, belowRow)) && !e.inShell) {
        e.vx *= -1; e.dir = e.dir === 1 ? -1 : 1;
      }
    }
  }

  private checkEnemyMarioCollision(e: Enemy): void {
    if (!this.overlapping(this.mario, e)) return;
    const m = this.mario;

    // Stomp detection: Mario falling, Mario's bottom above enemy centre
    const stompThresh = e.y + e.h * 0.4;
    if (m.vy > 0 && (m.y + m.h) < stompThresh + 8) {
      // Stomp!
      if (e.kind === 'koopa' && !e.inShell) {
        e.inShell = true;
        e.vx = 0;
        this.audio.playStomp();
      } else if (e.kind === 'koopa' && e.inShell) {
        // Kick shell
        const dir: -1|1 = m.x < e.x ? -1 : 1;
        e.vx = dir * KOOPA_SHELL_SPD;
        e.shellMoving = true;
        this.audio.playStomp();
      } else {
        e.squished   = true;
        e.squishTimer = 0.5;
        e.vx = 0;
        this.audio.playStomp();
      }
      this.addScore(100);
      m.vy = -220;  // bounce
      m.grounded = false;
      this.particles.push({
        id: this.nextId++,
        x: e.x + e.w / 2, y: e.y,
        vx: 0, vy: -80,
        life: 0.8, maxLife: 0.8,
        kind: 'score', value: 100,
      });
    } else {
      // Side hit – damage Mario
      if (!e.squished && !(e.inShell && !e.shellMoving)) {
        if (m.big) {
          // Shrink
          m.big = false;
          m.h   = MARIO_H_SMALL;
          m.w   = MARIO_W_SMALL;
          m.y  += MARIO_H_BIG - MARIO_H_SMALL;
          m.invincible = true;
          m.invTimer   = 2.5;
        } else {
          this.killMario();
        }
      }
    }
  }

  // ── Power-up update ───────────────────────────────────────────────────

  private spawnMushroom(x: number, y: number): void {
    this.powerUps.push({
      id: this.nextId++,
      kind: 'mushroom',
      x, y,
      vx: WALK_SPEED * 0.6, vy: 0,
      w: 14, h: 14,
      grounded: false,
      active: true,
      emerging: true,
      emergeY: y,
      originY: y + TILE_SIZE,
    });
  }

  private updatePowerUps(dt: number): void {
    this.powerUps.forEach(p => {
      if (!p.active) return;

      if (p.emerging) {
        p.y -= 40 * dt;
        if (p.y <= p.emergeY - TILE_SIZE) { p.emerging = false; }
        return;
      }

      p.vy += GRAVITY * dt;
      p.vy  = Math.min(p.vy, MAX_FALL);
      p.x  += p.vx * dt;
      p.y  += p.vy * dt;

      // Simple tile collision for mushroom
      const tL = Math.floor(p.x / TILE_SIZE);
      const tR = Math.floor((p.x + p.w - 1) / TILE_SIZE);
      const botRow = Math.floor((p.y + p.h - 1) / TILE_SIZE);
      const midRow = Math.floor((p.y + p.h / 2) / TILE_SIZE);

      if (p.vx > 0 && isSolidTile(this.getTile(tR, midRow))) { p.vx *= -1; }
      if (p.vx < 0 && isSolidTile(this.getTile(tL, midRow))) { p.vx *= -1; }

      p.grounded = false;
      if (p.vy > 0 && (isSolidTile(this.getTile(tL, botRow)) || isSolidTile(this.getTile(tR, botRow)))) {
        p.y = botRow * TILE_SIZE - p.h;
        p.vy = 0;
        p.grounded = true;
      }

      // Collect check
      if (this.overlapping(this.mario, p)) {
        p.active = false;
        if (!this.mario.big) {
          const m = this.mario;
          m.big = true;
          m.h   = MARIO_H_BIG;
          m.w   = MARIO_W_BIG;
          m.y  -= MARIO_H_BIG - MARIO_H_SMALL;
        }
        this.addScore(1000);
        this.audio.playPowerUp();
        this.particles.push({
          id: this.nextId++,
          x: p.x + p.w / 2, y: p.y,
          vx: 0, vy: -80,
          life: 1.0, maxLife: 1.0,
          kind: 'score', value: 1000,
        });
      }
    });
  }

  // ── Particles ─────────────────────────────────────────────────────────

  private updateParticles(dt: number): void {
    this.particles = this.particles.filter(p => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'brick') p.vy += GRAVITY * dt;
      return p.life > 0;
    });
  }

  // ── Flagpole ──────────────────────────────────────────────────────────

  private checkFlagpole(): void {
    const m = this.mario;
    const flagX = FLAGPOLE_COL * TILE_SIZE;
    if (m.x + m.w >= flagX && m.x <= flagX + TILE_SIZE && m.state !== 'win') {
      m.state = 'win';
      m.vx = 0;
      m.x  = flagX - m.w - 2;
      this.audio.playFlagpole();
      this.audio.stopMusic();
      // Time bonus
      const bonus = Math.ceil(this.timeLeft) * 50;
      this.addScore(bonus);
      this.addScore(500); // flagpole base
      this.flagSliding  = true;
      this.gameState    = 'levelclear';
      this.clearTimer   = 5.0;
      setTimeout(() => { this.audio.playLevelComplete(); }, 1800);
      this.callbacks.onStateChange('win');
    }
  }

  // ── Camera ────────────────────────────────────────────────────────────

  private updateCamera(): void {
    const screenW = this.cssW;
    const target  = this.mario.x * this.tileScale() - screenW * 0.38;
    this.camX = Math.max(0, Math.min(target, LEVEL_PX_W * this.tileScale() - screenW));
  }

  private tileScale(): number {
    return this.cssW / (16 * TILE_SIZE); // render 16 tiles across
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  private getTile(col: number, row: number): number {
    if (col < 0 || col >= LEVEL_COLS || row < 0 || row >= LEVEL_ROWS) return TileType.EMPTY;
    return this.grid[row][col];
  }

  private setTile(col: number, row: number, tile: TileType): void {
    if (col >= 0 && col < LEVEL_COLS && row >= 0 && row < LEVEL_ROWS) {
      this.grid[row][col] = tile;
    }
  }

  private overlapping(a: { x: number; y: number; w: number; h: number },
                      b: { x: number; y: number; w: number; h: number }): boolean {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  private addScore(n: number): void {
    this.score += n;
  }

  private spawnEnemiesInView(): void {
    const viewRight = (this.camX + this.cssW) / this.tileScale();
    this.enemies.forEach(e => {
      if (!e.spawned && e.x < viewRight + TILE_SIZE * 4) {
        e.spawned = true;
      }
    });
  }

  private emitCallbacks(): void {
    this.callbacks.onScore(this.score, this.coins, this.lives, Math.ceil(this.timeLeft));
  }

  // ── Render ────────────────────────────────────────────────────────────

  private render(): void {
    const ctx = this.ctx;
    const W   = this.canvas.width;
    const H   = this.canvas.height;
    const sc  = this.tileScale() * this.dpr;
    const T   = TILE_SIZE * sc;  // tile render size in canvas pixels
    const camPx = this.camX * this.dpr;
    const dpr = this.dpr;

    ctx.save();
    this.renderer.setScale(sc);

    // ── Title screen ─────────────────────────────────────────────────
    if (this.gameState === 'title') {
      this.renderer.drawStartScreen(ctx, this.cssW, this.cssH, dpr, this.globalFrame, this.playerName);
      this.input.renderControls(ctx, this.cssW, this.cssH, dpr);
      ctx.restore();
      return;
    }

    // ── Sky background ───────────────────────────────────────────────
    ctx.fillStyle = '#5C94FC';
    ctx.fillRect(0, 0, W, H);

    // ── Background decorations (parallax 0.5) ────────────────────────
    this.decors.forEach(d => {
      const px = d.x * sc - camPx * 0.5;
      if (px < -200 * sc || px > W + 200 * sc) return;
      const py = d.y * sc;
      switch (d.kind) {
        case 'cloud': this.renderer.drawCloud(ctx, px, py, d.size); break;
        case 'hill':  this.renderer.drawHill(ctx,  px, py, d.size); break;
        case 'bush':  this.renderer.drawBush(ctx,  px, py, d.size); break;
      }
    });

    // ── Tiles ────────────────────────────────────────────────────────
    const startCol = Math.max(0, Math.floor(camPx / sc / TILE_SIZE) - 1);
    const endCol   = Math.min(LEVEL_COLS - 1, Math.ceil((camPx / sc + this.cssW) / TILE_SIZE) + 1);

    for (let row = 0; row < LEVEL_ROWS; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = this.grid[row][col];
        if (tile === TileType.EMPTY) continue;
        const sx = col * T - camPx;
        const sy = row * T;
        this.renderer.drawTile(ctx, tile, sx, sy, T, this.globalFrame);
      }
    }

    // ── Flagpole ─────────────────────────────────────────────────────
    const poleScreenX = FLAGPOLE_COL * T - camPx;
    const poleTop     = 3 * T;
    const poleH       = 9 * T;
    if (poleScreenX > -T && poleScreenX < W + T) {
      this.renderer.drawFlag(ctx, poleScreenX, poleTop, poleH, this.flagProgress, T);
    }

    // ── Power-ups ─────────────────────────────────────────────────────
    this.powerUps.forEach(p => {
      if (!p.active) return;
      const sx = p.x * sc - camPx;
      const sy = p.y * sc;
      if (sx < -T || sx > W + T) return;
      this.renderer.drawMushroom(ctx, sx, sy, p.w * sc, p.h * sc);
    });

    // ── Enemies ───────────────────────────────────────────────────────
    this.enemies.forEach(e => {
      if (!e.alive || !e.spawned) return;
      const sx = e.x * sc - camPx;
      const sy = e.y * sc;
      if (sx < -T || sx > W + T) return;

      if (e.kind === 'goomba') {
        this.renderer.drawGoomba(ctx, sx, sy, e.w * sc, e.h * sc, e.frame, e.squished);
      } else {
        this.renderer.drawKoopa(ctx, sx, sy, e.w * sc, e.h * sc, e.frame, e.inShell, e.dir);
      }
    });

    // ── Particles ─────────────────────────────────────────────────────
    this.particles.forEach(p => {
      const sx = p.x * sc - camPx;
      const sy = p.y * sc;
      const alpha = p.life / p.maxLife;
      if (p.kind === 'score') {
        this.renderer.drawScorePopup(ctx, sx, sy, p.value ?? 0, alpha);
      } else if (p.kind === 'coin') {
        const sz = T * 0.6;
        this.renderer.drawPopCoin(ctx, sx - sz / 2, sy, sz);
      } else if (p.kind === 'brick') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color ?? '#C84C0C';
        ctx.fillRect(sx - T * 0.15, sy - T * 0.15, T * 0.3, T * 0.3);
        ctx.restore();
      }
    });

    // ── Mario ─────────────────────────────────────────────────────────
    const m = this.mario;
    const msx = m.x * sc - camPx;
    const msy = m.y * sc;
    const flash = m.invincible;

    if (m.state !== 'dead' || this.gameState === 'dead') {
      this.renderer.drawMario(
        ctx,
        msx, msy,
        m.w * sc, m.h * sc,
        m.state, m.dir,
        m.frame,
        flash,
        m.big,
      );
    }

    // ── HUD ───────────────────────────────────────────────────────────
    if (this.gameState === 'playing' || this.gameState === 'levelclear') {
      this.renderer.drawHUD(
        ctx,
        this.score, this.coins, this.lives, this.timeLeft,
        this.cssW, dpr, this.playerName,
      );
    }

    // ── Overlay screens ───────────────────────────────────────────────
    if (this.gameState === 'gameover') {
      this.renderer.drawGameOverScreen(ctx, this.cssW, this.cssH, dpr, this.score, this.coins);
    } else if (this.gameState === 'win' || this.gameState === 'levelclear') {
      const timeBonus = Math.ceil(this.timeLeft);
      this.renderer.drawLevelClearScreen(ctx, this.cssW, this.cssH, dpr, this.score, timeBonus);
    }

    // ── Touch controls ────────────────────────────────────────────────
    if (this.gameState === 'playing' || this.gameState === 'dead') {
      this.input.renderControls(ctx, this.cssW, this.cssH, dpr);
    }

    ctx.restore();
  }
}
