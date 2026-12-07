export class InputManager {
  constructor() {
    this._down = new Set();
    this._pressed = new Set();
    this._released = new Set();
    this.anyKeyPressed = false;

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (
        [
          'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
          'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
        ].includes(code)
      ) {
        e.preventDefault();
      }
      if (!this._down.has(code)) {
        this._pressed.add(code);
      }
      this._down.add(code);
      this.anyKeyPressed = true;
    });

    window.addEventListener('keyup', (e) => {
      this._down.delete(e.code);
      this._released.add(e.code);
    });

    window.addEventListener('blur', () => {
      this._down.clear();
    });
  }

  isDown(codes) {
    for (const c of codes) {
      if (this._down.has(c)) return true;
    }
    return false;
  }

  wasPressed(codes) {
    for (const c of codes) {
      if (this._pressed.has(c)) return true;
    }
    return false;
  }

  wasReleased(codes) {
    for (const c of codes) {
      if (this._released.has(c)) return true;
    }
    return false;
  }

  endFrame() {
    this._pressed.clear();
    this._released.clear();
    this.anyKeyPressed = false;
  }

  // Semantic bindings from spec
  get left() { return this.isDown(['KeyA', 'ArrowLeft']); }
  get right() { return this.isDown(['KeyD', 'ArrowRight']); }
  get up() { return this.isDown(['KeyW', 'ArrowUp']); }
  get down() { return this.isDown(['KeyS', 'ArrowDown']); }
  get jumpHeld() { return this.isDown(['Space', 'KeyW', 'ArrowUp']); }
  get jumpPressed() { return this.wasPressed(['Space', 'KeyW', 'ArrowUp']); }
  get jumpReleased() { return this.wasReleased(['Space', 'KeyW', 'ArrowUp']); }
  get interactPressed() { return this.wasPressed(['KeyE', 'ArrowUp', 'KeyW']); }
  get primaryPressed() { return this.wasPressed(['KeyZ', 'KeyJ']); }
  get secondaryPressed() { return this.wasPressed(['KeyX', 'KeyK']); }
  get tertiaryPressed() { return this.wasPressed(['KeyC', 'KeyL']); }
  get selectTux() { return this.wasPressed(['Digit1']); }
  get selectMouse() { return this.wasPressed(['Digit2']); }
  get pausePressed() { return this.wasPressed(['KeyP', 'Escape']); }
  get restartPressed() { return this.wasPressed(['KeyR']); }
  get mutePressed() { return this.wasPressed(['KeyM']); }
}
