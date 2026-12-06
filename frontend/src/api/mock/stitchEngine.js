// A tiny crochet-instruction interpreter. It exists only for the demo backend
// (VITE_USE_MOCK=true) so "validate" does real arithmetic. The real FastAPI
// validator replaces this.
//
// Instruction forms it understands (case-insensitive):
//   "6 sc in magic ring"                                  makes 6
//   "inc in each st around"   /  "sc in each st across"   doubles / keeps the previous count
//   "dec in each st around"                               halves the previous count
//   "(2 sc, inc) x 6"                                     repeated group
//   "sc, inc, sc"                                         plain sequence
//   "ch 21, sc in 2nd ch from hook and each ch across"    makes 20
//   "ch 1, turn, sc in each st across"                    turning-chain prefix is ignored

// [stitches used from the row below, stitches made]
const PER = { sc: [1, 1], hdc: [1, 1], dc: [1, 1], inc: [1, 2], dec: [2, 1] };

const clean = (s) => String(s).toLowerCase().replace(/[×*]/g, 'x').replace(/\s+/g, ' ').trim();

function sumTokens(text) {
  let consumed = 0;
  let produced = 0;
  for (const part of text.split(',')) {
    const m = part.trim().match(/^(?:(\d+)\s*)?(sc|hdc|dc|inc|dec)$/);
    if (!m) return null;
    const n = m[1] ? Number(m[1]) : 1;
    consumed += n * PER[m[2]][0];
    produced += n * PER[m[2]][1];
  }
  return { consumed, produced };
}

export function evaluate(instruction, previous) {
  let s = clean(instruction);
  let m;

  if ((m = s.match(/^(\d+) sc in (?:a )?magic ring$/))) {
    return { consumed: 0, produced: Number(m[1]) };
  }
  if ((m = s.match(/^ch (\d+), sc in 2nd ch from hook and each ch across$/))) {
    return { consumed: 0, produced: Number(m[1]) - 1 };
  }

  s = s.replace(/^ch 1, turn, /, '');

  if ((m = s.match(/^(sc|hdc|dc|inc|dec) in each st (?:around|across)$/))) {
    const [used, made] = PER[m[1]];
    if (previous % used !== 0) {
      return { error: `can't work "${m[1]}" evenly into ${previous} stitches.` };
    }
    return { consumed: previous, produced: (previous / used) * made };
  }

  if ((m = s.match(/^\((.+)\) ?x ?(\d+)$/))) {
    const group = sumTokens(m[1]);
    if (!group) return { error: "the instruction can't be read." };
    const reps = Number(m[2]);
    return { consumed: group.consumed * reps, produced: group.produced * reps };
  }

  const sequence = sumTokens(s);
  if (sequence) return sequence;
  return { error: "the instruction can't be read." };
}

export function validateRounds(rounds) {
  let previous = 0;
  let total = 0;
  const results = [];

  rounds.forEach((r, index) => {
    const no = r.round_no;
    const stated = r.stitch_count;
    const ev = evaluate(r.instruction, previous);

    if (ev.error) {
      results.push({ round_no: no, stated, computed: null, ok: false, message: `Round ${no}: ${ev.error}` });
      previous = stated ?? previous;
      return;
    }

    const countOk = stated === ev.produced;
    const intoOk = index === 0 || ev.consumed === previous;
    let message = '';
    if (!countOk) {
      message = `Round ${no} says ${stated} stitches, but its instruction makes ${ev.produced}.`;
    } else if (!intoOk) {
      message = `Round ${no} works into ${ev.consumed} stitches, but round ${no - 1} has ${previous}.`;
    }

    results.push({ round_no: no, stated, computed: ev.produced, ok: countOk && intoOk, message });
    previous = ev.produced;
    total += ev.produced;
  });

  return { isValid: results.every((r) => r.ok), totalStitches: total, results };
}
