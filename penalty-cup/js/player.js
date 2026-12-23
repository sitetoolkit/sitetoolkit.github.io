// =====================================================
// player.js  -  THE 3D FOOTBALLER (kicker and goalkeeper)
// Loads models/player.glb, puts on the team kit, and moves
// the arms and legs for running, kicking, diving and so on.
//
// The player looks towards +z. His left side is +x. 1 unit = 1 metre.
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const easeOut = (x) => 1 - (1 - clamp(x)) ** 2.2;

const SKIN = ['#f0c3a0', '#dca57d', '#c68a62', '#a86d48', '#7f4e33', '#5b3725'];
const HAIR = ['#17110d', '#17110d', '#2b1b12', '#4a2f1c', '#7a5230'];
const HAIR_STYLES = ['hairShort', 'hairShort', 'hairBuzz', 'hairBig'];

// ---------- POSES ----------
// A pose is a list of positions (metres) and turns (radians):
//   hips     position of the hips          hipsRot  turn of the hips
//   chest    turn of the upper body        head     turn of the head
//   hL, hR   hands, measured from the shoulder
//   fL, fR   ankles, measured from the ground point under the player
//   pL, pR   foot tilt (+ = toes down)
const ANKLE = 0.13;
export const STAND = {
  hips: [0, 0.98, 0], hipsRot: [0, 0, 0], chest: [0.02, 0, 0], head: [0, 0, 0],
  hL: [0.13, -0.47, 0.06], hR: [-0.13, -0.47, 0.06],
  fL: [0.13, ANKLE, 0], fR: [-0.13, ANKLE, 0], pL: [0], pR: [0],
};
const pose = (changes) => ({ ...STAND, ...changes });

function mixPose(a, b, t) {
  const out = {};
  for (const k in a) out[k] = a[k].map((x, i) => mix(x, b[k][i], t));
  return out;
}

// Play a list of [time, pose] smoothly
function playKeys(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      return mixPose(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    }
  }
  return keys[keys.length - 1][1];
}

export function idlePose(t) {
  const b = Math.sin(t * 2.1) * 0.006;
  const s = Math.sin(t * 0.9) * 0.02;
  return pose({
    hips: [s, 0.975 + b, 0], chest: [0.03 + b, s, -s], head: [0, -s * 3, 0],
    hL: [0.15, -0.46, 0.07 + b], hR: [-0.15, -0.46, 0.07 - b],
    fL: [0.16, ANKLE, 0.03], fR: [-0.15, ANKLE, -0.03],
  });
}

// Hands on hips: the kicker waits for the whistle
export function waitPose(t) {
  const b = Math.sin(t * 2.4) * 0.008;
  return pose({
    hips: [0.02, 0.97 + b, 0], chest: [0.04 + b, 0, 0], head: [0.06, Math.sin(t * 0.7) * 0.12, 0],
    hL: [0.05, -0.36, 0.05], hR: [-0.05, -0.36, 0.05],
    fL: [0.2, ANKLE, 0.02], fR: [-0.19, ANKLE, -0.02],
  });
}

export function runPose(phase, speed = 1) {
  const foot = (p) => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.4) { const u = p / 0.4; return [mix(0.34, -0.4, u) * speed, ANKLE + 0.05 * u * u, 0.5 * u * u]; }
    const u = (p - 0.4) / 0.6;
    return [mix(-0.4, 0.34, smooth(u)) * speed, ANKLE + Math.sin(u * Math.PI) * 0.34 * speed + 0.05 * (1 - u), mix(0.9, -0.25, u)];
  };
  const l = foot(phase); const r = foot(phase + 0.5);
  const swing = Math.cos(phase * Math.PI * 2);
  return pose({
    hips: [0, 0.94 + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.05, 0],
    hipsRot: [0.08, -swing * 0.12, 0],
    chest: [0.16, swing * 0.22, 0], head: [-0.12, 0, 0],
    hL: [0.13, -0.26, 0.2 - swing * 0.26], hR: [-0.13, -0.26, 0.2 + swing * 0.26],
    fL: [0.09, l[1], l[0]], fR: [-0.09, r[1], r[0]], pL: [l[2]], pR: [r[2]],
  });
}

// The kick. t = 0 is the moment when the foot touches the ball.
const KICK = [
  [-0.24, pose({ hips: [0.05, 0.93, -0.12], hipsRot: [0.02, -0.4, 0.05], chest: [0.1, 0.5, 0], head: [0.25, -0.05, 0],
    hL: [0.42, -0.1, 0.22], hR: [-0.32, -0.25, -0.28], fL: [0.17, ANKLE + 0.05, 0.2], fR: [-0.18, 0.55, -0.62], pL: [-0.2], pR: [1.3] })],
  [-0.09, pose({ hips: [0.07, 0.9, 0.0], hipsRot: [-0.03, -0.1, 0.1], chest: [0.2, 0.25, 0], head: [0.3, 0, 0],
    hL: [0.46, -0.08, 0.05], hR: [-0.38, -0.2, -0.1], fL: [0.17, ANKLE, 0.12], fR: [-0.17, 0.4, -0.3], pL: [0], pR: [1.2] })],
  [0.0, pose({ hips: [0.07, 0.91, 0.02], hipsRot: [-0.1, 0.2, 0.12], chest: [0.26, -0.1, 0], head: [0.25, 0, 0],
    hL: [0.42, -0.12, -0.15], hR: [-0.4, -0.2, 0.1], fL: [0.17, ANKLE, 0.1], fR: [-0.09, 0.16, 0.36], pL: [0], pR: [0.6] })],
  [0.17, pose({ hips: [0.05, 0.96, 0.12], hipsRot: [-0.3, 0.42, 0.08], chest: [0.3, -0.45, 0], head: [0.05, 0, 0],
    hL: [0.36, -0.2, -0.32], hR: [-0.42, -0.1, 0.28], fL: [0.15, ANKLE + 0.04, 0.02], fR: [0.04, 0.85, 0.72], pL: [0.4], pR: [0.1] })],
  [0.45, pose({ hips: [0.02, 0.9, 0.3], hipsRot: [0.05, 0.1, 0], chest: [0.12, -0.1, 0], head: [-0.05, 0, 0],
    hL: [0.25, -0.38, 0.05], hR: [-0.28, -0.36, 0.12], fL: [0.12, ANKLE + 0.02, 0.0], fR: [-0.1, ANKLE, 0.55], pL: [0.5], pR: [-0.1] })],
  [0.8, pose({ hips: [0, 0.97, 0.42], chest: [0.04, 0, 0], hL: [0.16, -0.45, 0.08], hR: [-0.16, -0.45, 0.08],
    fL: [0.13, ANKLE, 0.4], fR: [-0.12, ANKLE, 0.45] })],
];
export const kickPose = (t) => playKeys(KICK, t);

// Goal! Two different celebrations
export function celebratePose(t, kind) {
  if (kind === 0) {                                  // jump with both fists up
    const j = Math.abs(Math.sin(t * 5));
    return pose({ hips: [0, 0.93 + j * 0.2, 0], chest: [-0.12, Math.sin(t * 5) * 0.15, 0], head: [-0.2, 0, 0],
      hL: [0.2, 0.4 + j * 0.05, 0.12], hR: [-0.2, 0.4 + j * 0.05, 0.12],
      fL: [0.15, ANKLE + j * 0.2, -j * 0.12], fR: [-0.15, ANKLE + j * 0.2, -j * 0.05], pL: [j * 0.7], pR: [j * 0.7] });
  }
  const p = mixPose(runPose(t * 1.8, 0.8), STAND, 0); // run with arms wide, like a plane
  const a = Math.sin(t * 3) * 0.12;
  return { ...p, chest: [0.1, 0, a], hL: [0.48, 0.06 + a, 0.02], hR: [-0.48, 0.06 - a, 0.02] };
}

// Missed: hands on the head
export function sadPose(t) {
  const k = smooth(t / 0.5);
  return mixPose(STAND, pose({ hips: [0, 0.95, 0], chest: [0.22, 0, 0], head: [0.4, Math.sin(t * 1.5) * 0.15, 0],
    hL: [0.02, 0.27, 0.1], hR: [-0.02, 0.27, 0.1], fL: [0.17, ANKLE, 0], fR: [-0.17, ANKLE, 0.04] }), k);
}

export function readyPose(t) {                       // goalkeeper waits, light on his feet
  const b = Math.abs(Math.sin(t * 4.2)) * 0.035;
  return pose({ hips: [Math.sin(t * 2.1) * 0.05, 0.8 + b, -0.05], hipsRot: [0.3, 0, 0], chest: [0.2, 0, 0], head: [-0.42, 0, 0],
    hL: [0.26, -0.22, 0.3], hR: [-0.26, -0.22, 0.3], fL: [0.27, ANKLE + b * 0.4, 0], fR: [-0.27, ANKLE + b * 0.4, 0], pL: [0.1], pR: [0.1] });
}

export function proudPose(t) {                       // goalkeeper after a save
  const j = Math.abs(Math.sin(t * 6)) * 0.05;
  return pose({ hips: [0, 0.92 + j, 0], hipsRot: [0.05, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0, 0],
    hL: [0.2, 0.4 + j, 0.1], hR: [-0.2, 0.4 + j, 0.1], fL: [0.24, ANKLE, 0.05], fR: [-0.24, ANKLE, -0.02] });
}

// The dive. (x, y) = where the hands must go, t = seconds since the start,
// time = how long he needs to get there.
// Here the hands and feet are real positions, not measured from the shoulder.
export const DIVE_FALL = 0.36;
export function divePose(x, y, t, time) {
  const side = Math.sign(x) || 1;
  const far = Math.abs(x);
  const start = readyPose(0);
  const u = easeOut(t / time);

  const lean = smooth((far - 0.25) / 1.5) * mix(1.42, 0.85, clamp((y - 0.5) / 1.7));  // how flat the body is
  const REACH = 1.2;                                                                     // hips to hands
  let hx = x - side * Math.sin(lean) * REACH * (far > 0.25 ? 1 : 0);
  if (far <= 1.0) hx = x * 0.75 * (1 - lean) + hx * lean;
  const hy = clamp(y - Math.cos(lean) * REACH, 0.42 - lean * 0.12, 1.55);

  // after the hands arrive he falls to the grass
  const f = clamp((t - time) / DIVE_FALL);
  const flat = lean > 0.45 ? 1 : 0;
  const fall = f * f * flat;
  const bigLean = mix(lean, 1.5, fall);
  const lx = hx + side * 0.25 * easeOut(f) * flat;
  const standAgain = flat ? 0 : smooth((t - time - 0.15) / 0.45);
  const ly = mix(mix(hy, 0.2, fall), 0.85, standAgain);

  const hips = [mix(start.hips[0], lx, u), mix(start.hips[1], ly, u) + Math.sin(Math.PI * clamp(t / time)) * 0.06 * flat, mix(-0.05, 0.05, u)];
  const roll = -side * bigLean * u;
  const p = pose({
    hips, hipsRot: [mix(0.3, 0.08, u), 0, roll * 0.92], chest: [mix(0.2, 0.05, u), 0, roll * 0.12],
    head: [mix(-0.42, -0.2, u), 0, -roll * 0.15],
  });

  // hands: go to the ball, both together, then down to the grass with the body
  const handX = mix(x, x + side * 0.22, easeOut(f) * flat);
  const handY = mix(mix(y, 0.16, fall), 1.0, standAgain);
  const go = easeOut(t / time * 1.08);
  const across = Math.cos(lean) * 0.1; const up = Math.sin(lean) * 0.1;
  p.handsAt = [
    [mix(0.42, handX + across, go), mix(1.05, Math.max(handY + side * up, 0.1), go), mix(0.4, 0.3, go)],
    [mix(-0.42, handX - across, go), mix(1.05, Math.max(handY - side * up, 0.1), go), mix(0.4, 0.3, go)],
  ];

  // legs: push off the ground, then follow behind the body
  const down = [Math.sin(roll), -Math.cos(roll)];
  const airborne = smooth((t / time - 0.25) / 0.6) * smooth(lean / 0.6);
  const leg = (s, length, back) => {
    const hipX = hips[0] + Math.cos(roll) * 0.1 * s; const hipY = hips[1] + Math.sin(roll) * 0.1 * s;
    const ax = hipX + down[0] * length + Math.cos(roll) * 0.08 * s; const ay = hipY + down[1] * length + Math.sin(roll) * 0.08 * s;
    return [mix(0.27 * s + hips[0] * 0.55, ax, airborne), Math.max(mix(ANKLE, ay, airborne), 0.09), mix(0, back, airborne)];
  };
  p.fL = leg(1, side > 0 ? 0.62 : 0.8, side > 0 ? -0.05 : -0.22);
  p.fR = leg(-1, side > 0 ? 0.8 : 0.62, side > 0 ? -0.22 : -0.05);
  p.pL = [airborne * 0.7]; p.pR = [airborne * 0.7];
  p.legRoll = roll * airborne;
  return p;
}

// ---------- THE PLAYER ----------
const q1 = new THREE.Quaternion(); const e1 = new THREE.Euler(); const m1 = new THREE.Matrix4();
const euler = (r) => new THREE.Quaternion().setFromEuler(e1.set(r[0], r[1], r[2], 'YXZ'));

// Turn that brings a bone from its rest direction to a new direction,
// while the knee or elbow keeps pointing to "pole"
function limbTurn(restDir, restPole, dir, pole) {
  const basis = (d, p) => {
    const a = d.clone().normalize();
    const n = V().crossVectors(a, p);
    if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
    n.normalize();
    return new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(a, n, V().crossVectors(a, n)));
  };
  return basis(dir, pole).multiply(basis(restDir, restPole).invert());
}

export async function loadPlayerFile() {
  const answer = await fetch('models/player.glb');
  if (!answer.ok) throw new Error('models/player.glb is missing');
  return answer.arrayBuffer();
}

export class Player {
  static async create(file) {
    const gltf = await new GLTFLoader().parseAsync(file.slice(0), '');
    return new Player(gltf.scene);
  }

  constructor(model) {
    this.root = new THREE.Group();            // move and turn this to place the player
    this.root.add(model);
    this.bones = {}; this.parts = {};
    model.traverse((o) => {
      if (o.isBone) this.bones[o.name] = o;
      if (o.isMesh) {
        this.parts[o.name] = o;
        o.castShadow = !['eyes', 'arms', 'knees'].includes(o.name);
        o.frustumCulled = false;
        const cloth = ['shirt', 'shorts', 'sleeves', 'socks'].includes(o.name);
        o.material = new THREE.MeshStandardMaterial({
          roughness: cloth || o.name.startsWith('hair') ? 0.92 : 0.65, vertexColors: !!o.geometry.attributes.color,
          side: cloth || o.name === 'boots' ? THREE.DoubleSide : THREE.FrontSide,
        });
      }
    });
    // Where every bone is when the player stands straight (needed for the arms and legs)
    this.rest = {};
    model.updateMatrixWorld(true);
    for (const n in this.bones) this.rest[n] = this.bones[n].getWorldPosition(V());
    this.offset = {};
    for (const n in this.bones) this.offset[n] = this.bones[n].position.clone();

    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024; this.canvas.height = 512;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.flipY = false; this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 4;
    this.parts.shirt.material.map = this.texture;
    this.setPose(STAND);
  }

  // Put on a kit. look = any number: it chooses the skin, hair and size
  dress(team, number, look, isKeeper) {
    const kit = isKeeper ? keeperKit(team) : team;
    this.paintShirt(kit, number);
    const set = (name, colour) => this.parts[name].material.color.set(colour);
    const skin = SKIN[(look * 7 + 3) % SKIN.length];
    for (const p of ['skinHead', 'arms', 'hands', 'knees']) set(p, skin);
    set('eyes', '#ffffff');
    set('shorts', kit.shorts); set('socks', kit.socks); set('sleeves', kit.shirt);
    set('boots', ['#1d1d1f', '#f2f2f2', '#ff5a1f', '#2dd4c4'][look % 4]);
    set('gloves', '#f4f4f0');
    const style = HAIR_STYLES[(look * 5 + 1) % HAIR_STYLES.length];
    const hair = HAIR[(look * 3) % HAIR.length];
    for (const h of ['hairShort', 'hairBig', 'hairBuzz']) { this.parts[h].visible = h === style; set(h, hair); }
    this.parts.sleeves.visible = this.parts.gloves.visible = isKeeper;
    this.parts.arms.visible = this.parts.hands.visible = !isKeeper;
    this.root.scale.setScalar(isKeeper ? 1.04 : 0.97 + (look % 5) * 0.012);
  }

  paintShirt(kit, number) {
    const c = this.canvas.getContext('2d');
    c.fillStyle = kit.shirt; c.fillRect(0, 0, 1024, 512);
    c.fillStyle = kit.trim;
    for (const x0 of [0, 512]) {                       // front half, then back half
      c.save(); c.beginPath(); c.rect(x0, 0, 512, 512); c.clip();
      if (kit.pattern === 'stripes') for (let i = -3; i <= 3; i++) c.fillRect(x0 + 256 + i * 74 - 18, 0, 36, 512);
      if (kit.pattern === 'hoops') for (let i = 0; i < 4; i++) c.fillRect(x0, 150 + i * 96, 512, 30);
      if (kit.pattern === 'half') c.fillRect(x0 === 0 ? x0 : x0 + 256, 0, 256, 512);
      if (kit.pattern === 'sash') { c.beginPath(); c.moveTo(x0 + 90, 60); c.lineTo(x0 + 175, 60); c.lineTo(x0 + 420, 512); c.lineTo(x0 + 320, 512); c.fill(); }
      if (kit.pattern === 'plain') { c.fillRect(x0, 0, 512, 34); }
      c.restore();
    }
    const write = (x, y, size) => {
      c.font = `900 ${size}px Impact, "Arial Black", Arial, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const light = new THREE.Color(kit.shirt).getHSL({}).l > 0.55;
      c.lineWidth = size * 0.16; c.strokeStyle = light ? '#ffffff' : '#10131c'; c.fillStyle = light ? '#10131c' : '#ffffff';
      c.strokeText(number, x, y); c.fillText(number, x, y);
    };
    write(768, 225, 150);   // back
    write(256, 200, 70);    // front
    this.texture.needsUpdate = true;
  }

  // Move all bones to the pose
  setPose(p) {
    const B = this.bones; const O = this.offset; const R = this.rest;
    const hipsPos = V(...p.hips); const hipsQ = euler(p.hipsRot);
    B.hips.position.copy(hipsPos); B.hips.quaternion.copy(hipsQ);

    const half = euler(p.chest.map((x) => x / 2));
    B.spine.quaternion.copy(half); B.chest.quaternion.copy(half);
    const spineQ = hipsQ.clone().multiply(half); const chestQ = spineQ.clone().multiply(half);
    const spinePos = O.spine.clone().applyQuaternion(hipsQ).add(hipsPos);
    const chestPos = O.chest.clone().applyQuaternion(spineQ).add(spinePos);
    const headHalf = euler(p.head.map((x) => x / 2));
    B.neck.quaternion.copy(headHalf); B.head.quaternion.copy(headHalf);

    for (const s of ['L', 'R']) {
      const sign = s === 'L' ? 1 : -1;
      // ----- arm -----
      const clavPos = O['clav' + s].clone().applyQuaternion(chestQ).add(chestPos);
      let shoulder = O['arm' + s].clone().applyQuaternion(chestQ).add(clavPos);
      const target = p.handsAt ? V(...p.handsAt[s === 'L' ? 0 : 1])
        : V(...p['h' + s]).applyQuaternion(chestQ).add(shoulder);
      const toHand = target.clone().sub(shoulder).applyQuaternion(chestQ.clone().invert());
      const raise = clamp((toHand.y / toHand.length() + 0.35) / 1.35) * 0.55;     // lift the shoulder with the arm
      const clavLocal = euler([0, 0, sign * raise]);
      const clavQ = chestQ.clone().multiply(clavLocal);
      B['clav' + s].quaternion.copy(clavLocal);
      shoulder = O['arm' + s].clone().applyQuaternion(clavQ).add(clavPos);
      // elbows point back, and also out when the hand is low or close
      const pole = V(sign * 0.55, -0.25, -1).applyQuaternion(chestQ);
      this.limb('arm' + s, 'fore' + s, 'hand' + s, shoulder, target, pole, V(0, 0, -1), clavQ, null);
      // ----- leg -----
      const hip = O['thigh' + s].clone().applyQuaternion(hipsQ).add(hipsPos);
      const footTarget = V(...p['f' + s]);
      const kneePole = V(sign * 0.12, 0, 1).applyQuaternion(hipsQ);
      const footQ = euler([p['p' + s][0], sign * 0.12 + p.hipsRot[1] * 0.5, p.legRoll || 0]);
      this.limb('thigh' + s, 'shin' + s, 'foot' + s, hip, footTarget, kneePole, V(0, 0, 1), hipsQ, footQ);
    }
  }

  // Two-bone limb: bends the elbow or knee so that the hand or foot reaches its target
  limb(up, low, end, from, target, pole, restPole, parentQ, endQ) {
    const R = this.rest; const B = this.bones;
    const restUp = R[low].clone().sub(R[up]); const restLow = R[end].clone().sub(R[low]);
    const a = restUp.length(); const b = restLow.length();
    const dir = target.clone().sub(from);
    const d = clamp(dir.length(), Math.abs(a - b) + 0.02, (a + b) * 0.998);
    dir.normalize();
    const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const joint = from.clone().addScaledVector(dir, a * cos).addScaledVector(side, a * Math.sqrt(1 - cos * cos));
    const tip = from.clone().addScaledVector(dir, d);
    const upQ = limbTurn(restUp, restPole, joint.clone().sub(from), pole);
    const lowQ = limbTurn(restLow, restPole, tip.sub(joint), pole);
    B[up].quaternion.copy(parentQ).invert().multiply(upQ);
    B[low].quaternion.copy(upQ).invert().multiply(lowQ);
    if (endQ) B[end].quaternion.copy(lowQ).invert().multiply(endQ); else B[end].quaternion.identity();
  }

  where(bone, out = V()) { return this.bones[bone].getWorldPosition(out); }

  // The body as simple rounded sticks: [start, end, thickness]. Used to see if the keeper touches the ball.
  bodySticks() {
    this.root.updateMatrixWorld(true);
    const p = {}; for (const n in this.bones) p[n] = this.where(n);
    const palm = (s) => p['hand' + s].clone().add(p['hand' + s].clone().sub(p['fore' + s]).normalize().multiplyScalar(0.12));
    const top = p.head.clone().add(p.head.clone().sub(p.neck).normalize().multiplyScalar(0.12));
    const list = [[p.hips, p.chest, 0.17], [p.chest, top, 0.14]];
    for (const s of ['L', 'R']) {
      list.push([p['hand' + s], palm(s), 0.12, true], [p['arm' + s], p['fore' + s], 0.07], [p['fore' + s], p['hand' + s], 0.06],
        [p['thigh' + s], p['shin' + s], 0.09], [p['shin' + s], p['foot' + s], 0.07]);
    }
    return list;
  }
}

// Goalkeepers wear a different, bright colour
function keeperKit(team) {
  const hue = new THREE.Color(team.shirt).getHSL({}).h;
  const choices = [['#c6e821', 0.2], ['#ff7a1a', 0.07], ['#8a4fff', 0.72], ['#18c5d9', 0.52]];
  const gap = (h) => Math.min(Math.abs(h - hue), 1 - Math.abs(h - hue));
  const best = [...choices].sort((a, b) => gap(b[1]) - gap(a[1]))[0][0];
  return { shirt: best, trim: '#14171f', shorts: '#14171f', socks: best, pattern: 'plain' };
}
