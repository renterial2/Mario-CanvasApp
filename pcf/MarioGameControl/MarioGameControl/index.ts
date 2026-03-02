// ============================================================
// index.ts – PCF StandardControl entry point
// Bridges Power Apps Canvas App ↔ GameEngine
// ============================================================

import { IInputs, IOutputs } from './generated/ManifestTypes';
import { GameEngine, GameCallbacks } from './GameEngine';

export class MarioGameControl implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private container!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private engine!: GameEngine;
  private notifyOutputChanged!: () => void;
  private context!: ComponentFramework.Context<IInputs>;

  // Output state (written by GameEngine, read by Power Apps)
  private _score: number   = 0;
  private _lives: number   = 3;
  private _coins: number   = 0;
  private _time:  number   = 400;
  private _state: string   = 'title';

  // Resize observer
  private resizeObserver: ResizeObserver | null = null;

  // ── PCF lifecycle ──────────────────────────────────────────────────

  init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary,
    container: HTMLDivElement,
  ): void {
    this.context             = context;
    this.notifyOutputChanged = notifyOutputChanged;
    this.container           = container;

    // Style the host container
    container.style.cssText = [
      'width:100%; height:100%; overflow:hidden;',
      'position:relative; background:#000;',
      'touch-action:none; user-select:none;',
    ].join('');

    // Create canvas
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'display:block; touch-action:none;';
    container.appendChild(this.canvas);

    // Create game engine
    const callbacks: GameCallbacks = {
      onScore: (score, coins, lives, time) => {
        this._score = score;
        this._coins = coins;
        this._lives = lives;
        this._time  = time;
        this.notifyOutputChanged();
      },
      onStateChange: (state) => {
        this._state = state;
        this.notifyOutputChanged();
      },
    };

    this.engine = new GameEngine(this.canvas, callbacks);
    const name  = context.parameters.PlayerName?.raw ?? 'MARIO';
    this.engine.setPlayerName(name);

    // Watch container size
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.engine.resize();
      });
      this.resizeObserver.observe(container);
    }

    this.engine.start();
  }

  updateView(context: ComponentFramework.Context<IInputs>): void {
    this.context = context;
    const name = context.parameters.PlayerName?.raw ?? 'MARIO';
    this.engine.setPlayerName(name);
    this.engine.resize();
  }

  getOutputs(): IOutputs {
    return {
      Score:         this._score,
      Lives:         this._lives,
      Coins:         this._coins,
      TimeRemaining: this._time,
      GameState:     this._state,
    };
  }

  destroy(): void {
    this.resizeObserver?.disconnect();
    this.engine.destroy();
  }
}
