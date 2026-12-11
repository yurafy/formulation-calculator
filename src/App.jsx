import { useEffect, useMemo, useState } from 'react';
import { BarcodeMarkIcon, CheckIcon, EditIcon, PlusIcon, TrashIcon } from './components/Icons';
import {
  DEFAULT_VARIANTS,
  UNITS,
  computeAmounts,
  computeCustomCostsTotal,
  computeProductCostPerKg,
  computeVariantsBreakdown,
  formatFrNumber,
  formatPrice,
  formatQuantity,
  formatSecondaryUnit,
  isBalanced,
  parseLocaleNumber,
  sumPercent,
  toKgEquivalent
} from './lib/formulation';

const STORAGE_KEY = 'mixage_formule_v3';

function newRow() {
  return {
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    percent: '',
    pricePerKg: ''
  };
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.components) && parsed.components.length > 0) {
      return parsed;
    }
  } catch {
    // Storage unavailable or corrupted: start with setup
  }
  return null;
}

function toDraft(saved) {
  return {
    name: saved.name || '',
    components: saved.components.map((c) => ({
      id: c.id,
      name: c.name,
      percent: formatFrNumber(c.percent, 4),
      pricePerKg: Number(c.pricePerKg) > 0 ? formatFrNumber(c.pricePerKg, 4) : ''
    }))
  };
}

export default function App() {
  const [saved, setSaved] = useState(loadSaved);
  const [mode, setMode] = useState(() => (saved ? 'calc' : 'setup'));
  const [draft, setDraft] = useState(() =>
    saved ? toDraft(saved) : { name: '', components: [newRow(), newRow()] }
  );
  const [qty, setQty] = useState(() => saved?.qty ?? '');
  const [unit, setUnit] = useState(() => saved?.unit ?? 'kg');
  const [variants, setVariants] = useState(() =>
    Array.isArray(saved?.variants) && saved.variants.length > 0
      ? saved.variants
      : DEFAULT_VARIANTS
  );
  const [customCosts, setCustomCosts] = useState(() =>
    Array.isArray(saved?.customCosts) ? saved.customCosts : []
  );

  useEffect(() => {
    if (!saved) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...saved, qty, unit, variants, customCosts })
      );
    } catch {
      // ignore quota errors
    }
  }, [saved, qty, unit, variants, customCosts]);

  const handleSave = (cleaned) => {
    setSaved(cleaned);
    setMode('calc');
  };

  const handleEdit = () => {
    setDraft(toDraft(saved));
    setMode('setup');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <BarcodeMarkIcon size={18} />
          <span>MIXAGE %</span>
        </div>
        {mode === 'calc' && (
          <button type="button" className="topbar-btn" onClick={handleEdit}>
            <EditIcon size={15} />
            Modifier la formule
          </button>
        )}
        {mode === 'setup' && saved && (
          <button type="button" className="topbar-btn" onClick={() => setMode('calc')}>
            Annuler
          </button>
        )}
      </header>

      {mode === 'setup' ? (
        <Setup draft={draft} setDraft={setDraft} onSave={handleSave} />
      ) : (
        <Calculator
          formula={saved}
          qty={qty}
          setQty={setQty}
          unit={unit}
          setUnit={setUnit}
          variants={variants}
          setVariants={setVariants}
          customCosts={customCosts}
          setCustomCosts={setCustomCosts}
        />
      )}
    </div>
  );
}

function Setup({ draft, setDraft, onSave }) {
  const [focusId, setFocusId] = useState(null);

  const total = sumPercent(draft.components);
  const remaining = Math.round((100 - total) * 100) / 100;
  const balanced = isBalanced(total);
  const unitCostPerKg = computeProductCostPerKg(draft.components);
  const hasAnyPrice = draft.components.some(
    (c) => parseLocaleNumber(c.pricePerKg) > 0
  );

  const updateRow = (id, patch) => {
    setDraft((d) => ({
      ...d,
      components: d.components.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }));
  };

  const addRow = () => {
    const row = newRow();
    setFocusId(row.id);
    setDraft((d) => ({ ...d, components: [...d.components, row] }));
  };

  const removeRow = (id) => {
    setDraft((d) => ({ ...d, components: d.components.filter((c) => c.id !== id) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!balanced) return;
    const components = draft.components
      .map((c, i) => ({
        id: c.id,
        name: c.name.trim() || `Composant ${i + 1}`,
        percent: Math.max(0, parseLocaleNumber(c.percent)),
        pricePerKg: Math.max(0, parseLocaleNumber(c.pricePerKg))
      }))
      .filter((c) => c.percent > 0);
    onSave({ name: draft.name.trim(), components });
  };

  let statusClass = 'warn';
  let statusText = `Total ${formatFrNumber(total, 2)} % · il manque ${formatFrNumber(remaining, 2)} %`;
  if (balanced) {
    statusClass = 'ok';
    statusText = 'Total 100 % · formule prête';
  } else if (remaining < 0) {
    statusClass = 'err';
    statusText = `Total ${formatFrNumber(total, 2)} % · ${formatFrNumber(-remaining, 2)} % en trop`;
  }

  return (
    <form className="screen" onSubmit={handleSubmit}>
      <div className="screen-body">
        <h1 className="screen-title">Configurer la formule</h1>
        <p className="screen-lead">
          Ajoutez chaque composant, son pourcentage et son prix pour 1 kg. Le total doit faire 100 %.
        </p>

        <label className="field-label" htmlFor="product-name">
          Nom du produit <span className="optional">(facultatif)</span>
        </label>
        <input
          id="product-name"
          type="text"
          className="text-input"
          placeholder="Ex. Shampooing carrosserie"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />

        <div className="comp-section-head">Composants</div>
        <ul className="comp-list">
          {draft.components.map((c, i) => {
            const pct = Math.max(0, parseLocaleNumber(c.percent));
            const price = Math.max(0, parseLocaleNumber(c.pricePerKg));
            const contrib = (pct / 100) * price;

            return (
              <li key={c.id} className="comp-card">
                <div className="comp-top">
                  <input
                    type="text"
                    className="text-input comp-name"
                    placeholder={`Composant ${i + 1}`}
                    aria-label={`Nom du composant ${i + 1}`}
                    value={c.name}
                    autoFocus={c.id === focusId}
                    onChange={(e) => updateRow(c.id, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Supprimer le composant ${i + 1}`}
                    disabled={draft.components.length <= 1}
                    onClick={() => removeRow(c.id)}
                  >
                    <TrashIcon />
                  </button>
                </div>

                <div className="comp-metrics">
                  <div className="metric-col">
                    <span className="mini-label">Part (%)</span>
                    <div className="pct-field">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="pct-input"
                        placeholder="0"
                        aria-label={`Pourcentage du composant ${i + 1}`}
                        value={c.percent}
                        onChange={(e) =>
                          updateRow(c.id, { percent: e.target.value.replace(/[^0-9.,]/g, '') })
                        }
                      />
                      <span className="pct-suffix">%</span>
                    </div>
                  </div>

                  <div className="metric-col">
                    <span className="mini-label">Prix / 1 kg</span>
                    <div className="pct-field">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="pct-input"
                        placeholder="0,00"
                        aria-label={`Prix pour 1 kg du composant ${i + 1}`}
                        value={c.pricePerKg}
                        onChange={(e) =>
                          updateRow(c.id, { pricePerKg: e.target.value.replace(/[^0-9.,]/g, '') })
                        }
                      />
                      <span className="pct-suffix">/ kg</span>
                    </div>
                  </div>
                </div>

                {price > 0 && (
                  <p className="comp-cost-line">
                    Coût dans 1 kg de produit ({formatFrNumber(pct, 2)} %) :{' '}
                    <strong>{formatPrice(contrib)}</strong>
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        <button type="button" className="add-btn" onClick={addRow}>
          <PlusIcon />
          Ajouter un composant
        </button>
      </div>

      <div className="action-bar">
        {hasAnyPrice && (
          <div className="cost-summary-line">
            <span>Coût du produit (pour 1 kg) :</span>
            <strong>{formatPrice(unitCostPerKg)} / kg</strong>
          </div>
        )}
        <p className={`status ${statusClass}`} role="status">
          {balanced && <CheckIcon size={15} />}
          {statusText}
        </p>
        <button type="submit" className="primary-btn" disabled={!balanced}>
          Valider la formule
        </button>
      </div>
    </form>
  );
}

function Calculator({
  formula,
  qty,
  setQty,
  unit,
  setUnit,
  variants,
  setVariants,
  customCosts,
  setCustomCosts
}) {
  const [customSize, setCustomSize] = useState('');
  const [costName, setCostName] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const qtyNum = Math.max(0, parseLocaleNumber(qty));
  const hasQty = qtyNum > 0;
  const targetKg = toKgEquivalent(qtyNum, unit);
  const rows = useMemo(() => computeAmounts(formula.components, qty, unit), [formula, qty, unit]);
  const hasPrices = formula.components.some((c) => Number(c.pricePerKg) > 0);
  const unitCostPerKg = useMemo(
    () => computeProductCostPerKg(formula.components),
    [formula.components]
  );
  const totalBatchPrice = useMemo(
    () => rows.reduce((sum, r) => sum + r.totalPrice, 0),
    [rows]
  );
  const varBreakdown = useMemo(
    () => computeVariantsBreakdown(variants, targetKg, unitCostPerKg),
    [variants, targetKg, unitCostPerKg]
  );
  const customCostsTotal = useMemo(
    () => computeCustomCostsTotal(customCosts),
    [customCosts]
  );
  const hasAnyPackaging = varBreakdown.rows.some((v) => v.packagingCost > 0);
  const showCosts = hasPrices || hasAnyPackaging || customCostsTotal > 0;
  const baseProductCost =
    varBreakdown.totalAllocatedKg > 0 ? varBreakdown.totalVariantsProductCost : totalBatchPrice;
  const fullTotalCost =
    baseProductCost + varBreakdown.totalVariantsPackagingCost + customCostsTotal;
  const fullCostDenominatorKg =
    varBreakdown.totalAllocatedKg > 0 ? varBreakdown.totalAllocatedKg : targetKg;

  const setVariantQty = (id, nextVal) => {
    const cleaned = String(nextVal).replace(/[^0-9]/g, '');
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, qty: cleaned } : v)));
  };

  const setVariantPackagingCost = (id, nextVal) => {
    const cleaned = String(nextVal).replace(/[^0-9.,]/g, '');
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, packagingCost: cleaned } : v))
    );
  };

  const stepVariantQty = (id, delta) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const current = Math.max(0, Math.floor(parseLocaleNumber(v.qty)));
        const next = Math.max(0, current + delta);
        return { ...v, qty: next === 0 ? '' : String(next) };
      })
    );
  };

  const fillRemainingWithVariant = (id, sizeKg) => {
    if (sizeKg <= 0 || varBreakdown.remainingKg < sizeKg) return;
    const addCount = Math.floor(varBreakdown.remainingKg / sizeKg);
    if (addCount <= 0) return;
    stepVariantQty(id, addCount);
  };

  const handleAddVariant = (e) => {
    e.preventDefault();
    const size = parseLocaleNumber(customSize);
    if (size <= 0) return;
    setVariants((prev) => [
      ...prev,
      { id: `v-${Date.now()}`, sizeKg: size, qty: '', packagingCost: '', isDefault: false }
    ]);
    setCustomSize('');
  };

  const removeVariant = (id) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddCustomCost = (e) => {
    e.preventDefault();
    const amt = parseLocaleNumber(costAmount);
    if (amt <= 0) return;
    setCustomCosts((prev) => [
      ...prev,
      {
        id: `cost-${Date.now()}`,
        name: costName.trim() || `Coût ${prev.length + 1}`,
        amount: costAmount
      }
    ]);
    setCostName('');
    setCostAmount('');
  };

  const updateCustomCost = (id, patch) => {
    setCustomCosts((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeCustomCost = (id) => {
    setCustomCosts((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <main className="screen">
      <div className="screen-body">
        {formula.name && <p className="product-name">{formula.name}</p>}

        <label className="field-label" htmlFor="qty">
          Quantité à produire
        </label>
        <div className="qty-row">
          <input
            id="qty"
            type="text"
            inputMode="decimal"
            className="qty-input"
            placeholder="0"
            autoComplete="off"
            autoFocus
            value={qty}
            onChange={(e) => setQty(e.target.value.replace(/[^0-9.,]/g, ''))}
          />
          <span className="qty-unit">{unit}</span>
        </div>

        <div className="unit-chips" role="radiogroup" aria-label="Unité">
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              className={`chip ${unit === u ? 'active' : ''}`}
              onClick={() => setUnit(u)}
            >
              {u}
            </button>
          ))}
        </div>

        <section className="results" aria-live="polite" aria-label="Quantité et prix de chaque composant">
          <div className="results-head">
            <h2 className="results-title">À mélanger</h2>
            {hasPrices && (
              <span className="unit-cost-tag">
                Réf. : {formatPrice(unitCostPerKg)} / kg
              </span>
            )}
          </div>
          <ul className="result-list">
            {rows.map((r) => {
              const secondary = hasQty ? formatSecondaryUnit(r.amount, unit) : null;
              return (
                <li key={r.id} className="result-row">
                  <div className="result-name">
                    <span className="result-label">{r.name}</span>
                    <span className="result-pct">
                      {formatFrNumber(r.percent, 2)} %
                      {r.pricePerKg > 0 ? ` · ${formatPrice(r.pricePerKg)} / kg` : ''}
                    </span>
                  </div>
                  <div className="result-amount">
                    <span className={`result-main ${hasQty ? '' : 'empty'}`}>
                      {hasQty ? `${formatQuantity(r.amount)} ${unit}` : `— ${unit}`}
                    </span>
                    {hasQty && r.pricePerKg > 0 && (
                      <span className="result-price">Prix : {formatPrice(r.totalPrice)}</span>
                    )}
                    {secondary && <span className="result-sub">soit {secondary}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="result-total">
            <span>Total</span>
            <div className="result-total-right">
              <span>{hasQty ? `${formatQuantity(qtyNum)} ${unit}` : `— ${unit}`}</span>
              {hasQty && hasPrices && (
                <span className="result-total-price">Prix total : {formatPrice(totalBatchPrice)}</span>
              )}
            </div>
          </div>
          {!hasQty && (
            <p className="hint">Saisissez une quantité pour voir le détail et le prix de chaque composant.</p>
          )}
          {hasQty && hasPrices && (unit === 'L' || unit === 'kL') && (
            <p className="hint">Prix calculé sur la base 1 L ≈ 1 kg (1 kL ≈ 1 000 kg).</p>
          )}
        </section>

        {hasQty && (
          <section className="variants" aria-label="Répartition en variantes">
            <div className="results-head">
              <h2 className="results-title">Variantes (conditionnement)</h2>
              <span className="unit-cost-tag">
                Cible : {formatQuantity(targetKg)} kg
              </span>
            </div>

            <ul className="variant-list">
              {varBreakdown.rows.map((v) => {
                const canFill = !varBreakdown.isOver && v.sizeKg > 0 && varBreakdown.remainingKg >= v.sizeKg;
                const fillCount = canFill ? Math.floor(varBreakdown.remainingKg / v.sizeKg) : 0;

                return (
                  <li key={v.id} className="variant-card">
                    <div className="variant-top">
                      <div className="variant-info">
                        <div className="variant-title-row">
                          <span className="variant-size">{formatQuantity(v.sizeKg)} kg</span>
                          {!v.isDefault && (
                            <button
                              type="button"
                              className="variant-del-btn"
                              aria-label={`Supprimer la variante ${formatQuantity(v.sizeKg)} kg`}
                              onClick={() => removeVariant(v.id)}
                            >
                              <TrashIcon size={15} />
                            </button>
                          )}
                        </div>
                        {(hasPrices || v.packagingCost > 0) && (
                          <span className="variant-unit-price">
                            {v.packagingCost > 0
                              ? `Prod. ${formatPrice(v.unitProductCost)} + Emb. ${formatPrice(
                                  v.packagingCost
                                )} = ${formatPrice(v.unitCost)} / u`
                              : `${formatPrice(v.unitCost)} / unité`}
                          </span>
                        )}
                      </div>

                      <div className="stepper">
                        <button
                          type="button"
                          className="step-btn"
                          aria-label={`Retirer 1 variante de ${formatQuantity(v.sizeKg)} kg`}
                          disabled={v.count <= 0}
                          onClick={() => stepVariantQty(v.id, -1)}
                        >
                          −
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="step-input"
                          placeholder="0"
                          aria-label={`Quantité de variantes ${formatQuantity(v.sizeKg)} kg`}
                          value={v.qty}
                          onChange={(e) => setVariantQty(v.id, e.target.value)}
                        />
                        <button
                          type="button"
                          className="step-btn"
                          aria-label={`Ajouter 1 variante de ${formatQuantity(v.sizeKg)} kg`}
                          onClick={() => stepVariantQty(v.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="variant-pkg-row">
                      <label className="mini-label" htmlFor={`pkg-${v.id}`}>
                        Emballage / unité
                      </label>
                      <div className="pct-field pkg-field">
                        <input
                          id={`pkg-${v.id}`}
                          type="text"
                          inputMode="decimal"
                          className="pct-input"
                          placeholder="0,00"
                          aria-label={`Coût emballage pour 1 variante de ${formatQuantity(v.sizeKg)} kg`}
                          value={v.packagingCost ?? ''}
                          onChange={(e) => setVariantPackagingCost(v.id, e.target.value)}
                        />
                        <span className="pct-suffix">/ u</span>
                      </div>
                    </div>

                    {(v.count > 0 || canFill) && (
                      <div className="variant-bottom">
                        <div className="variant-alloc">
                          {v.count > 0 ? (
                            <span>
                              {v.count} × {formatQuantity(v.sizeKg)} kg ={' '}
                              <strong>{formatQuantity(v.totalKg)} kg</strong>
                            </span>
                          ) : (
                            <span className="variant-muted">0 kg répartis</span>
                          )}
                          {canFill && (
                            <button
                              type="button"
                              className="fill-btn"
                              onClick={() => fillRemainingWithVariant(v.id, v.sizeKg)}
                            >
                              +{fillCount} (reste)
                            </button>
                          )}
                        </div>
                        {(hasPrices || v.packagingCost > 0) && v.count > 0 && (
                          <span className="variant-cost">
                            Coût : <strong>{formatPrice(v.totalCost)}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            <form className="custom-variant-form" onSubmit={handleAddVariant}>
              <div className="pct-field custom-variant-input">
                <input
                  type="text"
                  inputMode="decimal"
                  className="pct-input"
                  placeholder="Taille personnalisée (ex. 20)"
                  aria-label="Taille de variante personnalisée en kg"
                  value={customSize}
                  onChange={(e) => setCustomSize(e.target.value.replace(/[^0-9.,]/g, ''))}
                />
                <span className="pct-suffix">kg</span>
              </div>
              <button
                type="submit"
                className="custom-variant-btn"
                disabled={parseLocaleNumber(customSize) <= 0}
              >
                <PlusIcon size={15} />
                Ajouter
              </button>
            </form>

            <div className="custom-costs-block">
              <div className="results-head" style={{ marginTop: 28 }}>
                <h3 className="results-title">Coûts supplémentaires</h3>
                {customCostsTotal > 0 && (
                  <span className="unit-cost-tag">+{formatPrice(customCostsTotal)}</span>
                )}
              </div>

              {customCosts.length > 0 && (
                <ul className="custom-cost-list">
                  {customCosts.map((c) => (
                    <li key={c.id} className="custom-cost-row">
                      <input
                        type="text"
                        className="text-input"
                        aria-label="Libellé du coût supplémentaire"
                        value={c.name}
                        onChange={(e) => updateCustomCost(c.id, { name: e.target.value })}
                      />
                      <div className="pct-field">
                        <input
                          type="text"
                          inputMode="decimal"
                          className="pct-input"
                          aria-label={`Montant pour ${c.name}`}
                          value={c.amount}
                          onChange={(e) =>
                            updateCustomCost(c.id, {
                              amount: e.target.value.replace(/[^0-9.,]/g, '')
                            })
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Supprimer ${c.name}`}
                        onClick={() => removeCustomCost(c.id)}
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form className="custom-cost-form" onSubmit={handleAddCustomCost}>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Coût perso (ex. Transport, MO)"
                  aria-label="Nom du coût personnalisé"
                  value={costName}
                  onChange={(e) => setCostName(e.target.value)}
                />
                <div className="pct-field">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="pct-input"
                    placeholder="0,00"
                    aria-label="Montant du coût personnalisé"
                    value={costAmount}
                    onChange={(e) => setCostAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                  />
                </div>
                <button
                  type="submit"
                  className="custom-variant-btn"
                  disabled={parseLocaleNumber(costAmount) <= 0}
                >
                  <PlusIcon size={15} />
                  Ajouter
                </button>
              </form>
            </div>

            <div className="variant-summary">
              <p
                className={`status ${
                  varBreakdown.isExact ? 'ok' : varBreakdown.isOver ? 'err' : 'warn'
                }`}
              >
                {varBreakdown.isExact && <CheckIcon size={15} />}
                {varBreakdown.isExact
                  ? `${formatQuantity(varBreakdown.totalAllocatedKg)} kg répartis · complet`
                  : varBreakdown.isOver
                    ? `Dépassement de ${formatQuantity(Math.abs(varBreakdown.remainingKg))} kg`
                    : `Reste à répartir : ${formatQuantity(varBreakdown.remainingKg)} kg`}
              </p>

              {showCosts && (
                <div className="cost-breakdown-lines">
                  <div className="cost-line">
                    <span>
                      Produit (formule
                      {varBreakdown.totalAllocatedKg > 0
                        ? ` · ${formatQuantity(varBreakdown.totalAllocatedKg)} kg`
                        : ''}
                      )
                    </span>
                    <span>{formatPrice(baseProductCost)}</span>
                  </div>
                  {varBreakdown.totalVariantsPackagingCost > 0 && (
                    <div className="cost-line">
                      <span>Emballage des variantes</span>
                      <span>{formatPrice(varBreakdown.totalVariantsPackagingCost)}</span>
                    </div>
                  )}
                  {customCostsTotal > 0 && (
                    <div className="cost-line">
                      <span>Coûts supplémentaires</span>
                      <span>{formatPrice(customCostsTotal)}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="result-total">
                <span>Total complet</span>
                <div className="result-total-right">
                  <span>
                    {formatQuantity(varBreakdown.totalAllocatedKg)} kg
                  </span>
                  {showCosts && (
                    <>
                      <span className="result-total-price">
                        Coût complet : {formatPrice(fullTotalCost)}
                      </span>
                      {fullCostDenominatorKg > 0 && (
                        <span className="result-sub">
                          soit {formatPrice(fullTotalCost / fullCostDenominatorKg)} / kg
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
