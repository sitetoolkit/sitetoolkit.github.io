// =====================================================
// camera.js  -  WHERE WE LOOK FROM
// It also turns a finger swipe into a point in the goal.
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { BALL_R, SPOT_Z } from './stadium.js';

// from = camera place, to = where it looks,
// wide / high = half of the width / height (metres) that must be visible at distance "far"
const SHOTS = {
  kick: () => ({ from: [0, 2.75, 20.2], to: [0, 1.95, 0], wide: 4.3, high: 6.6, far: 20.2 }),
  face: (p) => ({ from: [p.x + 0.7, 1.35, p.z - 4.6], to: [p.x, 1.08, p.z], wide: 0.85, high: 1.25, far: 4.6 }),
  hero: (p) => ({ from: [p.x - 0.6, 1.4, p.z + 5], to: [p.x, 0.95, p.z], wide: 1.1, high: 1.3, far: 5 }),
  menu: (p, shape) => ({ from: [p.x + 0.5, 1.15, p.z - 4.6], to: [p.x + 0.02, shape > 0.5 ? 0.26 : 0.52, p.z], wide: 0.8, high: shape > 0.5 ? 2.35 : 1.8, far: 4.6 }),
  end: (p) => ({ from: [p.x + 0.5, 1.4, p.z - 4.6], to: [p.x + 0.02, 1.75, p.z], wide: 0.8, high: 1.7, far: 4.6 }),
};

export class CameraMan {
  constructor(area) {
    this.area = area;
    this.eye = new THREE.PerspectiveCamera(45, 0.5, 0.2, 170);
    this.ray = new THREE.Raycaster();
    this.t = 0;
    this.cut('menu', new THREE.Vector3(0, 0, SPOT_Z));
  }

  cut(name, point) {
    const shape = (this.area.clientWidth || 1) / (this.area.clientHeight || 1);
    this.name = name; this.shot = SHOTS[name](point || new THREE.Vector3(), shape); this.t = 0;
    this.fit(); this.place();
  }

  // Works for every screen shape: narrow phones, wide phones and tablets
  fit() {
    const w = this.area.clientWidth || 1; const h = this.area.clientHeight || 1; const s = this.shot;
    this.eye.aspect = w / h;
    const tan = Math.max(s.wide / s.far / this.eye.aspect, s.high / s.far);
    this.eye.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tan));
    this.eye.updateProjectionMatrix();
  }

  place() {
    const s = this.shot; const e = this.eye;
    e.position.set(...s.from);
    if (this.name === 'face' || this.name === 'hero') e.position.x += Math.sin(Math.min(this.t, 4) * 0.35) * 0.7;   // slow move
    e.lookAt(...s.to);
    e.updateMatrixWorld();
  }

  update(dt) { this.t += dt; this.place(); }

  height() { return this.area.clientHeight; }

  // Screen point (pixels) of a place in the 3D world
  toScreen(p) {
    const v = p.clone().project(this.eye);
    return { x: (v.x + 1) / 2 * this.area.clientWidth, y: (1 - v.y) / 2 * this.area.clientHeight };
  }

  // The point on the goal line (z = 0) behind a screen point
  toGoal(x, y) {
    this.ray.setFromCamera(new THREE.Vector2(x / this.area.clientWidth * 2 - 1, 1 - y / this.area.clientHeight * 2), this.eye);
    const o = this.ray.ray.origin; const d = this.ray.ray.direction;
    if (d.z > -0.01) return { x: 0, y: 9 };
    const k = -o.z / d.z;
    return { x: o.x + d.x * k, y: o.y + d.y * k };
  }

  // Direction = aim, length = height, speed = power, bend = curve
  swipeToShot(s) {
    const ball = this.toScreen(new THREE.Vector3(0, BALL_R, SPOT_Z));
    const ground = this.toScreen(new THREE.Vector3(0, 0.2, 0));
    let dx = s.dx; let dy = s.dy;
    const need = ground.y - ball.y;                      // a short swipe still reaches the goal, low on the ground
    if (dy > need) { dx *= Math.min(need / dy, 4); dy = need; }
    const p = this.toGoal(ball.x + dx, ball.y + dy);
    const speed = s.length / this.area.clientHeight / (s.time / 1000);          // screen heights per second
    const power = Math.min(Math.max((speed - 0.5) / 3.0, 0), 1);
    const wild = Math.max(0, power - 0.8) * 2.2;          // very hard shots are less exact
    return {
      x: Math.min(Math.max(p.x + (Math.random() - 0.5) * (0.12 + wild), -9), 9),
      y: Math.min(Math.max(p.y + (Math.random() - 0.4) * wild, BALL_R + 0.03), 6),
      power,
      curve: Math.min(Math.max(Math.abs(s.curve) < 0.035 ? 0 : s.curve * 3, -1), 1),
    };
  }

  // Swipe to the place where the goalkeeper must jump
  swipeToDive(s) {
    const from = this.toScreen(new THREE.Vector3(0, 0.9, 0));
    const p = this.toGoal(from.x + s.dx * 1.6, from.y + s.dy * 1.6);
    return { x: Math.min(Math.max(p.x, -3.35), 3.35), y: Math.min(Math.max(p.y, 0.2), 2.35), delay: 0 };
  }
}
