import { screenDirToWorldDir, screenToWorld } from './iso';

export type BufferedAction = 'attack' | 'special' | 'omega_attack' | 'omega_special' | 'dash' | 'cast' | 'call' | 'interact';

export class InputManager {
  keys = new Set<string>();
  mouseScreenX = 0;
  mouseScreenY = 0;
  mouseLeftDown = false;
  mouseRightDown = false;
  leftHoldTime = 0;
  rightHoldTime = 0;
  leftTriggeredOmega = false;
  rightTriggeredOmega = false;
  leftReleasedTap = false;
  rightReleasedTap = false;
  buffer: Array<{ action: BufferedAction; time: number }> = [];
  onToggleBuild?: () => void;
  onToggleMute?: () => void;
  onEscape?: () => void;
  onCanvasClick?: (wx: number, wy: number) => void;
  private canvas: HTMLCanvasElement;
  private getCam: () => { camX: number; camY: number; viewW: number; viewH: number };

  constructor(
    canvas: HTMLCanvasElement,
    getCam: () => { camX: number; camY: number; viewW: number; viewH: number }
  ) {
    this.canvas = canvas;
    this.getCam = getCam;
    this.bind();
  }

  private bind() {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  destroy() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleBlur = () => {
    this.keys.clear();
    this.mouseLeftDown = false;
    this.mouseRightDown = false;
    this.leftHoldTime = 0;
    this.rightHoldTime = 0;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'Space' || code === 'Tab' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
      e.preventDefault();
    }

    if (e.repeat) return;
    this.keys.add(code);

    if (code === 'Space') {
      this.pushBuffer('dash');
    } else if (code === 'KeyQ') {
      this.pushBuffer('cast');
    } else if (code === 'KeyF') {
      this.pushBuffer('call');
    } else if (code === 'KeyE') {
      this.pushBuffer('interact');
    } else if (code === 'KeyJ') {
      this.pushBuffer('attack');
    } else if (code === 'KeyK') {
      this.pushBuffer('special');
    } else if (code === 'Tab' || code === 'KeyB') {
      this.onToggleBuild?.();
    } else if (code === 'KeyM') {
      this.onToggleMute?.();
    } else if (code === 'Escape') {
      this.onEscape?.();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  };

  private handleMouseDown = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    if (e.button === 0) {
      this.mouseLeftDown = true;
      this.leftHoldTime = 0;
      this.leftTriggeredOmega = false;
      this.pushBuffer('attack');
      const cam = this.getCam();
      const w = screenToWorld(this.mouseScreenX, this.mouseScreenY, cam.camX, cam.camY, cam.viewW, cam.viewH);
      this.onCanvasClick?.(w.wx, w.wy);
    } else if (e.button === 2) {
      this.mouseRightDown = true;
      this.rightHoldTime = 0;
      this.rightTriggeredOmega = false;
      this.pushBuffer('special');
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      if (this.leftTriggeredOmega) {
        this.pushBuffer('omega_attack');
      }
      this.mouseLeftDown = false;
      this.leftHoldTime = 0;
      this.leftTriggeredOmega = false;
    } else if (e.button === 2) {
      if (this.rightTriggeredOmega) {
        this.pushBuffer('omega_special');
      }
      this.mouseRightDown = false;
      this.rightHoldTime = 0;
      this.rightTriggeredOmega = false;
    }
  };

  pushBuffer(action: BufferedAction) {
    this.buffer.push({ action, time: performance.now() });
    if (this.buffer.length > 8) this.buffer.shift();
  }

  consume(action: BufferedAction): boolean {
    const now = performance.now();
    this.buffer = this.buffer.filter((b) => now - b.time <= 160);
    const idx = this.buffer.findIndex((b) => b.action === action);
    if (idx !== -1) {
      this.buffer.splice(idx, 1);
      return true;
    }
    return false;
  }

  update(dt: number, omegaThreshold: number) {
    if (this.mouseLeftDown) {
      this.leftHoldTime += dt;
      if (this.leftHoldTime >= omegaThreshold) {
        this.leftTriggeredOmega = true;
      }
    }
    if (this.mouseRightDown) {
      this.rightHoldTime += dt;
      if (this.rightHoldTime >= omegaThreshold) {
        this.rightTriggeredOmega = true;
      }
    }
  }

  getMoveWorldDir() {
    let sx = 0;
    let sy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) sx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) sx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) sy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) sy += 1;
    return screenDirToWorldDir(sx, sy);
  }

  getAimWorldPos() {
    const cam = this.getCam();
    return screenToWorld(this.mouseScreenX, this.mouseScreenY, cam.camX, cam.camY, cam.viewW, cam.viewH);
  }
}
