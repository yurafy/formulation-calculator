export const UNITS = ['L', 'kL', 'kg', 'g'];

/**
 * Parse a user-entered decimal string accepting both French comma and dot.
 */
export function parseLocaleNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') return 0;
  const cleaned = value.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatFrNumber(value, maxDecimals = 2, minDecimals = 0) {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals
  }).format(value);
}

/**
 * Format a quantity with precision adapted to its magnitude.
 */
export function formatQuantity(value) {
  if (!Number.isFinite(value) || value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 100) return formatFrNumber(value, 2, 0);
  if (abs >= 1) return formatFrNumber(value, 3, 0);
  return formatFrNumber(value, 4, 0);
}

/**
 * Helpful conversion shown under a result (10 kL -> 10 000 L, 0,5 kg -> 500 g).
 */
export function formatSecondaryUnit(value, unit) {
  if (!Number.isFinite(value) || value === 0) return null;
  const abs = Math.abs(value);
  if (unit === 'kL') return `${formatFrNumber(value * 1000, 2, 0)} L`;
  if (unit === 'L' && abs < 1) return `${formatFrNumber(value * 1000, 1, 0)} mL`;
  if (unit === 'kg' && abs < 1) return `${formatFrNumber(value * 1000, 1, 0)} g`;
  if (unit === 'g' && abs >= 1000) return `${formatFrNumber(value / 1000, 3, 0)} kg`;
  return null;
}

export function sumPercent(components) {
  const total = components.reduce(
    (sum, c) => sum + Math.max(0, parseLocaleNumber(c.percent)),
    0
  );
  return Math.round(total * 10000) / 10000;
}

export function isBalanced(total) {
  return Math.abs(total - 100) < 0.005;
}

/**
 * Amount of each component for a target quantity: qty × percent / 100.
 */
export function computeAmounts(components, targetQty) {
  const qty = Math.max(0, parseLocaleNumber(targetQty));
  return components.map((c) => {
    const percent = Math.max(0, parseLocaleNumber(c.percent));
    return { ...c, percent, amount: (qty * percent) / 100 };
  });
}
