// The 3 Moth Queens — one phased boss per boss loom. Phases change her
// behaviour, not just her hit points: swarm, mass cut, cocoon.
export const BOSSES = {
  'moth-queen-1': {
    key: 'moth-queen-1', name: 'MOTH QUEEN', title: 'I — First Swarm',
    hp: 4, width: 460, swarm: 4, cutEvery: 9,
    phases: [
      { at: 4, text: 'PHASE 1 — she calls the swarm' },
      { at: 2, text: 'PHASE 2 — wings beat the thread loose' },
      { at: 1, text: 'PHASE 3 — she dives at the needle!' },
    ],
  },
  'moth-queen-2': {
    key: 'moth-queen-2', name: 'MOTH QUEEN', title: 'II — Storm Wings',
    hp: 5, width: 520, swarm: 6, cutEvery: 7,
    phases: [
      { at: 5, text: 'PHASE 1 — storm moths circle' },
      { at: 3, text: 'PHASE 2 — COCOON: trap 10 mothlings to crack it' },
      { at: 1, text: 'PHASE 3 — she shreds every loop she sees' },
    ],
  },
  'moth-queen-3': {
    key: 'moth-queen-3', name: 'MOTH QUEEN', title: 'III — Night Court',
    hp: 6, width: 580, swarm: 8, cutEvery: 6,
    phases: [
      { at: 6, text: 'PHASE 1 — the whole night court swarms' },
      { at: 4, text: 'PHASE 2 — COCOON OF NIGHT: trap 12 to break it' },
      { at: 2, text: 'PHASE 3 — mass cuts, no mercy, no rest' },
    ],
  },
};

export function bossPhase(boss, hpLeft) {
  let current = boss.phases[0];
  for (const p of boss.phases) {
    if (hpLeft <= p.at) current = p;
  }
  return current;
}
