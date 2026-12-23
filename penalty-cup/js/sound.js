// =====================================================
// sound.js  -  ALL SOUNDS
// The sounds are made by the phone itself, so there are no sound files.
// =====================================================

let ctx = null;          // the phone's sound machine
let master = null;       // main volume
let noise = null;        // a "shhh" sound, used for the crowd, net and kick
let crowd = null;        // crowd volume
let enabled = true;

export function setSound(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.8 : 0;
}

// Phones only allow sound after the first touch, so this is called on every touch
export function wakeSound() {
  if (!ctx) {
    const AudioMachine = window.AudioContext || window.webkitAudioContext;
    if (!AudioMachine) return;
    ctx = new AudioMachine();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.8 : 0;
    master.connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Quiet crowd in the background, all the time
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.6;
    crowd = ctx.createGain(); crowd.gain.value = 0.035;
    src.connect(f).connect(crowd).connect(master);
    src.start();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

// Stop the sound when the player leaves the game, start it when they come back
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
});

const ready = () => ctx && enabled;

// A short piece of noise: type of filter, pitch, volume, length
function hiss(type, freq, volume, time, delay = 0) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random()); s.stop(t + time);
}

// A short tone that slides from one pitch to another
function tone(type, from, to, volume, time, delay = 0) {
  if (!ready()) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + time);
}

function swell(volume, up, down) {
  if (!ready()) return;
  const t = ctx.currentTime;
  crowd.gain.cancelScheduledValues(t);
  crowd.gain.setValueAtTime(Math.max(crowd.gain.value, 0.001), t);
  crowd.gain.linearRampToValueAtTime(volume, t + up);
  crowd.gain.exponentialRampToValueAtTime(0.035, t + up + down);
}

export const sounds = {
  click() { tone('triangle', 620, 420, 0.18, 0.08); },
  kick(power) { tone('sine', 170, 45, 0.9, 0.16); hiss('lowpass', 900 + power * 1500, 0.5, 0.07); },
  net() { hiss('highpass', 2600, 0.28, 0.3); },
  post() { tone('triangle', 900, 780, 0.6, 0.5); tone('sine', 1720, 1650, 0.3, 0.4); },
  save() { tone('sine', 120, 60, 0.8, 0.13); hiss('lowpass', 700, 0.6, 0.1); },
  cheer() { swell(0.55, 0.15, 2.6); },
  groan() { swell(0.2, 0.2, 1.5); tone('sawtooth', 190, 110, 0.05, 0.9); },
  whistle(times = 1) {
    if (!ready()) return;
    for (let i = 0; i < times; i++) {
      const long = i === times - 1 ? 0.45 : 0.18;
      const at = i * 0.28;
      tone('square', 2350, 2300, 0.07, long, at);
      tone('square', 2480, 2440, 0.07, long, at);
    }
  },
};
