import { useEffect, useMemo, useState } from 'react';
import { BarcodeMarkIcon, CheckIcon, EditIcon, PlusIcon, TrashIcon } from './components/Icons';
import {
  UNITS,
  computeAmounts,
  computeProductCostPerKg,
  formatFrNumber,
  formatPrice,
  formatQuantity,
  formatSecondaryUnit,
  isBalanced,
  parseLocaleNumber,
  sumPercent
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

  useEffect(() => {
    if (!saved) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, qty, unit }));
    } catch {
      // ignore quota errors
    }
  }, [saved, qty, unit]);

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

function Calculator({ formula, qty, setQty, unit, setUnit }) {
  const qtyNum = Math.max(0, parseLocaleNumber(qty));
  const hasQty = qtyNum > 0;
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
      </div>
    </main>
  );
}
