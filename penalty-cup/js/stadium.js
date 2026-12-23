// =====================================================
// stadium.js  -  GRASS, LINES, GOAL, NET, BALL, CROWD, LIGHT
//
// UNITS: 1 unit = 1 metre.   x = left/right, y = height,
// z = distance. The goal line is z = 0, the ball starts at z = 11.
// =====================================================

import * as THREE from '../lib/three.module.min.js';

export const GOAL_W = 7.32;      // real goal width
export const GOAL_H = 2.44;      // real goal height
export const GOAL_D = 2.0;       // how far the net goes back
export const POST_R = 0.06;      // half the thickness of a post
export const BALL_R = 0.14;      // a real ball is 0.11; a bit bigger is easier to see
export const SPOT_Z = 11;        // penalty spot to goal line

// A picture drawn by code, used as a surface
function picture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildStadium(scene) {
  const matt = (options) => new THREE.MeshStandardMaterial({ roughness: 1, ...options });

  // ---------- SKY ----------
  scene.background = picture(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2f7fd8'); g.addColorStop(0.6, '#9fd3f5'); g.addColorStop(1, '#e8f6ff');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog('#cfe8f7', 45, 130);

  // ---------- LIGHT ----------
  scene.add(new THREE.HemisphereLight('#eaf4ff', '#5d8a4c', 1.75));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.5);
  sun.position.set(-9, 15, 17);
  sun.target.position.set(0, 0, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8, near: 2, far: 40 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  // A soft light from the other side, so faces are not dark
  const fill = new THREE.DirectionalLight('#dcebff', 1.5);
  fill.position.set(5, 6, -14);
  scene.add(fill);

  // ---------- GRASS with light and dark strips ----------
  const grass = picture(256, 512, (c) => {
    for (let i = 0; i < 2; i++) { c.fillStyle = i ? '#3f9a3a' : '#4bab43'; c.fillRect(0, i * 256, 256, 256); }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,160,.05)' : 'rgba(0,40,0,.07)';
      c.fillRect(Math.random() * 256, Math.random() * 512, 1.5, 4);
    }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(14, 9);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 66), matt({ map: grass }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = 15; ground.receiveShadow = true;
  scene.add(ground);

  // ---------- WHITE LINES ----------
  const paint = matt({ color: '#f4f8f0' });
  const line = (w, l, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), paint);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true;
    scene.add(m);
  };
  line(60, 0.12, 0, 0);
  line(18.32, 0.12, 0, 5.5); line(0.12, 5.5, -9.16, 2.75); line(0.12, 5.5, 9.16, 2.75);
  line(40.3, 0.12, 0, 16.5); line(0.12, 16.5, -20.15, 8.25); line(0.12, 16.5, 20.15, 8.25);
  const flat = (geometry, z) => {
    const m = new THREE.Mesh(geometry, paint);
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.014, z); m.receiveShadow = true; scene.add(m);
  };
  flat(new THREE.CircleGeometry(0.13, 20), SPOT_Z);
  // the "D" outside the box
  const half = Math.acos(5.5 / 9.15);
  flat(new THREE.RingGeometry(9.03, 9.15, 40, 1, -Math.PI / 2 - half, half * 2), SPOT_Z);

  // ---------- GOAL ----------
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
  const bar = (a, b, r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), white);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true; scene.add(m);
  };
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const X = GOAL_W / 2 + POST_R; const Y = GOAL_H + POST_R;
  bar(P(-X, 0, 0), P(-X, Y, 0), POST_R); bar(P(X, 0, 0), P(X, Y, 0), POST_R);
  bar(P(-X - POST_R, Y, 0), P(X + POST_R, Y, 0), POST_R);
  for (const s of [-1, 1]) { bar(P(s * X, Y, 0), P(s * X, Y, -1.1), 0.025); bar(P(s * X, Y, -1.1), P(s * X, 0, -GOAL_D), 0.025); }

  // ---------- NET ----------
  const mesh = picture(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.strokeRect(0, 0, 64, 64);
  });
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  const HOLE = 0.16;                                    // size of one hole in the net
  const netPart = (a, b, c, d, nx, ny) => {             // 4 corners, going around
    const g = new THREE.PlaneGeometry(1, 1, nx, ny);
    const pos = g.attributes.position; const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i); const v = uv.getY(i);
      const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
      pos.setXYZ(i, p.x, p.y, p.z);
      uv.setXY(i, (u * a.distanceTo(b)) / HOLE, (v * a.distanceTo(d)) / HOLE);
    }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mesh, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
    scene.add(m);
    return { geometry: g, rest: pos.array.slice() };
  };
  const nets = [
    netPart(P(-X, 0, -GOAL_D), P(X, 0, -GOAL_D), P(X, Y, -1.1), P(-X, Y, -1.1), 30, 10),
    netPart(P(-X, Y, 0), P(X, Y, 0), P(X, Y, -1.1), P(-X, Y, -1.1), 20, 4),
    netPart(P(-X, 0, 0), P(-X, 0, -GOAL_D), P(-X, Y, -1.1), P(-X, Y, 0), 6, 8),
    netPart(P(X, 0, 0), P(X, 0, -GOAL_D), P(X, Y, -1.1), P(X, Y, 0), 6, 8),
  ];
  const hit = { at: P(0, 0, 0), push: P(0, 0, 0), age: 9 };

  // ---------- BALL ----------
  const ball = new THREE.Group();
  const skin = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
  skin.castShadow = true; ball.add(skin);
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1e2b', roughness: 0.5 });
  const g = (1 + Math.sqrt(5)) / 2;
  for (const a of [-1, 1]) for (const b of [-g, g]) for (const d of [[0, a, b], [a, b, 0], [b, 0, a]]) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(BALL_R * 1.012, 12, 4, 0, Math.PI * 2, 0, 0.36), dark);
    patch.quaternion.setFromUnitVectors(P(0, 1, 0), P(...d).normalize());
    ball.add(patch);
  }
  ball.position.set(0, BALL_R, SPOT_Z);
  scene.add(ball);

  // ---------- STANDS AND CROWD ----------
  const people = (seed) => picture(1024, 512, (c, w, h) => {
    let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    c.fillStyle = '#26345e'; c.fillRect(0, 0, w, h);
    const shirts = ['#f7c325', '#e8453c', '#ffffff', '#2f6fe0', '#1fa36b', '#ff8a3c', '#f2f2f2', '#b9c6e8', '#7a3fc4'];
    const faces = ['#f0c3a0', '#c68a62', '#8a5a3b', '#5b3725'];
    const rows = 13; const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = 'rgba(8,14,38,.55)'; c.fillRect(0, r * rh + rh - 3, w, 3);
      for (let x = 0; x < w; x += 21) {
        if (rnd() < 0.09) continue;
        const px = x + 10 + rnd() * 5; const py = r * rh + 9 + rnd() * 5;
        c.fillStyle = shirts[Math.floor(rnd() * shirts.length)];
        c.beginPath(); c.roundRect ? c.roundRect(px - 8, py + 6, 16, 22, 5) : c.rect(px - 8, py + 6, 16, 22); c.fill();
        if (rnd() < 0.22) { c.lineWidth = 4; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(px - 6, py + 10); c.lineTo(px - 11, py - 7); c.moveTo(px + 6, py + 10); c.lineTo(px + 11, py - 7); c.stroke(); }
        c.fillStyle = faces[Math.floor(rnd() * faces.length)];
        c.beginPath(); c.arc(px, py - 1, 7.4, 0, 7); c.fill();
        c.fillStyle = '#1c130e'; c.beginPath(); c.arc(px, py - 3, 7.4, Math.PI, 0); c.fill();
      }
    }
  });
  const crowds = [];
  const stand = (width, x, z, turn, seed) => {
    const group = new THREE.Group();
    const tex = people(seed); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(width / 22, 1);
    const seats = new THREE.Mesh(new THREE.PlaneGeometry(width, 12.5), new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }));
    seats.position.set(0, 6.5, -3.6); seats.rotation.x = -0.56;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 1.4, 0.3), matt({ color: '#e9edf5' }));
    wall.position.set(0, 0.7, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, 5, 0.4), new THREE.MeshBasicMaterial({ color: '#1f3a9c' }));
    back.position.set(0, 13.6, -7.2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, 8.5), new THREE.MeshBasicMaterial({ color: '#dfe7f7' }));
    roof.position.set(0, 16.2, -3.6); roof.rotation.x = 0.1;
    group.add(seats, wall, back, roof);
    group.position.set(x, 0, z); group.rotation.y = turn;
    scene.add(group);
    crowds.push({ mesh: seats, y: 6.5, phase: seed });
  };
  stand(60, 0, -9.5, 0, 11);
  stand(56, -31, 16, Math.PI / 2, 23);
  stand(56, 31, 16, -Math.PI / 2, 37);
  stand(64, 0, 42, Math.PI, 41);

  // ---------- ADVERT BOARDS (change the words here) ----------
  const boardPicture = picture(2048, 64, (c) => {
    const words = [['PENALTY CUP', '#ffd21f', '#1238c8'], ['FAIR PLAY', '#1238c8', '#ffffff'], ['ONE KICK', '#e8332a', '#ffffff'], ['PLAY FREE', '#ffffff', '#1238c8']];
    words.forEach(([text, bg, fg], i) => {
      c.fillStyle = bg; c.fillRect(i * 512, 0, 512, 64);
      c.fillStyle = fg; c.font = '900 46px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, i * 512 + 256, 35);
    });
  });
  boardPicture.wrapS = THREE.RepeatWrapping;
  const boards = (width, x, z, turn) => {
    const t = boardPicture.clone(); t.repeat.set(width / 26, 1); t.offset.set(0.12, 0); t.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(width, 0.85, 0.12), new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3 }));
    b.position.set(x, 0.43, z); b.rotation.y = turn; scene.add(b);
  };
  boards(52, 0, -6.2, 0); boards(44, -26, 16, Math.PI / 2); boards(44, 26, 16, -Math.PI / 2); boards(52, 0, 37, Math.PI);

  // ---------- AIM RING: shows where the computer's shot is going ----------
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.95, depthTest: false }));
  ring.visible = false; ring.renderOrder = 5; scene.add(ring);

  let excitement = 0; let time = 0;
  const moved = P(0, 0, 0);

  return {
    ball, sun, ring,
    setShadows(on) { sun.castShadow = on; },
    cheer() { excitement = 1; },
    // The ball hits the net: push the net out at this point
    hitNet(point, speed) { hit.at.copy(point); hit.push.copy(speed).multiplyScalar(0.035).clampLength(0.15, 0.75); hit.age = 0; },
    update(dt) {
      time += dt;
      excitement = Math.max(0, excitement - dt * 0.35);
      for (const c of crowds) c.mesh.position.y = c.y + Math.abs(Math.sin(time * 7 + c.phase)) * 0.22 * excitement;
      if (hit.age < 1.6) {
        hit.age += dt;
        const k = hit.age >= 1.6 ? 0 : Math.sin(Math.min(hit.age / 0.09, 1) * Math.PI / 2) * Math.exp(-hit.age * 3.2) * Math.cos(hit.age * 9);
        for (const n of nets) {
          const pos = n.geometry.attributes.position; const r = n.rest;
          for (let i = 0; i < pos.count; i++) {
            const j = i * 3;
            const d2 = (r[j] - hit.at.x) ** 2 + (r[j + 1] - hit.at.y) ** 2 + (r[j + 2] - hit.at.z) ** 2;
            moved.copy(hit.push).multiplyScalar(k * Math.exp(-d2 * 1.1));
            pos.setXYZ(i, r[j] + moved.x, r[j + 1] + moved.y, r[j + 2] + moved.z);
          }
          pos.needsUpdate = true;
        }
      }
    },
  };
}
