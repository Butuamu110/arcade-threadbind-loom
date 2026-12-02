// The 15 weave patterns — the draft pool. Each is a real modifier read by
// gameplay code (thread.js, sprites.js, boss.js); nothing here is flavour-only.
export const WEAVES = [
  { id: 'double-thread', name: 'DOUBLE THREAD', glyph: '≋', tier: 1,
    text: 'Weave two threads at once: capture radius +50%.',
    apply: (u) => { u.captureBonus += 0.5; } },
  { id: 'steel-knot', name: 'STEEL KNOT', glyph: '✦', tier: 1,
    text: 'Knots hold: a loop survives 1 extra gnawer bite.',
    apply: (u) => { u.knotArmor += 1; } },
  { id: 'snare-net', name: 'SNARE NET', glyph: '✳', tier: 1,
    text: 'Loops close 40% wider: +40% loop area counts as trapped.',
    apply: (u) => { u.snareBonus += 0.4; } },
  { id: 'lightning-needle', name: 'LIGHTNING NEEDLE', glyph: '⚡', tier: 2,
    text: 'Cinch strikes instantly: perfect window +60% wider.',
    apply: (u) => { u.perfectWide += 0.6; } },
  { id: 'long-spool', name: 'LONG SPOOL', glyph: '◎', tier: 1,
    text: '+120 thread length. Giant loops without running dry.',
    apply: (u) => { u.spoolBonus += 120; } },
  { id: 'gold-fibre', name: 'GOLD FIBRE', glyph: '◆', tier: 2,
    text: 'Every trapped sprite pays +25% score.',
    apply: (u) => { u.scoreBonus += 0.25; } },
  { id: 'moth-balm', name: 'MOTH BALM', glyph: '❋', tier: 1,
    text: 'Mothlings calm down: their flee speed −30%.',
    apply: (u) => { u.calmBonus += 0.3; } },
  { id: 'quick-hands', name: 'QUICK HANDS', glyph: '✋', tier: 1,
    text: 'Spool refills 50% faster between weaves.',
    apply: (u) => { u.regenBonus += 0.5; } },
  { id: 'spare-spool', name: 'SPARE SPOOL', glyph: '🧵', tier: 2,
    text: '+1 thread spool (life) right now, up to 5.',
    apply: (u) => { u.extraLife += 1; } },
  { id: 'shard-magnet', name: 'SHARD MAGNET', glyph: '🧲', tier: 2,
    text: 'Shattered sprites drop +1 bonus shard each (+50 pts).',
    apply: (u) => { u.shardBonus += 50; } },
  { id: 'iron-needle', name: 'IRON NEEDLE', glyph: '🪡', tier: 2,
    text: 'Bites hurt less: needle mercy lasts +1.0s after a bite.',
    apply: (u) => { u.mercyBonus += 1.0; } },
  { id: 'wide-net', name: 'WIDE NET', glyph: '⊕', tier: 3,
    text: 'Trap 2 extra sprites per loop, even past the rim.',
    apply: (u) => { u.trapBonus += 2; } },
  { id: 'queen-bane', name: 'QUEEN-BANE', glyph: '♛', tier: 3,
    text: 'Cinch shockwaves wound the Moth Queen twice as hard.',
    apply: (u) => { u.bossBonus += 1; } },
  { id: 'tension-master', name: 'TENSION MASTER', glyph: '⏱', tier: 3,
    text: 'Tension rises 40% slower. Giant loops stay safe longer.',
    apply: (u) => { u.tensionBonus += 0.4; } },
  { id: 'combo-loom', name: 'COMBO LOOM', glyph: '∞', tier: 3,
    text: 'Combo never resets on a snapped loop — only on a bite.',
    apply: (u) => { u.comboSafe = true; } },
];

export function freshUpgrades() {
  return {
    captureBonus: 0, knotArmor: 0, snareBonus: 0, perfectWide: 0,
    spoolBonus: 0, scoreBonus: 0, calmBonus: 0, regenBonus: 0,
    extraLife: 0, shardBonus: 0, mercyBonus: 0, trapBonus: 0,
    bossBonus: 0, tensionBonus: 0, comboSafe: false,
    owned: [],
  };
}

export function applyWeave(upgrades, weave) {
  weave.apply(upgrades);
  upgrades.owned.push(weave.id);
}
