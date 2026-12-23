// =====================================================
// main.js  -  STARTS THE GAME and connects all other files
//
//   teams.js        the 16 teams            shootout.js     penalty rules
//   tournament.js   groups and knockouts    storage.js      saving
//   stadium.js      field, goal, ball       player.js       3D footballers
//   input.js        finger swipe            controllers.js  person or computer
//   match.js        one shootout            camera.js       camera
//   sound.js        sounds                  ui.js           menus and text
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { buildStadium, BALL_R, SPOT_Z } from './stadium.js';
import { loadPlayerFile, Player, idlePose, readyPose, celebratePose } from './player.js';
import { CameraMan } from './camera.js';
import { SwipeInput } from './input.js';
import { HumanController, CpuController } from './controllers.js';
import { Match } from './match.js';
import { UI } from './ui.js';
import { teamById } from './teams.js';
import { newShootout, goals, winner } from './shootout.js';
import { newTournament, myMatch, difficulty, finishRound } from './tournament.js';
import { store, save } from './storage.js';
import { setSound, wakeSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const area = $('game');

function stopWithMessage(text) { $('loading').innerHTML = `<p>${text}</p>`; $('loading').hidden = false; }

async function start() {
  // ---------- 3D PICTURE ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    stopWithMessage('This phone or browser cannot show 3D. Please update the browser (Chrome or Safari) and try again.');
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const stadium = buildStadium(scene);
  const camera = new CameraMan(area);

  // ---------- PLAYERS ----------
  const file = await loadPlayerFile();
  const [kicker, keeper] = await Promise.all([Player.create(file), Player.create(file)]);
  scene.add(kicker.root, keeper.root);

  const input = new SwipeInput($('touch'), $('trail'));
  let match = null; let paused = false; let clock = 0; let installEvent = null;
  let party = false;                                // true = your player celebrates on the result screen

  // ---------- PICTURE QUALITY ----------
  // Auto: starts high, and goes down by itself when the phone is slow
  let quality = 2;                                  // 2 = high, 1 = middle, 0 = low
  function setQuality(q) {
    quality = q;
    const sharp = [1, 1.35, 2][q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, sharp));
    stadium.setShadows(q > 0);
    resize();
  }
  function graphics() { setQuality({ auto: 2, high: 2, low: 0 }[store.settings.graphics]); }

  function resize() {
    const w = area.clientWidth; const h = area.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.fit();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(area); else window.addEventListener('resize', resize);

  // ---------- THE MENU PICTURE: your player stands in the stadium ----------
  function menuScene() {
    match = null; party = false; ui.clearMatch(); paused = false;
    const team = teamById(store.lastTeam);
    kicker.dress(team, 10, team.id.charCodeAt(0) * 3 + team.id.charCodeAt(1) * 5 + team.id.charCodeAt(2), false);
    kicker.root.position.set(0, 0, SPOT_Z); kicker.root.rotation.y = Math.PI;
    keeper.root.position.set(0, 0, -30);
    stadium.ball.position.set(-0.36, BALL_R, SPOT_Z - 0.35); stadium.ring.visible = false;
    camera.cut('menu', kicker.root.position);
  }

  // ---------- MATCHES ----------
  function playMatch({ mine, other, level, shootout, onKick, onEnd }) {
    ui.show('');
    ui.clearMatch();
    match = new Match({ stadium, kicker, keeper, camera, ui }, {
      teams: [teamById(mine), teamById(other)],
      controllers: [new HumanController(input, camera), new CpuController(level)],
      level, shootout, onKick, onEnd,
    });
  }

  const quickLevels = [0, 1, 3];
  function reallyQuick(mine, other, level) {
    playMatch({
      mine, other, level: quickLevels[level], shootout: newShootout(Math.random() < 0.5 ? 0 : 1),
      onKick() {},
      onEnd(w, s) { ui.clearMatch(); endScene(w === 0); ui.result({ won: w === 0, teams: [teamById(mine), teamById(other)], score: [goals(s, 0), goals(s, 1)] }); },
    });
  }
  // after a match: show your player behind the result
  function endScene(won) { menuScene(); camera.cut('end', kicker.root.position); party = won; }

  function reallyCup() {
    const t = store.tournament; const m = myMatch(t);
    const other = m.a === t.myTeam ? m.b : m.a;
    if (!t.live || winner(t.live) !== -1) t.live = newShootout(Math.random() < 0.5 ? 0 : 1);
    playMatch({
      mine: t.myTeam, other, level: difficulty(t), shootout: t.live,
      onKick() { save(); },                         // saved after every kick, so you can close the game
      onEnd(w, s) {
        const score = [goals(s, 0), goals(s, 1)];
        finishRound(t, score[0], score[1]); save();
        ui.clearMatch(); endScene(w === 0);
        ui.result({ won: w === 0, teams: [teamById(t.myTeam), teamById(other)], score, cup: true });
      },
    });
  }

  // First match ever: show "How to play" first
  let waiting = null;
  function withHelp(play) {
    if (store.seenHelp) { play(); return; }
    waiting = play; store.seenHelp = true; save(); ui.help('afterHelp');
  }

  const ui = new UI({
    menuScene,
    afterHelp() { const go = waiting; waiting = null; if (go) go(); else ui.menu(); },
    startQuick(mine, other, level) { withHelp(() => reallyQuick(mine, other, level)); },
    startTournament(id) { store.tournament = newTournament(id); save(); menuScene(); ui.tournament(); },
    playCup() { withHelp(reallyCup); },
    pause(on) { paused = on; },
    leaveMatch() { paused = false; if (match) match.quit(); match = null; ui.menu(); },
    setSound(on) { store.settings.sound = on; save(); wakeSound(); setSound(on); },
    setGraphics(v) { store.settings.graphics = v; save(); graphics(); },
    canInstall() {
      const installed = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
      return !installed && window.top === window.self;
    },
    install() {
      if (installEvent) { installEvent.prompt(); installEvent = null; } else ui.installHelp();
    },
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
  document.addEventListener('pointerdown', wakeSound);
  document.addEventListener('touchend', wakeSound);
  // a short touch makes the intro and the celebration shorter
  $('touch').addEventListener('click', () => { if (match && !paused) match.skip(); });

  setSound(store.settings.sound);
  graphics();
  $('loading').hidden = true;
  ui.menu();

  // ---------- DRAW AGAIN AND AGAIN ----------
  let slow = 0; let frames = 0; let last = 0;
  function step(dt) {
    clock += dt;
    if (match) match.update(dt); else { kicker.setPose(party ? celebratePose(clock, 0) : idlePose(clock)); keeper.setPose(readyPose(clock)); }
    stadium.update(dt); camera.update(dt); input.draw(dt);
  }
  renderer.setAnimationLoop((now) => {
    const real = (now - last) / 1000; last = now;
    if (!paused) step(Math.min(Math.max(real, 0.001), 0.05));
    renderer.render(scene, camera.eye);

    // Auto quality: count the slow frames
    if (store.settings.graphics === 'auto' && quality > 0 && real < 0.5) {
      frames++; if (real > 0.026) slow++;
      if (frames >= 90) { if (slow > 45) setQuality(quality - 1); frames = 0; slow = 0; }
    }
  });

  // For testing in the browser console
  window.penaltyCup = { step, renderer, scene, camera, stadium, kicker, keeper, input, ui, store, get match() { return match; } };
}

start().catch((e) => {
  console.error(e);
  stopWithMessage('The game could not start. Check the internet connection and open the page again.');
});

// ---------- PLAY WITHOUT INTERNET (only on the real website) ----------
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
