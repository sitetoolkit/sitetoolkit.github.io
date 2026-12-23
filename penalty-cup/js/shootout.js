// =====================================================
// shootout.js  -  THE RULES OF A PENALTY SHOOTOUT
// Only rules here: no 3D and no screen.
// Because of that, online matches can use the same rules later.
//   side 0 = home team (the player), side 1 = the other team
// =====================================================

export const SHOTS_EACH = 5;

// Start a new shootout. first = the side that shoots first (0 or 1)
export function newShootout(first) {
  return { first, kicks: [[], []] };          // each kick is saved as true (goal) or false
}

export const goals = (s, side) => s.kicks[side].filter(Boolean).length;

// Which side shoots now?
export function sideToKick(s) {
  const total = s.kicks[0].length + s.kicks[1].length;
  return total % 2 === 0 ? s.first : 1 - s.first;
}

export function addKick(s, isGoal) {
  s.kicks[sideToKick(s)].push(isGoal);
}

// Are we past the first 5 shots each?
export const isSuddenDeath = (s) =>
  s.kicks[0].length >= SHOTS_EACH && s.kicks[1].length >= SHOTS_EACH;

// Returns 0 or 1 when a side has won, or -1 when the shootout goes on
export function winner(s) {
  const goalsNow = [goals(s, 0), goals(s, 1)];
  const taken = [s.kicks[0].length, s.kicks[1].length];

  for (const side of [0, 1]) {
    const other = 1 - side;
    // How many goals can the other side still score?
    const left = Math.max(SHOTS_EACH - taken[other], 0);
    // In sudden death both sides must have taken the same number of shots
    const extra = taken[other] >= SHOTS_EACH && taken[side] > taken[other] ? 1 : 0;
    if (goalsNow[side] > goalsNow[other] + left + extra) return side;
  }
  return -1;
}

// The computer plays a whole shootout by itself (for matches you do not play)
export function simulate(ratingA, ratingB, random = Math.random) {
  const s = newShootout(random() < 0.5 ? 0 : 1);
  const chance = [0.66 + (ratingA - ratingB) * 0.035, 0.66 + (ratingB - ratingA) * 0.035];
  while (winner(s) === -1) addKick(s, random() < chance[sideToKick(s)]);
  return [goals(s, 0), goals(s, 1)];
}
