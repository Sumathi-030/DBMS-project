// Quick-start descriptions shown as chips next to the pattern description box.
export const PATTERN_EXAMPLES = [
  { label: 'Round coaster', text: 'A round coaster' },
  { label: 'Small ball', text: 'A small amigurumi ball' },
  { label: 'Toddler beanie', text: 'A beanie for a toddler' },
  { label: 'Scarf', text: 'A scarf, 20 stitches wide' },
];

// A project title taken from the description, for when the title box is left empty.
export function titleFromDescription(description) {
  const t = String(description).trim().replace(/[.!?\s]+$/, '');
  const short = t.length > 60 ? `${t.slice(0, 57).trimEnd()}…` : t;
  return short.charAt(0).toUpperCase() + short.slice(1);
}
