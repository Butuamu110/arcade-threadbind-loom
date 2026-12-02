// Draft: between looms the weaver chooses 1 of 3 weave patterns. The offer
// is drawn from the 15-pattern pool with the run seed (never the same three
// twice in a row), and each pick applies a real modifier.
import { WEAVES, applyWeave } from './data-weaves.js';

export function offerDraft(G) {
  const owned = new Set(G.upgrades.owned);
  const pool = WEAVES.filter((w) => !owned.has(w.id));
  const source = pool.length >= 3 ? pool : WEAVES;
  const picks = [];
  const bag = source.slice();
  while (picks.length < 3 && bag.length > 0) {
    const i = Math.floor(G.rng.next() * bag.length);
    picks.push(bag.splice(i, 1)[0]);
  }
  G.draft = picks;
  G.draftOffer = picks;
  G.draftPick = 0;
  G.state = 'draft';
}

export function pickDraft(G, index, audio) {
  const weave = G.draft[index];
  if (!weave) return false;
  applyWeave(G.upgrades, weave);
  if (weave.id === 'spare-spool' && G.lives < 5) G.lives += 1;
  if (audio) audio.draft();
  G.draft = [];
  G.draftOffer = [];
  G.wave += 1;
  if (G.wave > 8) {
    G.state = 'gameover';
    G.victory = true;
    return true;
  }
  G.state = 'playing';
  // beginWave lives in state.js; called from main to avoid a cycle.
  return true;
}
