// =====================================================
// storage.js  -  SAVES THE GAME ON THE PHONE
// The browser keeps this data even when the game is closed.
// =====================================================

const KEY = 'penalty-cup';
let data = { settings: { sound: true, graphics: 'auto' }, tournament: null, lastTeam: 'bhu', seenHelp: false };

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) data = { ...data, ...saved, settings: { ...data.settings, ...saved.settings } };
} catch (e) { /* nothing saved yet, or saving is blocked: start fresh */ }

export const store = data;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: play without saving */ }
}
