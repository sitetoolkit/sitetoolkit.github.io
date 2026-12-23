// =====================================================
// controllers.js  -  WHO IS PLAYING: a person or the computer
//
// Each side of a match has a controller. The match only asks it:
//   askShot(send)          choose a shot, then call send(shot)
//   askDive(send, info)    choose a dive, then call send(dive)
//   stop()                 stop waiting
//
//   shot = { x, y, power, curve }   x, y = the point in the goal (metres)
//   dive = { x, y, delay }          where the hands go
//
// FOR ONLINE PLAY LATER: make one more class here, OnlineController,
// that gets the same small shot and dive objects from the other phone.
// Nothing in match.js has to change for that.
// =====================================================

import { GOAL_W, GOAL_H } from './stadium.js';

const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const between = (a, b) => a + Math.random() * (b - a);
const wobble = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;  // mostly near 0, from -2 to 2

// ---------- HOW GOOD THE COMPUTER IS ----------
// 0 = group stage / easy, 1 = quarter-final / normal, 2 = semi-final / hard, 3 = final
export const LEVELS = [
  // read: chance to see the right side     late: how late he jumps (seconds)
  // error: how far his hands are from the ball (metres)
  // corner: how close to the post he shoots   miss: chance to shoot badly
  // speed: power of his shots   help: how much your dive is helped   ring: seconds that the yellow ring shows
  { read: 0.50, late: 0.20, error: 0.60, corner: 0.62, miss: 0.14, speed: [0.10, 0.40], help: 0.50, ring: 9 },
  { read: 0.60, late: 0.16, error: 0.48, corner: 0.72, miss: 0.11, speed: [0.25, 0.60], help: 0.38, ring: 0.35 },
  { read: 0.70, late: 0.12, error: 0.38, corner: 0.80, miss: 0.08, speed: [0.40, 0.75], help: 0.30, ring: 0.2 },
  { read: 0.73, late: 0.10, error: 0.34, corner: 0.86, miss: 0.06, speed: [0.50, 0.92], help: 0.20, ring: 0 },
];

// ---------- A PERSON ON THIS PHONE ----------
export class HumanController {
  constructor(input, view) { this.input = input; this.view = view; this.isHuman = true; }

  askShot(send) {
    this.input.quick = false;
    this.input.onSwipe = (s) => {
      if (s.dy > -this.view.height() * 0.04) return;           // the swipe must go up
      this.stop();
      send(this.view.swipeToShot(s));
    };
  }

  askDive(send) {
    this.input.quick = true;
    this.input.onSwipe = (s) => { this.stop(); send(this.view.swipeToDive(s)); };
  }

  stop() { this.input.onSwipe = null; }
}

// ---------- THE COMPUTER ----------
export class CpuController {
  constructor(level) { this.level = LEVELS[level]; this.isHuman = false; }

  askShot(send) {
    const L = this.level;
    const side = Math.random() < 0.5 ? -1 : 1;
    let x = side * (GOAL_W / 2 - 0.3) * clamp(L.corner + between(-0.22, 0.12), 0, 0.97);
    if (Math.random() < 0.1) x = between(-0.6, 0.6);            // sometimes in the middle
    let y = Math.random() < 0.6 ? between(0.2, 0.9) : between(0.9, GOAL_H - 0.35);
    if (Math.random() < L.miss) {                               // a bad shot
      if (Math.random() < 0.5) x = side * (GOAL_W / 2 + between(0.1, 1.2)); else y = GOAL_H + between(0.2, 1.4);
    }
    this.timer = setTimeout(() => send({ x, y, power: between(...L.speed), curve: Math.random() < 0.35 ? between(-0.5, 0.5) : 0 }), 900);
  }

  // info.shot is the shot that was just kicked
  askDive(send, info) {
    if (!info.shot) return;                                     // he waits until the ball is kicked
    const L = this.level; const s = info.shot;
    // A hard shot or a curved shot is more difficult to read
    const read = clamp(L.read - Math.abs(s.curve) * 0.18 - s.power * 0.1, 0.1, 0.95);
    let x; let y;
    if (Math.random() < read) {
      x = s.x + wobble() * L.error; y = s.y + wobble() * L.error * 0.6;
    } else {
      x = Math.random() < 0.8 ? -Math.sign(s.x || 1) * between(1.2, 2.8) : between(-0.4, 0.4); y = between(0.3, 1.6);
    }
    send({ x: clamp(x, -3.3, 3.3), y: clamp(y, 0.2, 2.35), delay: L.late * between(0.7, 1.3) });
  }

  stop() { clearTimeout(this.timer); }
}
