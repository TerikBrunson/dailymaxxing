// Each figure is drawn on a 32x32 grid: [head x, head y] plus stroke path.
export const GROUPS = [
  ['Lower body', [
    ['squat', 'Squats', 13, 6, 'M13 10l-3 8 9 1-3 8h4M13 12l9 1'],
    ['lunge', 'Lunges', 15, 5, 'M15 9v9l7 2v7h3M15 18l-5 6-6 3M15 11l5 5'],
    ['bridge', 'Glute bridges', 6, 20, 'M9 21l9-7 6 1v9h3M10 22l7 2M3 28h26'],
    ['deadlift', 'Deadlifts', 21, 6, 'M19 9l-9 5 4 6-3 8M18 10l2 12M14 24h12M14 21v6M26 21v6'],
    ['stairs', 'Stairs', 14, 4, 'M4 28h6v-5h6v-5h6v-5h6M14 8l-1 7 5-1v4M13 15l-2 4 1 4M14 10l5 2'],
  ]],
  ['Upper body', [
    ['pushup', 'Push-ups', 26, 6, 'M23 9L5 25M21 11v14M3 28h26'],
    ['bench', 'Bench press', 6, 15, 'M9 17h11l4 3v7M12 17V8M5 8h14M5 5v6M19 5v6M6 21h14M10 21v6M17 21v6'],
    ['press', 'Shoulder press', 16, 11, 'M16 15v7l-4 6M16 22l4 6M16 16l-6-3V5M16 16l6-3V5M5 5h22M5 2v6M27 2v6'],
    ['row', 'Rows', 24, 7, 'M21 10l-10 4 3 6-3 8M20 11v10M15 21h10M15 18v6M25 18v6'],
    ['curl', 'Bicep curls', 13, 5, 'M13 9v9l-3 10M13 18l3 10M13 11v6l8-3M21 9v10M19 9h4M19 19h4'],
    ['pullup', 'Pull-ups', 16, 9, 'M4 4h24M16 13v8l-3 7M16 21l3 7M16 14l-7-3V4M16 14l7-3V4'],
  ]],
  ['Core', [
    ['plank', 'Plank', 27, 16, 'M23 18L5 22M21 18v5h6M3 27h26'],
    ['situp', 'Sit-ups', 11, 8, 'M12 12l5 11 6-8 4 9M13 14l7 1M5 27h22'],
    ['legraise', 'Leg raises', 5, 21, 'M9 22h9l4-15M10 22l5 3M3 28h26'],
    ['pilates', 'Pilates', 8, 7, 'M10 11l5 12 12-13M11 13l10 1M6 27h20'],
  ]],
  ['Cardio', [
    ['walk', 'Walking', 16, 5, 'M16 9l-1 9 4 4 1 6M15 18l-2 5-4 5M16 11l5 5M16 11l-5 5'],
    ['run', 'Running', 20, 5, 'M18 9l-4 8 6 3-2 7M14 17l-3 5H4M18 10l5 4 4-2M18 10l-7 1-3 4'],
    ['cycle', 'Cycling', 19, 5, 'M17 9l-5 4 5 4-1 6M17 9l5 5h4M3 23a5 5 0 1010 0 5 5 0 10-10 0M19 23a5 5 0 1010 0 5 5 0 10-10 0'],
    ['swim', 'Swimming', 24, 12, 'M20 16l-8-7-6 4M20 16L8 19M3 25q3-3 6.5 0t6.5 0 6.5 0 6.5 0'],
    ['rope', 'Jump rope', 16, 9, 'M16 13v7l-3 5M16 20l3 5M16 14l-6 4M16 14l6 4M10 18C0-3 32-3 22 18M11 29h10'],
    ['jacks', 'Jumping jacks', 16, 6, 'M16 10v8L9 28M16 18l7 10M16 12L8 5M16 12l8-7'],
    ['dance', 'Dancing', 17, 5, 'M17 9l-2 9 6 4-3 6M15 18l-6 4-1 6M17 11l7-6M17 11l-8 1-3-5'],
  ]],
  ['Mobility', [
    ['yoga', 'Yoga', 16, 6, 'M16 10v10M16 12l-7 5-3 4M16 12l7 5 3 4M16 20L6 25h16M16 20l10 5H10'],
    ['stretch', 'Stretching', 12, 7, 'M14 10q4 4 3 10l-4 8M17 20l4 8M15 11L11 2 5 3M15 12l6 5-3 4'],
  ]],
];
const STAR = '<path d="M16 4l4 8 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z"/>';
const all = new Map(GROUPS.flatMap(([, list]) => list.map(e => [e[0], e])));
export const nameOf = (id, custom) => all.get(id)?.[1] ?? custom.find(c => c.id === id)?.name ?? 'Removed exercise';
export const icon = id => {
  const e = all.get(id);
  return `<svg class="fig" viewBox="0 0 32 32" aria-hidden="true">${e ? `<circle cx="${e[2]}" cy="${e[3]}" r="2.6"/><path d="${e[4]}"/>` : STAR}</svg>`;
};
