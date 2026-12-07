// Lip-Synced LilMnstR HUD Dialogue System
// Uses BOTH pointing-talking/ (01-point-left .. 06-talking-explain)
// AND talking-mouth-frames/ (00-original-smile .. 06-teeth-FV) for real-time phoneme lip-sync!

const POSE_MAP = {
  pointLeft: 0,   // 01-point-left.png
  pointRight: 1,  // 02-point-right.png
  pointUp: 2,     // 03-point-up.png
  pointDown: 3,   // 04-point-down.png
  welcome: 4,     // 05-talking-welcome.png
  explain: 5,     // 06-talking-explain.png
};

function charToMouthIndex(ch) {
  if (!ch) return 0; // 00-original-smile
  const c = ch.toUpperCase();
  if ('MBP'.includes(c)) return 1;      // 01-closed-MBP
  if ('AHK'.includes(c)) return 2;      // 02-open-AH
  if ('EIYCDGJNSTXZ'.includes(c)) return 3; // 03-wide-EE
  if ('ORL'.includes(c)) return 4;      // 04-round-OH
  if ('UWQ'.includes(c)) return 5;      // 05-small-OO
  if ('FV'.includes(c)) return 6;       // 06-teeth-FV
  return 0;                             // 00-original-smile
}

export class DialogueSystem {
  constructor(audio) {
    this.audio = audio;
    this.queue = [];
    this.active = null;
    this.charIndex = 0;
    this.typeTimer = 0;
    this.holdTimer = 0;
    this.charsPerSec = 44;
    this.currentMouthIdx = 0;
    this.blipCooldown = 0;
  }

  show(text, pose = 'welcome', duration = 3.8, priority = false) {
    const entry = { text, pose, duration };
    if (priority) {
      this.active = entry;
      this.charIndex = 0;
      this.typeTimer = 0;
      this.holdTimer = duration;
      this.currentMouthIdx = 0;
      this.queue = [];
    } else {
      if (!this.active) {
        this.active = entry;
        this.charIndex = 0;
        this.typeTimer = 0;
        this.holdTimer = duration;
        this.currentMouthIdx = 0;
      } else {
        this.queue.push(entry);
      }
    }
  }

  clear() {
    this.active = null;
    this.queue = [];
  }

  update(dt) {
    if (!this.active) {
      if (this.queue.length > 0) {
        this.active = this.queue.shift();
        this.charIndex = 0;
        this.typeTimer = 0;
        this.holdTimer = this.active.duration;
        this.currentMouthIdx = 0;
      }
      return;
    }

    if (this.blipCooldown > 0) this.blipCooldown -= dt;

    if (this.charIndex < this.active.text.length) {
      this.typeTimer += dt * this.charsPerSec;
      while (this.typeTimer >= 1 && this.charIndex < this.active.text.length) {
        this.typeTimer -= 1;
        const ch = this.active.text[this.charIndex];
        this.charIndex++;
        this.currentMouthIdx = charToMouthIndex(ch);
        if (/[A-Za-z0-9]/.test(ch) && this.blipCooldown <= 0) {
          this.audio.playTalkBlip(390 + (ch.charCodeAt(0) % 9) * 24);
          this.blipCooldown = 0.065;
        }
      }
    } else {
      this.currentMouthIdx = 0; // finished typing -> smile / pointing pose
      this.holdTimer -= dt;
      if (this.holdTimer <= 0) {
        this.active = null;
      }
    }
  }

  getPortraitSprite(sprites) {
    if (!this.active) return null;
    const isTyping = this.charIndex < this.active.text.length;
    if (isTyping) {
      // Real-time lip-sync using talking-mouth-frames/
      return sprites.mouth[this.currentMouthIdx] || sprites.mouth[0];
    }
    // Contextual pointing-talking pose once sentence finishes typing!
    const poseIdx = POSE_MAP[this.active.pose] ?? 4;
    return sprites.pointing[poseIdx] || sprites.pointing[4];
  }

  getVisibleText() {
    if (!this.active) return '';
    return this.active.text.slice(0, this.charIndex);
  }
}
