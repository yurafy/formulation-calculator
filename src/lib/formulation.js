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
 * Format a monetary price value cleanly in French locale (2 decimals).
 */
export function formatPrice(value) {
  if (!Number.isFinite(value)) return '0,00';
  return formatFrNumber(value, 2, 2);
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

/**
 * Convert an amount in the selected unit to kg-equivalents for 1 kg reference pricing.
 * (kL -> ×1000, L -> ×1, kg -> ×1, g -> /1000)
 */
export function toKgEquivalent(amount, unit) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (unit === 'kL') return amount * 1000;
  if (unit === 'g') return amount / 1000;
  return amount;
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
 * Cost contribution of each component per 1 kg of finished product: (percent / 100) * pricePerKg.
 */
export function computeProductCostPerKg(components) {
  return components.reduce((sum, c) => {
    const pct = Math.max(0, parseLocaleNumber(c.percent));
    const price = Math.max(0, parseLocaleNumber(c.pricePerKg));
    return sum + (pct / 100) * price;
  }, 0);
}

/**
 * Amount and price of each component for a target quantity and unit.
 */
export function computeAmounts(components, targetQty, unit = 'kg') {
  const qty = Math.max(0, parseLocaleNumber(targetQty));
  return components.map((c) => {
    const percent = Math.max(0, parseLocaleNumber(c.percent));
    const pricePerKg = Math.max(0, parseLocaleNumber(c.pricePerKg));
    const amount = (qty * percent) / 100;
    const amountKg = toKgEquivalent(amount, unit);
    const costPerKgProduct = (percent / 100) * pricePerKg;
    const totalPrice = amountKg * pricePerKg;
    return {
      ...c,
      percent,
      pricePerKg,
      costPerKgProduct,
      amount,
      totalPrice
    };
  });
}

export const DEFAULT_VARIANTS = [
  { id: 'v-5', sizeKg: 5, qty: '', packagingCost: '', isDefault: true },
  { id: 'v-10', sizeKg: 10, qty: '', packagingCost: '', isDefault: true },
  { id: 'v-25', sizeKg: 25, qty: '', packagingCost: '', isDefault: true }
];

/**
 * Divide a target batch (in kg-equivalents) across packaging variants and compute product + packaging costs.
 */
export function computeVariantsBreakdown(variants, targetKg, unitCostPerKg) {
  const safeTarget = Math.max(0, Number(targetKg) || 0);
  const safeUnitCost = Math.max(0, Number(unitCostPerKg) || 0);

  const rows = variants.map((v) => {
    const sizeKg = Math.max(0, parseLocaleNumber(v.sizeKg));
    const count = Math.max(0, Math.floor(parseLocaleNumber(v.qty)));
    const packagingCost = Math.max(0, parseLocaleNumber(v.packagingCost));
    const totalKg = sizeKg * count;
    const unitProductCost = sizeKg * safeUnitCost;
    const unitCost = unitProductCost + packagingCost;
    const totalProductCost = totalKg * safeUnitCost;
    const totalPackagingCost = count * packagingCost;
    const totalCost = totalProductCost + totalPackagingCost;
    return {
      ...v,
      sizeKg,
      count,
      packagingCost,
      totalKg,
      unitProductCost,
      unitCost,
      totalProductCost,
      totalPackagingCost,
      totalCost
    };
  });

  const totalAllocatedKg = Math.round(rows.reduce((s, r) => s + r.totalKg, 0) * 10000) / 10000;
  const remainingKg = Math.round((safeTarget - totalAllocatedKg) * 10000) / 10000;
  const isExact = safeTarget > 0 && Math.abs(remainingKg) < 0.005;
  const isOver = remainingKg < -0.005;
  const totalVariantsProductCost = rows.reduce((s, r) => s + r.totalProductCost, 0);
  const totalVariantsPackagingCost = rows.reduce((s, r) => s + r.totalPackagingCost, 0);
  const totalVariantsCost = totalVariantsProductCost + totalVariantsPackagingCost;

  return {
    rows,
    totalAllocatedKg,
    remainingKg,
    isExact,
    isOver,
    totalVariantsProductCost,
    totalVariantsPackagingCost,
    totalVariantsCost
  };
}

export function computeCustomCostsTotal(customCosts) {
  if (!Array.isArray(customCosts)) return 0;
  return customCosts.reduce(
    (sum, item) => sum + Math.max(0, parseLocaleNumber(item.amount)),
    0
  );
}
