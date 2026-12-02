// The 8 looms: 4 weaving seasons × 2 patterns. Each loom sets the wave's
// sprite mix, count and mood line shown on the HUD.
export const LOOMS = [
  { n: 1, season: 'SPRING', pattern: 'Seedling Loom', sprites: 8,
    mix: { wisp: 5, dart: 2, gnawer: 1, mothling: 0 },
    line: 'First thaw — the wild sprites wake hungry.' },
  { n: 2, season: 'SPRING', pattern: 'Rain Loom', sprites: 10,
    mix: { wisp: 5, dart: 3, gnawer: 2, mothling: 0 },
    line: 'Rain on the warp — darts run faster in the wet.' },
  { n: 3, season: 'SUMMER', pattern: 'Sun Loom', sprites: 12, boss: 'moth-queen-1',
    mix: { wisp: 5, dart: 3, gnawer: 2, mothling: 2 },
    line: 'The MOTH QUEEN descends with her first swarm.' },
  { n: 4, season: 'SUMMER', pattern: 'Harvest Loom', sprites: 14,
    mix: { wisp: 5, dart: 4, gnawer: 3, mothling: 2 },
    line: 'Harvest glare — gnawers chew twice as bold.' },
  { n: 5, season: 'AUTUMN', pattern: 'Ember Loom', sprites: 16,
    mix: { wisp: 6, dart: 4, gnawer: 3, mothling: 3 },
    line: 'Ember dusk — sprites crowd the warm thread.' },
  { n: 6, season: 'AUTUMN', pattern: 'Storm Loom', sprites: 18, boss: 'moth-queen-2',
    mix: { wisp: 6, dart: 5, gnawer: 4, mothling: 3 },
    line: 'The MOTH QUEEN returns, wings edged in storm.' },
  { n: 7, season: 'WINTER', pattern: 'Frost Loom', sprites: 20,
    mix: { wisp: 7, dart: 5, gnawer: 4, mothling: 4 },
    line: 'Frost on the shuttle — every bite cuts deeper.' },
  { n: 8, season: 'WINTER', pattern: 'Night Loom', sprites: 22, boss: 'moth-queen-3',
    mix: { wisp: 7, dart: 5, gnawer: 5, mothling: 5 },
    line: 'FINAL LOOM — the MOTH QUEEN in her full cocoon court.' },
];

export const SEASONS = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
