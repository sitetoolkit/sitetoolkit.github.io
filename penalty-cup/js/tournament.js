// =====================================================
// tournament.js  -  GROUPS, QUARTER-FINALS, SEMI-FINALS, FINAL
// Only rules here: no 3D and no screen.
// Everything is kept in one simple object, so it is easy to save.
// =====================================================

import { TEAMS, teamById } from './teams.js';
import { simulate } from './shootout.js';

export const GROUP_NAMES = ['A', 'B', 'C', 'D'];
export const ROUND_NAMES = ['Quarter-final', 'Semi-final', 'Final'];

// Who plays who in each of the 3 group rounds (places inside a group of 4)
const GROUP_ROUNDS = [
  [[0, 1], [2, 3]],
  [[0, 2], [3, 1]],
  [[0, 3], [1, 2]],
];

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Start a new tournament with your team
export function newTournament(myTeam, random = Math.random) {
  // Strong teams are spread out: each group gets one team from each strength level
  const sorted = shuffle(TEAMS, random).sort((a, b) => b.rating - a.rating).map((t) => t.id);
  const groups = [[], [], [], []];
  for (let level = 0; level < 4; level++) {
    shuffle(sorted.slice(level * 4, level * 4 + 4), random).forEach((id, g) => groups[g].push(id));
  }

  const matches = [];
  GROUP_ROUNDS.forEach((pairs, round) => {
    groups.forEach((group, g) => {
      for (const [a, b] of pairs) {
        matches.push({ stage: 'group', round, group: g, a: group[a], b: group[b], score: null });
      }
    });
  });
  return { version: 1, myTeam, groups, matches, stage: 'group', round: 0, champion: null, live: null };
}

// The table of one group, best team first
export function groupTable(t, g) {
  const rows = t.groups[g].map((id) => ({ id, played: 0, won: 0, lost: 0, gf: 0, ga: 0, points: 0 }));
  const row = (id) => rows.find((r) => r.id === id);
  const done = t.matches.filter((m) => m.stage === 'group' && m.group === g && m.score);
  for (const m of done) {
    const [x, y] = m.score;
    for (const [id, f, ag] of [[m.a, x, y], [m.b, y, x]]) {
      const r = row(id);
      r.played++; r.gf += f; r.ga += ag;
      if (f > ag) { r.won++; r.points += 3; } else r.lost++;
    }
  }
  // Order: points, then goal difference, then goals scored,
  // then the match between the two teams
  return rows.sort((p, q) =>
    q.points - p.points ||
    (q.gf - q.ga) - (p.gf - p.ga) ||
    q.gf - p.gf ||
    headToHead(done, p.id, q.id));
}

function headToHead(done, p, q) {
  const m = done.find((x) => (x.a === p && x.b === q) || (x.a === q && x.b === p));
  if (!m) return 0;
  const winnerId = m.score[0] > m.score[1] ? m.a : m.b;
  return winnerId === p ? -1 : 1;
}

// All matches of the round that is being played now
export const currentMatches = (t) =>
  t.matches.filter((m) => m.stage === t.stage && m.round === t.round);

// Your next match, or null if you are out (or the tournament is finished)
export const myMatch = (t) =>
  currentMatches(t).find((m) => !m.score && (m.a === t.myTeam || m.b === t.myTeam)) || null;

// 0 = group stage, 1 = quarter-final, 2 = semi-final, 3 = final
export const difficulty = (t) => (t.stage === 'group' ? 0 : t.round + 1);

export function stageName(t) {
  return t.stage === 'group' ? `Group stage, match ${t.round + 1} of 3` : ROUND_NAMES[t.round];
}

const winnerOf = (m) => (m.score[0] > m.score[1] ? m.a : m.b);
export const matchWinner = winnerOf;

// Write down the result of your match. Then the computer plays the
// other matches of the round, and the next round is made.
export function finishRound(t, myGoals, otherGoals, random = Math.random) {
  const mine = myMatch(t);
  if (mine) mine.score = mine.a === t.myTeam ? [myGoals, otherGoals] : [otherGoals, myGoals];
  playOthers(t, random);
  t.live = null;
  nextRound(t);

  // You are out: play the rest, so we know the champion
  while (!t.champion && !myMatch(t)) {
    playOthers(t, random);
    nextRound(t);
  }
}

function playOthers(t, random) {
  for (const m of currentMatches(t)) {
    if (!m.score) m.score = simulate(teamById(m.a).rating, teamById(m.b).rating, random);
  }
}

function nextRound(t) {
  if (t.stage === 'group') {
    if (t.round < 2) { t.round++; return; }
    // Top 2 of each group go to the quarter-finals
    const top = t.groups.map((_, g) => groupTable(t, g).slice(0, 2).map((r) => r.id));
    const [A, B, C, D] = top;
    t.stage = 'knockout';
    t.round = 0;
    for (const [a, b] of [[A[0], B[1]], [C[0], D[1]], [B[0], A[1]], [D[0], C[1]]]) {
      t.matches.push({ stage: 'knockout', round: 0, a, b, score: null });
    }
    return;
  }
  const winners = currentMatches(t).map(winnerOf);
  if (winners.length === 1) { t.champion = winners[0]; return; }
  t.round++;
  for (let i = 0; i < winners.length; i += 2) {
    t.matches.push({ stage: 'knockout', round: t.round, a: winners[i], b: winners[i + 1], score: null });
  }
}

// Are you still in the tournament?
export function stillIn(t) {
  return t.champion ? t.champion === t.myTeam : !!myMatch(t);
}
