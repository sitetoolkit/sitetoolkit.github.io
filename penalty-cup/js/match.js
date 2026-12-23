// =====================================================
// match.js  -  ONE PENALTY SHOOTOUT ON THE 3D FIELD
// Order for every kick:
//   ready -> run (the kicker runs) -> flight -> result -> next kick
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { GOAL_W, GOAL_H, POST_R, BALL_R, SPOT_Z } from './stadium.js';
import * as pose from './player.js';
import * as rules from './shootout.js';
import { KICKER_NUMBERS } from './teams.js';
import { LEVELS } from './controllers.js';
import { sounds } from './sound.js';

const RUN_TIME = 1.05;          // seconds from the start of the run to the kick
const GRAVITY = 9.81;
const KEEPER_Z = 0.3;           // the keeper stands on his line
const DIVE_FAST = 0.36;         // the fastest dive (seconds)
const DIVE_SLOW = 0.62;         // the slowest dive
const START = { x: -0.95, z: SPOT_Z + 3.0 };          // where the kicker waits
const STRIKE = { x: -0.09, z: SPOT_Z + 0.36 };        // where he stands when he kicks

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const mix = (a, b, t) => a + (b - a) * t;

export class Match {
  // options: teams [mine, other], controllers [mine, other], level, shootout, onKick, onEnd, ui
  constructor(world, options) {
    Object.assign(this, world, options);     // world = { stadium, kicker, keeper, camera, ui }
    this.time = 0; this.over = false;
    this.setup(true);
  }

  // ---------- START OF A KICK ----------
  setup(first) {
    const s = this.shootout;
    this.side = rules.sideToKick(s);                  // 0 = you shoot, 1 = the other team shoots
    this.kickCtl = this.controllers[this.side];
    this.keepCtl = this.controllers[1 - this.side];
    const n = s.kicks[this.side].length;
    this.number = KICKER_NUMBERS[n % KICKER_NUMBERS.length];
    const seed = (team) => team.id.charCodeAt(0) * 3 + team.id.charCodeAt(1) * 5 + team.id.charCodeAt(2);
    this.kicker.dress(this.teams[this.side], this.number, seed(this.teams[this.side]) + n * 3, false);
    this.keeper.dress(this.teams[1 - this.side], 1, seed(this.teams[1 - this.side]) + 1, true);

    this.ball = this.stadium.ball;
    this.ball.position.set(0, BALL_R, SPOT_Z);
    this.vel = V(0, 0, 0); this.fly = 0; this.free = false; this.held = false;
    this.shot = null; this.dive = null; this.result = null; this.touched = false; this.hitPost = false; this.inNet = false;
    this.stadium.ring.visible = false;
    this.kicker.root.position.set(START.x, 0, START.z);
    this.kicker.root.rotation.y = this.facing(START, STRIKE);
    this.keeper.root.position.set(0, 0, KEEPER_Z); this.keeper.root.rotation.y = 0;

    this.ui.score(this);
    this.go(first || n === 0 ? 'intro' : 'ready');
  }

  facing(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); }

  go(phase) {
    this.phase = phase; this.t = 0;
    const me = this.teams[this.side];
    if (phase === 'intro') {
      this.camera.cut('face', this.kicker.root.position);
      this.ui.banner(`${me.name}  No. ${this.number}`, 'to take the penalty');
    }
    if (phase === 'ready') {
      this.camera.cut('kick');
      this.ui.banner('');
      sounds.whistle();
      if (this.kickCtl.isHuman) this.ui.hint('Swipe from the ball to the goal');
      else if (this.keepCtl.isHuman) this.ui.hint('Swipe to dive when he kicks');
      this.kickCtl.askShot((shot) => { this.shot = shot; if (this.phase === 'ready') this.go('run'); });
    }
    if (phase === 'run') {
      if (this.kickCtl.isHuman) this.ui.hint('');
      this.keepCtl.askDive((d) => this.startDive(d), { shot: null });
    }
  }

  startDive(d) {
    if (this.dive || this.phase === 'result') return;
    this.dive = { x: d.x, y: d.y, at: this.time + (d.delay || 0), early: this.phase === 'run' ? RUN_TIME - this.t : 0 };
    this.ui.hint('');
  }

  // ---------- THE FOOT TOUCHES THE BALL ----------
  kick() {
    const s = this.shot; const L = LEVELS[this.level];
    if (!this.kickCtl.isHuman && this.dive && this.dive.early > 0.28 && Math.random() < 0.35 + this.level * 0.17) {
      s.x = -Math.sign(this.dive.x || 1) * Math.abs(s.x);       // you jumped too early: he shoots to the other side
    }
    if (this.keepCtl.isHuman && L.ring > 0) {                    // yellow ring: helps you to see the shot
      this.stadium.ring.position.set(s.x, s.y, 0.02); this.stadium.ring.visible = true; this.ringTime = L.ring;
    }
    if (this.keepCtl.isHuman && this.dive) this.helpDive();
    this.T = mix(0.98, 0.52, s.power);                           // seconds until the ball is at the goal
    this.v0 = V(s.x / this.T, (s.y - BALL_R + 0.5 * GRAVITY * this.T ** 2) / this.T, -SPOT_Z / this.T);
    sounds.kick(s.power);
    this.phase = 'flight'; this.t = 0;
    if (!this.dive) this.keepCtl.askDive((d) => { this.startDive(d); if (this.keepCtl.isHuman) this.helpDive(); }, { shot: s });
  }

  // If your dive goes to the correct side, the hands move a little to the ball
  helpDive() {
    const d = this.dive; const s = this.shot; const h = LEVELS[this.level].help;
    if (d && Math.abs(d.x - s.x) < 1.4 && Math.abs(s.x) < GOAL_W / 2 + 0.2) {
      d.x = mix(d.x, s.x, h); d.y = mix(d.y, clamp(s.y, 0.2, 2.3), h);
    }
  }

  // Where is the ball u seconds after the kick (before it touches anything)?
  path(t, out) {
    const bend = this.shot.curve * 2.3 * 4 * (t / this.T) * (1 - t / this.T);
    return out.set(this.v0.x * t + bend, Math.max(BALL_R + this.v0.y * t - 0.5 * GRAVITY * t * t, BALL_R), SPOT_Z + this.v0.z * t);
  }

  // ---------- EVERY FRAME ----------
  update(dt) {
    if (this.over) return;
    this.time += dt; this.t += dt;
    this.moveKeeper();
    this.moveKicker();
    if (this.phase === 'intro' && this.t > 2.0) this.go('ready');
    if (this.phase === 'run' && this.t >= RUN_TIME) this.kick();
    if (this.phase === 'flight' || this.phase === 'result') {
      const steps = Math.max(1, Math.ceil(dt / 0.004));          // small steps, so a fast ball never jumps through a hand
      for (let i = 0; i < steps; i++) this.moveBall(dt / steps);
      if (this.stadium.ring.visible) {
        this.ringTime -= dt;
        if (this.ringTime < 0 || this.result) this.stadium.ring.visible = false;
      }
    }
    if (this.phase === 'flight' && this.t > 2.6) this.finish('missed');
    if (this.phase === 'result') this.afterResult();
  }

  moveBall(dt) {
    const b = this.ball.position;
    if (this.held) { this.holdBall(); return; }
    const old = b.clone();
    if (!this.free) {
      this.fly += dt;
      this.path(this.fly, b);
      this.vel.copy(b).sub(old).divideScalar(dt);
      if (this.fly >= this.T + 0.02) this.free = true;
    } else {
      this.vel.y -= GRAVITY * dt;
      b.addScaledVector(this.vel, dt);
      if (b.y < BALL_R) {
        b.y = BALL_R; this.vel.y = Math.abs(this.vel.y) > 0.6 ? -this.vel.y * 0.55 : 0;
        const slow = Math.exp(-dt * (this.vel.y === 0 ? 1.4 : 5)); this.vel.x *= slow; this.vel.z *= slow;
      }
    }
    // the ball turns while it moves
    this.ball.rotateOnWorldAxis(V(1, 0, 0), (this.vel.z * dt) / BALL_R * 0.6);
    this.ball.rotateOnWorldAxis(V(0, 0, 1), (-this.vel.x * dt) / BALL_R * 0.6);

    if (!this.touched && !this.inNet && !this.result) this.touchKeeper();
    if (!this.inNet) this.touchPosts();
    this.touchGoal(old);
    if (b.z < -5.95 && this.vel.z < 0) { b.z = -5.95; this.vel.z *= -0.35; this.free = true; }   // advert boards
  }

  touchKeeper() {
    const b = this.ball.position;
    if (b.z > 1.6 || b.z < -0.35) return;
    const near = V(0, 0, 0); const line = new THREE.Line3();
    for (const [a, c, r, isHand] of this.sticks) {
      line.set(a, c).closestPointToPoint(b, true, near);
      const d = near.distanceTo(b);
      if (d > r + BALL_R) continue;
      this.touched = true; this.free = true;
      sounds.save();
      if (isHand && this.shot.power < 0.45 && Math.random() < 0.6) { this.held = true; this.finish('saved'); return; }
      // The ball bounces away from the hand, always back to the field
      const away = b.clone().sub(near).normalize(); const speed = this.vel.length();
      this.vel.set(away.x * speed * 0.35 + this.vel.x * 0.35, Math.abs(away.y) * speed * 0.2 + 1.5, speed * 0.28 + 1);
      this.finish('saved');
      return;
    }
  }

  holdBall() {
    const l = this.keeper.where('handL'); const r = this.keeper.where('handR');
    this.ball.position.copy(l).add(r).multiplyScalar(0.5);
    this.ball.position.z += 0.12; this.ball.position.y = Math.max(this.ball.position.y, BALL_R);
  }

  touchPosts() {
    const b = this.ball.position; const X = GOAL_W / 2 + POST_R; const Y = GOAL_H + POST_R; const R = POST_R + BALL_R;
    if (Math.abs(b.z) > R) return;
    const bounce = (dx, dy, dz) => {
      const d = Math.hypot(dx, dy, dz);
      if (d >= R || d === 0) return;
      const n = V(dx / d, dy / d, dz / d); const into = this.vel.dot(n);
      if (into >= 0) return;
      this.vel.addScaledVector(n, -1.65 * into);
      b.addScaledVector(n, R - d);
      this.free = true; this.hitPost = true; sounds.post();
    };
    if (b.y < Y + POST_R) { bounce(b.x - X, 0, b.z); bounce(b.x + X, 0, b.z); }
    if (Math.abs(b.x) < X) bounce(0, b.y - Y, b.z);
  }

  touchGoal(old) {
    const b = this.ball.position; const W = GOAL_W / 2; const inside = Math.abs(b.x) < W && b.y < GOAL_H;
    if (!this.inNet && !this.touched && old.z >= -BALL_R && b.z < -BALL_R && inside) { this.inNet = true; this.netTouch = false; this.finish('goal'); }
    if (this.inNet) {
      // Keep the ball inside the net
      const back = -mix(2.0, 1.1, clamp(b.y / GOAL_H)) + BALL_R;
      const stop = (normalPush) => {
        if (!this.netTouch) { this.netTouch = true; this.stadium.hitNet(b, this.vel); sounds.net(); }
        this.free = true; normalPush(); this.vel.multiplyScalar(0.3);
      };
      if (b.z < back) stop(() => { b.z = back; this.vel.z *= -0.35; });
      if (Math.abs(b.x) > W - BALL_R) stop(() => { b.x = Math.sign(b.x) * (W - BALL_R); this.vel.x *= -0.4; });
      if (b.y > GOAL_H - BALL_R) stop(() => { b.y = GOAL_H - BALL_R; this.vel.y *= -0.3; });
      return;
    }
    if (this.result) return;
    if (b.z < -0.35 && !inside) this.finish('missed');
    if (this.hitPost && this.vel.z > 0 && b.z > 0.4) this.finish('post');
  }

  // ---------- RESULT ----------
  finish(result) {
    if (this.result) return;
    this.result = result; this.flightAge = this.t;
    const goal = result === 'goal'; const mine = this.side === 0;
    this.keepCtl.stop(); this.ui.hint('');
    rules.addKick(this.shootout, goal);
    this.onKick(this.shootout);
    const words = { goal: 'GOAL!', saved: 'SAVED!', missed: this.ball.position.y > GOAL_H ? 'OVER THE BAR' : 'WIDE', post: 'OFF THE POST' };
    this.ui.shout(words[result], goal === mine);
    this.ui.score(this);
    if (goal === mine) { sounds.cheer(); this.stadium.cheer(); } else sounds.groan();
    this.phase = 'result'; this.t = 0; this.shown = false;
    this.party = Math.random() < 0.5 ? 0 : 1;
  }

  afterResult() {
    if (this.t > 1.15 && !this.shown) {                // show the face of the hero
      this.shown = true;
      if (this.result === 'goal') { this.camera.cut('face', this.kicker.root.position); this.kicker.root.rotation.y = Math.PI; }
      else if (this.result === 'saved') {
        // on the grass with the ball, or standing again after the save
        const x = this.held ? this.keeper.where('chest').x : clamp(this.dive ? this.dive.x : 0, -2.5, 2.5) * 0.7;
        this.camera.cut('hero', V(x, 0, KEEPER_Z));
      }
      else { this.camera.cut('face', this.kicker.root.position); this.kicker.root.rotation.y = Math.PI; }
      this.kicker.root.updateMatrixWorld(true);
    }
    if (this.t > 3.1) {
      const w = rules.winner(this.shootout);
      if (w === -1) {
        const s = this.shootout;
        if (rules.isSuddenDeath(s) && s.kicks[0].length === s.kicks[1].length) this.ui.note('Sudden death');
        this.setup(false);
      } else { this.over = true; sounds.whistle(3); this.onEnd(w, this.shootout); }
    }
  }

  // The player touches the screen to go faster
  skip() {
    if (this.phase === 'intro' && this.t > 0.3) this.go('ready');
    else if (this.phase === 'result' && this.t > 0.9) this.t = Math.max(this.t, 3.1);
  }

  quit() { this.over = true; this.controllers.forEach((c) => c.stop()); this.stadium.ring.visible = false; }

  // ---------- PLAYERS ----------
  moveKicker() {
    const k = this.kicker; const P = this.phase;
    const turn = this.facing(START, STRIKE);
    if (P === 'intro') { k.root.rotation.y = Math.PI; k.setPose(pose.waitPose(this.time)); return; }
    if (P === 'ready') { k.root.rotation.y = turn; k.setPose(pose.waitPose(this.time)); return; }
    if (P === 'run') {
      const u = clamp(this.t / RUN_TIME);
      const go = u * u * (1.9 - 0.9 * u);                         // slow start, then faster
      k.root.position.set(mix(START.x, STRIKE.x, go), 0, mix(START.z, STRIKE.z, go));
      k.root.rotation.y = mix(turn, Math.PI * Math.sign(turn), clamp((u - 0.6) / 0.4));
      const left = this.t - RUN_TIME;
      const running = pose.runPose(0.32 + go * 2.0, clamp(u * 2.2, 0.25, 1));
      const blend = clamp((left + 0.36) / 0.13);
      k.setPose(blend > 0 ? mixPoses(running, pose.kickPose(left), blend) : mixPoses(pose.waitPose(this.time), running, clamp(this.t / 0.18)));
      return;
    }
    const since = P === 'flight' ? this.t : this.flightAge + this.t;
    if (P === 'flight' || !this.shown) { k.setPose(pose.kickPose(since)); return; }
    const t = this.t - 1.15;
    k.setPose(this.result === 'goal' ? pose.celebratePose(t, this.party) : pose.sadPose(t + 0.4));
  }

  moveKeeper() {
    const g = this.keeper;
    if (this.dive && this.time >= this.dive.at) {
      const t = this.time - this.dive.at;
      // A good keeper times his jump: his hands arrive together with the ball.
      // If he jumps before the kick he cannot do that, and he may already be on the grass.
      if (!this.dive.time) {
        const left = this.phase === 'flight' ? this.T * 0.97 - this.t : 0.42;
        this.dive.time = clamp(left, DIVE_FAST, DIVE_SLOW);
      }
      const up = this.result && this.result !== 'goal' && this.shown && !this.held;
      g.setPose(up ? pose.proudPose(this.time) : pose.divePose(this.dive.x, this.dive.y, t, this.dive.time));
      if (up) g.root.position.x = clamp(this.dive.x, -2.5, 2.5) * 0.7;
    } else g.setPose(this.result && this.result !== 'goal' && this.shown ? pose.proudPose(this.time) : pose.readyPose(this.time));
    if (this.phase === 'flight') this.sticks = g.bodySticks(); else g.root.updateMatrixWorld(true);
  }
}

function mixPoses(a, b, t) {
  const out = {};
  for (const k in a) out[k] = a[k].map((x, i) => mix(x, b[k][i], t));
  return out;
}
