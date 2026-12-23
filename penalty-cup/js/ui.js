// =====================================================
// ui.js  -  MENUS, SCOREBOARD AND TEXT ON THE SCREEN
// =====================================================

import { TEAMS, teamById } from './teams.js';
import { SHOTS_EACH, goals, isSuddenDeath } from './shootout.js';
import { GROUP_NAMES, ROUND_NAMES, groupTable, myMatch, stageName, matchWinner, stillIn } from './tournament.js';
import { store, save } from './storage.js';
import { sounds } from './sound.js';

const $ = (id) => document.getElementById(id);

// A small picture of the team shirt
let shirtCount = 0;
export function shirt(team, size = 40) {
  const id = `shirt${(shirtCount += 1)}`;
  const body = 'M14 5 L4 11 L8 21 L13 18.5 V43 H35 V18.5 L40 21 L44 11 L34 5 C31 9 17 9 14 5Z';
  const art = {
    plain: `<path d="M14 5C17 9 31 9 34 5" fill="none" stroke="${team.trim}" stroke-width="4"/>`,
    stripes: [11, 21, 31].map((x) => `<rect x="${x}" y="0" width="5" height="48" fill="${team.trim}"/>`).join(''),
    half: `<rect x="0" y="0" width="24" height="48" fill="${team.trim}"/>`,
    sash: `<path d="M8 6 L18 6 L42 44 L30 44Z" fill="${team.trim}"/>`,
    hoops: [16, 25, 34].map((y) => `<rect x="0" y="${y}" width="48" height="4" fill="${team.trim}"/>`).join(''),
  }[team.pattern];
  return `<svg class="shirt" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><path d="${body}" fill="${team.shirt}"/><g clip-path="url(#${id})">${art}</g><path d="${body}" fill="none" stroke="rgba(10,18,60,.45)" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}

export class UI {
  constructor(actions) {
    this.actions = actions;               // functions from main.js
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      sounds.click();
      const [name, value] = b.dataset.do.split(':');
      if (this[name]) this[name](value); else this.actions[name](value);
    });
  }

  // Show one screen. An empty name = only the 3D game.
  show(html, kind = 'panel') {
    const s = $('screen');
    s.className = html ? `on ${kind}` : '';
    s.innerHTML = html || '';
    s.scrollTop = 0;
    $('hud').hidden = !!html;
  }

  // ---------- MAIN MENU ----------
  menu() {
    this.actions.menuScene();
    const t = store.tournament;
    const going = t && !t.champion;
    this.show(`
      <h1>Penalty <br>Cup</h1>
      <div class="bottom">
        ${going ? `<button class="main" data-do="tournament">Continue tournament<small>${teamById(t.myTeam).name}, ${stageName(t).toLowerCase()}</small></button>`
    : '<button class="main" data-do="pickTeam:cup">Tournament</button>'}
        <button data-do="quick">Quick match</button>
        <div class="row"><button data-do="settings">Settings</button><button data-do="help">How to play</button></div>
        ${this.actions.canInstall() ? '<button class="link" data-do="install">Put this game on my phone</button>' : ''}
        <a class="about" href="about.html">About this game</a>
      </div>`, 'menu');
  }

  // ---------- CHOOSE A TEAM ----------
  pickTeam(mode) {
    this.mode = mode;
    const now = mode === 'other' ? this.other : store.lastTeam;
    this.show(`
      ${this.head(mode === 'other' ? 'Choose the other team' : 'Choose your team', mode === 'cup' ? 'menu' : 'quick')}
      <div class="teams">${TEAMS.map((t) => `<button data-do="teamChosen:${t.id}" class="${t.id === now ? 'now' : ''}">${shirt(t, 46)}<span>${t.name}</span></button>`).join('')}</div>`);
  }

  teamChosen(id) {
    if (this.mode === 'other') { this.other = id; if (id === store.lastTeam) store.lastTeam = TEAMS.find((t) => t.id !== id).id; this.quick(); return; }
    store.lastTeam = id; save();
    if (this.mode === 'cup') this.actions.startTournament(id);
    else { if (this.other === id) this.other = null; this.quick(); }
  }

  head(title, back) {
    return `<header><button class="back" data-do="${back}" aria-label="Back"><svg width="22" height="22" viewBox="0 0 22 22"><path d="M14 3 L6 11 L14 19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${title}</h2></header>`;
  }

  // ---------- QUICK MATCH ----------
  quick() {
    const mine = teamById(store.lastTeam);
    if (!this.other) { const rest = TEAMS.filter((t) => t.id !== mine.id); this.other = rest[Math.floor(Math.random() * rest.length)].id; }
    const other = teamById(this.other);
    if (this.level === undefined) this.level = 0;
    this.show(`
      ${this.head('Quick match', 'menu')}
      <div class="versus">
        <button data-do="pickTeam:mine">${shirt(mine, 92)}<b>${mine.name}</b><small>You. Tap to change</small></button>
        <i>v</i>
        <button data-do="pickTeam:other">${shirt(other, 92)}<b>${other.name}</b><small>Computer. Tap to change</small></button>
      </div>
      <h3>Computer</h3>
      <div class="choice">${['Easy', 'Normal', 'Hard'].map((n, i) => `<button data-do="setLevel:${i}" class="${i === this.level ? 'now' : ''}">${n}</button>`).join('')}</div>
      <div class="bottom"><button class="main" data-do="playQuick">Play</button></div>`);
  }

  setLevel(i) { this.level = Number(i); this.quick(); }
  playQuick() { this.actions.startQuick(store.lastTeam, this.other, this.level); }

  // ---------- TOURNAMENT ----------
  tournament() {
    const t = store.tournament;
    if (!t) { this.pickTeam('cup'); return; }
    const m = myMatch(t); const me = teamById(t.myTeam);
    let top;
    if (t.champion) {
      const c = teamById(t.champion);
      top = `<div class="next ${c.id === me.id ? 'won' : ''}">${shirt(c, 84)}<b>${c.id === me.id ? 'You are the champion!' : `${c.name} won the cup`}</b>
        ${c.id === me.id ? '' : `<small>${this.howFar(t)}</small>`}<button class="main" data-do="newCup">New tournament</button></div>`;
    } else {
      const other = teamById(m.a === t.myTeam ? m.b : m.a);
      top = `<div class="next"><small>${stageName(t)}</small><div class="pair">${shirt(me, 58)}<b>${me.name} v ${other.name}</b>${shirt(other, 58)}</div>
        <button class="main" data-do="playCup">${t.live ? 'Continue the match' : 'Play'}</button></div>`;
    }
    const myGroup = t.groups.findIndex((g) => g.includes(t.myTeam));
    const order = [myGroup, ...[0, 1, 2, 3].filter((g) => g !== myGroup)];
    this.show(`${this.head('Tournament', 'menu')}${top}${this.knockout(t)}${order.map((g) => this.table(t, g)).join('')}
      ${t.champion ? '' : '<button class="link" data-do="askNewCup">Stop and start a new tournament</button>'}`);
  }

  howFar(t) {
    const last = [...t.matches].reverse().find((m) => m.a === t.myTeam || m.b === t.myTeam);
    return last.stage === 'group' ? 'You went out in the group stage' : `You went out in the ${ROUND_NAMES[last.round].toLowerCase()}`;
  }

  table(t, g) {
    return `<h3>Group ${GROUP_NAMES[g]}</h3><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>Goals</th><th>Pts</th></tr></thead><tbody>
      ${groupTable(t, g).map((r, i) => `<tr class="${i < 2 ? 'in' : ''} ${r.id === t.myTeam ? 'me' : ''}"><td>${shirt(teamById(r.id), 24)}${teamById(r.id).name}</td><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.gf}:${r.ga}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>`;
  }

  knockout(t) {
    if (t.stage === 'group') return '';
    return [2, 1, 0].map((round) => {
      const list = t.matches.filter((m) => m.stage === 'knockout' && m.round === round);
      if (!list.length) return '';
      const line = (m, id, n) => `<span class="${m.score && matchWinner(m) !== id ? 'out' : ''} ${id === t.myTeam ? 'me' : ''}">${shirt(teamById(id), 24)}${teamById(id).name}<b>${m.score ? m.score[n] : ''}</b></span>`;
      return `<h3>${ROUND_NAMES[round]}${round < 2 ? 's' : ''}</h3><div class="ko">${list.map((m) => `<div>${line(m, m.a, 0)}${line(m, m.b, 1)}</div>`).join('')}</div>`;
    }).join('');
  }

  askNewCup() {
    this.show(`${this.head('Start again?', 'tournament')}<p>Your tournament with ${teamById(store.tournament.myTeam).name} will be deleted.</p>
      <div class="bottom"><button class="main" data-do="newCup">Delete and start new</button><button data-do="tournament">Keep playing</button></div>`);
  }

  newCup() { store.tournament = null; save(); this.pickTeam('cup'); }

  // ---------- SETTINGS, HELP, INSTALL ----------
  settings() {
    const s = store.settings;
    const pick = (name, list) => `<div class="choice">${list.map(([v, text]) => `<button data-do="${name}:${v}" class="${String(s[name === 'setSound' ? 'sound' : 'graphics']) === v ? 'now' : ''}">${text}</button>`).join('')}</div>`;
    this.show(`${this.head('Settings', 'menu')}
      <h3>Sound</h3>${pick('setSound', [['true', 'On'], ['false', 'Off']])}
      <h3>Graphics</h3>${pick('setGraphics', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']])}
      <p>Choose Low if the game is slow on your phone.</p>`);
  }

  setSound(v) { this.actions.setSound(v === 'true'); this.settings(); }
  setGraphics(v) { this.actions.setGraphics(v); this.settings(); }

  help(next) {
    const row = (d, title, text) => `<li><svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">${d}</svg><div><b>${title}</b>${text}</div></li>`;
    const ball = '<circle cx="36" cy="60" r="7" fill="#fff"/>'; const y = 'fill="none" stroke="#ffd21f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
    const goal = '<path d="M10 24V8H62V24" fill="none" stroke="#fff" stroke-width="3"/>';
    this.show(`${this.head('How to play', 'menu')}<ul class="help">
      ${row(`${goal}${ball}<path d="M37 48 L52 17 M43 20 L52 16 L55 26" ${y}/>`, 'Shoot', 'Swipe from the ball to the place in the goal where you want it. Swipe too far and it goes over the bar.')}
      ${row(`${goal}${ball}<path d="M36 50V18 M28 26L36 17L44 26 M22 48V36 M50 48V36" ${y}/>`, 'Power', 'A fast swipe is a hard shot. Very hard shots are less exact.')}
      ${row(`${goal}${ball}<path d="M40 48 C62 40 58 24 42 17 M53 14 L41 17 L47 28" ${y}/>`, 'Curve', 'Draw a curved line to bend the ball around the keeper.')}
      ${row(`${goal}<circle cx="36" cy="16" r="5" fill="#fff"/><path d="M36 24V40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M44 30H64 M56 22L64 30L56 38" ${y}/>`, 'Save', 'Swipe the way you want to dive when he kicks the ball. If you jump too early, he may shoot to the other side.')}
      </ul><div class="bottom"><button class="main" data-do="${next || 'menu'}">${next ? 'Start' : 'OK'}</button></div>`);
  }

  installHelp() {
    this.show(`${this.head('Put it on your phone', 'menu')}
      <h3>iPhone</h3><ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an arrow up).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>
      <h3>Android</h3><ol><li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>three dots</b> at the top right.</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li></ol>`);
  }

  // ---------- END OF A MATCH ----------
  result({ won, teams, score, cup }) {
    const t = store.tournament;
    const text = !cup ? '' : t.champion === t.myTeam ? 'You are the champion!' : stillIn(t) ? (won ? `Next: ${stageName(t).toLowerCase()}` : 'You are still in the tournament') : this.howFar(t);
    this.show(`<div class="end ${won ? 'won' : ''}"><h1>${won ? 'You win!' : 'You lose'}</h1>
      <div class="final">${shirt(teams[0], 76)}<b>${score[0]}<i>:</i>${score[1]}</b>${shirt(teams[1], 76)}</div>
      <p>${teams[0].name} v ${teams[1].name}</p>${text ? `<p><b>${text}</b></p>` : ''}</div>
      <div class="bottom">${cup ? '<button class="main" data-do="tournament">Continue</button>' : '<button class="main" data-do="playQuick">Play again</button><button data-do="menu">Menu</button>'}</div>`, 'menu finish');
  }

  askQuit() { this.actions.pause(true); $('quit').hidden = false; }
  keepPlaying() { this.actions.pause(false); $('quit').hidden = true; }
  leave() { $('quit').hidden = true; this.actions.leaveMatch(); }

  // ---------- DURING A MATCH ----------
  score(match) {
    const s = match.shootout; const side = match.side;
    const sudden = isSuddenDeath(s) || s.kicks[0].length > SHOTS_EACH || s.kicks[1].length > SHOTS_EACH;
    const dots = (k) => {
      const from = sudden ? Math.max(0, Math.max(s.kicks[0].length, s.kicks[1].length) - 5) : 0;
      let out = '';
      for (let i = from; i < from + SHOTS_EACH; i++) out += `<i class="${k[i] === undefined ? '' : k[i] ? 'yes' : 'no'}"></i>`;
      return out;
    };
    $('score').innerHTML = [0, 1].map((n) => `<div class="${side === n && !match.result ? 'turn' : ''}">${shirt(match.teams[n], 30)}<b>${match.teams[n].short}</b><span>${dots(s.kicks[n])}</span><strong>${goals(s, n)}</strong></div>`).join('');
  }

  hint(text) { $('hint').textContent = text; $('hint').hidden = !text; }
  banner(title, text = '') { $('banner').innerHTML = title ? `<b>${title}</b>${text}` : ''; $('banner').hidden = !title; }

  shout(text, good) {
    const s = $('shout');
    s.textContent = text; s.className = good ? 'good' : 'bad'; s.hidden = false;
    clearTimeout(this.shoutTimer);
    this.shoutTimer = setTimeout(() => { s.hidden = true; }, 1700);
  }

  note(text) { this.shout(text, true); }

  clearMatch() { this.hint(''); this.banner(''); $('shout').hidden = true; }
}
