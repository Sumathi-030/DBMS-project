// Stand-in for the LLM. It turns a short description into pattern JSON using
// simple shape rules, so the whole flow can be demoed without a backend.
//
// Like a real LLM, it occasionally gets one stitch count wrong (about one
// description in three). That gives the "check stitch counts" screen something
// real to flag. Pass { slip: false } to switch that off.

const HOOK_BY_WEIGHT = {
  lace: '1.5 mm',
  fingering: '2.5 mm',
  sport: '3.0 mm',
  dk: '3.5 mm',
  worsted: '4.0 mm',
  bulky: '5.5 mm',
};

export const hookFor = (weight) => HOOK_BY_WEIGHT[String(weight || '').toLowerCase()] || '4.0 mm';

export function hashString(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

const KINDS = [
  { kind: 'flat', re: /\b(scarf|blanket|rectangle|dishcloth|washcloth|bookmark|runner|panel)\b/ },
  { kind: 'hat', re: /\b(hat|beanie|cap)\b/ },
  { kind: 'disc', re: /\b(coaster|doily|mat|rug|circle|disc|placemat)\b/ },
];

const group = (plain) => (plain === 1 ? 'sc' : `${plain} sc`);

// Rounds 1..k of a flat circle: 6, 12, 18 ... 6k stitches.
function circleRounds(k) {
  const rounds = [
    { instruction: '6 sc in magic ring', count: 6 },
    { instruction: 'inc in each st around', count: 12 },
  ];
  for (let r = 3; r <= k; r += 1) {
    rounds.push({ instruction: `(${group(r - 2)}, inc) x 6`, count: 6 * r });
  }
  return rounds;
}

const evenRounds = (n, count) =>
  Array.from({ length: n }, () => ({ instruction: 'sc in each st around', count }));

function buildRounds(kind, size, description) {
  if (kind === 'ball') {
    const k = { s: 4, m: 5, l: 7 }[size];
    const rounds = [...circleRounds(k), ...evenRounds(k, 6 * k)];
    for (let r = k; r >= 3; r -= 1) {
      rounds.push({ instruction: `(${group(r - 2)}, dec) x 6`, count: 6 * (r - 1) });
    }
    rounds.push({ instruction: 'dec in each st around', count: 6 });
    return rounds;
  }

  if (kind === 'hat') {
    const baby = /\b(baby|kid|child|toddler)\b/.test(description);
    const k = baby ? 9 : 12;
    return [...circleRounds(k), ...evenRounds(baby ? 10 : 14, 6 * k)];
  }

  if (kind === 'disc') {
    const k = { s: 4, m: 6, l: 8 }[size];
    return circleRounds(k);
  }

  // flat: rows of constant width
  const asked = description.match(/(\d+)\s*(?:st|sts|stitch|stitches)\b/);
  const width = asked ? Math.min(80, Math.max(6, Number(asked[1]))) : { s: 12, m: 20, l: 30 }[size];
  const rows = { s: 12, m: 30, l: 60 }[size];
  const out = [{ instruction: `ch ${width + 1}, sc in 2nd ch from hook and each ch across`, count: width }];
  for (let i = 1; i < rows; i += 1) {
    out.push({ instruction: 'ch 1, turn, sc in each st across', count: width });
  }
  return out;
}

const ABBREVIATIONS = {
  ch: 'chain',
  st: 'stitch',
  sc: 'single crochet',
  inc: 'increase: 2 sc in the same stitch',
  dec: 'decrease: sc2tog (single crochet 2 together)',
};

const NOTIONS = {
  ball: ['Polyester stuffing', 'Safety eyes (optional)', 'Yarn needle', 'Stitch marker'],
  hat: ['Yarn needle', 'Stitch marker'],
  disc: ['Yarn needle'],
  flat: ['Yarn needle'],
};

const NOTES = {
  ball: [
    'Work in a spiral without joining. Mark the first stitch of each round.',
    'Stuff firmly before the opening gets too small, then fasten off and close the hole.',
  ],
  hat: [
    'Work in a spiral without joining. Mark the first stitch of each round.',
    'Try the hat on after a few even rounds and add or remove rounds to adjust the depth.',
  ],
  disc: ['Join with a slip stitch to the first stitch of the last round, then fasten off and weave in the ends.'],
  flat: ['Fasten off after the last row and weave in the ends.'],
};

export function generatePattern(description, { yarnWeight, slip = true } = {}) {
  const d = String(description).toLowerCase();
  const size = /\b(mini|tiny|small|little|baby)\b/.test(d) ? 's' : /\b(large|big|giant|jumbo)\b/.test(d) ? 'l' : 'm';
  const match = KINDS.map((k) => ({ ...k, found: d.match(k.re) })).find((k) => k.found);
  const kind = match ? match.kind : 'ball';
  const noun = match ? match.found[1] : 'ball';

  const built = buildRounds(kind, size, d).map((r, i) => ({
    round_no: i + 1,
    instruction: r.instruction,
    stitch_count: r.count,
  }));

  // Occasionally slip one count, the way an LLM can.
  const hash = hashString(description);
  if (slip && hash % 3 === 0 && built.length > 3) {
    const target = 2 + (hash % (built.length - 3));
    built[target].stitch_count += 1;
  }

  const sizeWord = { s: 'Small', m: '', l: 'Large' }[size];
  const base = kind === 'ball' ? 'amigurumi ball' : noun;
  const title = sizeWord ? `${sizeWord} ${base}` : base.charAt(0).toUpperCase() + base.slice(1);

  const used = Object.keys(ABBREVIATIONS).filter((a) => built.some((r) => new RegExp(`\\b${a}\\b`).test(r.instruction)));

  return {
    title,
    summary: `Drafted from your description: “${description.trim()}”.`,
    difficulty: kind === 'flat' || kind === 'disc' ? 'Beginner' : 'Beginner to intermediate',
    materials: {
      hook: hookFor(yarnWeight),
      yarn_weight: yarnWeight || 'Worsted',
      notions: NOTIONS[kind],
    },
    abbreviations: Object.fromEntries(used.map((a) => [a, ABBREVIATIONS[a]])),
    notes: NOTES[kind],
    rounds: built,
  };
}
