import { CURRENCY } from './config';

export function formatMoney(value) {
  if (value == null || Number.isNaN(Number(value))) return '–';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: CURRENCY,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(Number(value));
  } catch {
    return `${CURRENCY} ${value}`;
  }
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatNumber(n) {
  if (n == null || Number.isNaN(Number(n))) return '–';
  return new Intl.NumberFormat().format(Number(n));
}

export function plural(n, one, many = `${one}s`) {
  return `${formatNumber(n)} ${Number(n) === 1 ? one : many}`;
}

export function capitalize(s = '') {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// 'dk' -> 'DK', 'super_bulky' -> 'Super bulky', 'Worsted' -> 'Worsted'
export function formatWeight(weight) {
  const w = String(weight ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  return w === 'dk' ? 'DK' : capitalize(w);
}
