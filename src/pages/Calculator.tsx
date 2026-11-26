import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Info, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  BROILER_DEFAULTS,
  FEED_DEFAULTS,
  GROW_OUT_DEFAULTS,
  LAYER_DEFAULTS,
  calcBroilers,
  calcFeedCost,
  calcGrowOut,
  calcLayers,
  type BroilerInputs,
  type FeedIngredient,
  type GrowOutInputs,
  type LayerInputs,
} from '../lib/profit';
import { CURRENCIES, money, num, pct, type CurrencyCode } from '../lib/format';
import { usePersistentState } from '../lib/storage';
import { useI18n, usePageTitle } from '../i18n';
import PageHero from '../components/PageHero';

type GrowOut = 'pigs' | 'fish' | 'goats';
type Model = 'broilers' | 'layers' | GrowOut | 'feed';
const MODELS: Model[] = ['broilers', 'layers', 'pigs', 'fish', 'goats', 'feed'];
const isGrowOut = (m: Model): m is GrowOut => m === 'pigs' || m === 'fish' || m === 'goats';

interface FieldDef<K extends string> {
  key: K;
  step?: number;
  money?: boolean;
}

// Labels and hints come from the i18n messages (calculator.fields).
const BROILER_FIELDS: FieldDef<keyof BroilerInputs>[] = [
  { key: 'birds' },
  { key: 'chickCost', step: 0.01, money: true },
  { key: 'feedPerBirdKg', step: 0.1 },
  { key: 'feedPricePerKg', step: 0.01, money: true },
  { key: 'healthCostPerBird', step: 0.01, money: true },
  { key: 'otherCostsPerCycle', money: true },
  { key: 'mortalityPct', step: 0.5 },
  { key: 'liveWeightKg', step: 0.1 },
  { key: 'pricePerKg', step: 0.01, money: true },
  { key: 'cycleWeeks' },
];

const LAYER_FIELDS: FieldDef<keyof LayerInputs>[] = [
  { key: 'birds' },
  { key: 'pulletCost', step: 0.01, money: true },
  { key: 'feedPerBirdPerDayG' },
  { key: 'feedPricePerKg', step: 0.01, money: true },
  { key: 'layRatePct', step: 0.5 },
  { key: 'pricePerTray', step: 0.01, money: true },
  { key: 'healthCostPerBird', step: 0.01, money: true },
  { key: 'otherCostsPerMonth', money: true },
  { key: 'mortalityPct', step: 0.5 },
  { key: 'layingMonths' },
  { key: 'spentHenPrice', step: 0.01, money: true },
];

const GROW_OUT_FIELDS: FieldDef<keyof GrowOutInputs>[] = [
  { key: 'animals' },
  { key: 'youngCost', step: 0.01, money: true },
  { key: 'feedPerAnimalKg', step: 0.1 },
  { key: 'feedPricePerKg', step: 0.01, money: true },
  { key: 'healthCostPerAnimal', step: 0.01, money: true },
  { key: 'otherCostsPerCycle', money: true },
  { key: 'mortalityPct', step: 0.5 },
  { key: 'saleWeightKg', step: 0.1 },
  { key: 'pricePerKg', step: 0.01, money: true },
  { key: 'cycleWeeks' },
];

const toStrings = (o: object) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) as Record<string, string>;
const toNumbers = <T,>(o: Record<string, string>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v)])) as T;

const GROW_OUT_START = {
  pigs: toStrings(GROW_OUT_DEFAULTS.pigs),
  fish: toStrings(GROW_OUT_DEFAULTS.fish),
  goats: toStrings(GROW_OUT_DEFAULTS.goats),
};
type FeedState = { ingredients: { name: string; pct: string; pricePerKg: string }[]; bagKg: string; batchKg: string; extraCostPerKg: string; commercialPricePerBag: string };
const FEED_START: FeedState = {
  ingredients: FEED_DEFAULTS.ingredients.map((i) => ({ name: i.name, pct: String(i.pct), pricePerKg: String(i.pricePerKg) })),
  bagKg: String(FEED_DEFAULTS.bagKg),
  batchKg: String(FEED_DEFAULTS.batchKg),
  extraCostPerKg: String(FEED_DEFAULTS.extraCostPerKg),
  commercialPricePerBag: String(FEED_DEFAULTS.commercialPricePerBag),
};

/** "Franc CFA (BEAC) (XAF)" / "Central African CFA Franc (XAF)", in the page language. */
function currencyName(code: string, locale: string) {
  try {
    const name = new Intl.DisplayNames([locale], { type: 'currency' }).of(code);
    return name ? `${name.charAt(0).toUpperCase()}${name.slice(1)} (${code})` : code;
  } catch {
    return CURRENCIES.find((c) => c.code === code)?.label ?? code;
  }
}

/** Home-made feed: ingredient shares and prices -> cost per kg / bag vs. commercial feed. */
function FeedCost({ currency, feed, setFeed }: { currency: CurrencyCode; feed: FeedState; setFeed: (f: FeedState) => void }) {
  const { t, locale } = useI18n();
  const c = t.calculator;
  const f = c.feed;
  const result = calcFeedCost(
    feed.ingredients.map((i): FeedIngredient => ({ name: i.name, pct: Number(i.pct), pricePerKg: Number(i.pricePerKg) })),
    Number(feed.bagKg), Number(feed.batchKg), Number(feed.extraCostPerKg), Number(feed.commercialPricePerBag),
  );
  const m = (v: number, d?: number) => money(v, currency, d, locale);
  const setRow = (i: number, k: 'name' | 'pct' | 'pricePerKg', v: string) =>
    setFeed({ ...feed, ingredients: feed.ingredients.map((row, j) => (j === i ? { ...row, [k]: v } : row)) });
  const off = Math.abs(result.totalPct - 100) > 0.05;
  const cheaper = result.savingPerBag >= 0;
  const top = (k: keyof Omit<FeedState, 'ingredients'>, label: string, hint?: string, isMoney = false, step = 1) => (
    <div className="field">
      <label htmlFor={`feed-${k}`}>{label}{isMoney ? ` (${currency})` : ''}</label>
      <input id={`feed-${k}`} className="input" type="number" inputMode="decimal" min={0} step={step} value={feed[k]} onChange={(e) => setFeed({ ...feed, [k]: e.target.value })} />
      {hint && <small>{hint}</small>}
    </div>
  );

  return (
    <div className="calc">
      <div className="card">
        <h3>{f.inputs}</h3>
        <div className="alert alert--info" style={{ marginBottom: 20, fontSize: '0.88rem' }}>
          <Info size={18} style={{ flexShrink: 0 }} />
          <span>{f.note}</span>
        </div>
        <div className="feed-table" role="table">
          <div className="feed-row feed-row--head" role="row">
            <span role="columnheader">{f.ingredient}</span><span role="columnheader">{f.share}</span><span role="columnheader">{f.price} ({currency})</span><span />
          </div>
          {feed.ingredients.map((row, i) => (
            <div className="feed-row" role="row" key={i}>
              <input className="input" aria-label={`${f.ingredient} ${i + 1}`} value={row.name} onChange={(e) => setRow(i, 'name', e.target.value)} />
              <input className="input" aria-label={`${f.share} — ${row.name}`} type="number" inputMode="decimal" min={0} step={0.5} value={row.pct} onChange={(e) => setRow(i, 'pct', e.target.value)} />
              <input className="input" aria-label={`${f.price} — ${row.name}`} type="number" inputMode="decimal" min={0} step={0.01} value={row.pricePerKg} onChange={(e) => setRow(i, 'pricePerKg', e.target.value)} />
              <button className="icon-btn" type="button" aria-label={`${f.remove} ${row.name}`} title={f.remove} disabled={feed.ingredients.length <= 1}
                onClick={() => setFeed({ ...feed, ingredients: feed.ingredients.filter((_, j) => j !== i) })}><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, margin: '10px 0 20px', flexWrap: 'wrap' }}>
          <button className="btn btn--outline btn--sm" type="button" disabled={feed.ingredients.length >= 15}
            onClick={() => setFeed({ ...feed, ingredients: [...feed.ingredients, { name: '', pct: '0', pricePerKg: '0' }] })}><Plus size={16} /> {f.add}</button>
          <strong style={{ color: off ? 'var(--danger)' : 'var(--forest)' }}>{f.total(pct(result.totalPct, locale))}</strong>
        </div>
        {off && <div className="alert alert--error" style={{ marginBottom: 20, fontSize: '0.88rem' }}><Info size={18} style={{ flexShrink: 0 }} /><span>{f.notHundred}</span></div>}
        <div className="form-row">
          {top('bagKg', f.bagKg)}
          {top('batchKg', f.batchKg, undefined, false, 50)}
          {top('extraCostPerKg', f.extra, f.extraHint, true, 0.01)}
          {top('commercialPricePerBag', f.commercial, f.commercialHint, true, 0.5)}
        </div>
      </div>

      <div className="calc__results">
        <div className={`result-hero ${cheaper ? '' : 'loss'}`}>
          <span>{f.costPerKg}</span>
          <strong>{m(result.costPerKg, 3)}</strong>
          <span>{f.costPerBag}: {m(result.costPerBag, 2)}</span>
        </div>
        <div className="card">
          <div className="kv"><span>{f.costPerBag} ({num(Number(feed.bagKg) || 0, 0, locale)} kg)</span><strong>{m(result.costPerBag, 2)}</strong></div>
          <div className="kv"><span>{f.costPerBatch} ({num(Number(feed.batchKg) || 0, 0, locale)} kg)</span><strong>{m(result.costPerBatch)}</strong></div>
          <div className="kv"><span>{cheaper ? f.saving : f.dearer}</span><strong>{m(Math.abs(result.savingPerBag), 2)} ({pct(Math.abs(result.savingPct), locale)})</strong></div>
        </div>
        <div className="card" style={{ marginTop: 16 }}>
          <p style={{ margin: '0 0 12px' }}>{cheaper ? f.savingText : f.dearerText}</p>
          <Link to="/contact?service=feedmill" className="btn btn--primary btn--block">{f.cta}</Link>
        </div>
      </div>
    </div>
  );
}

export default function Calculator() {
  const { t, locale } = useI18n();
  usePageTitle(t.nav.calculator, t.calculator.lead);
  const c = t.calculator;
  const [model, setModel] = usePersistentState<Model>('calc-model', 'broilers');
  const [currency, setCurrency] = usePersistentState<CurrencyCode>('calc-currency', 'USD');
  const [broiler, setBroiler] = usePersistentState('calc-broiler', toStrings(BROILER_DEFAULTS));
  const [layer, setLayer] = usePersistentState('calc-layer', toStrings(LAYER_DEFAULTS));
  const [growOut, setGrowOut] = usePersistentState('calc-growout', GROW_OUT_START);
  const [feed, setFeed] = usePersistentState<FeedState>('calc-feed', FEED_START);

  const current: Model = MODELS.includes(model) ? model : 'broilers';
  const values = current === 'broilers' ? broiler : current === 'layers' ? layer : isGrowOut(current) ? growOut[current] : {};
  const setValues = (v: Record<string, string>) => {
    if (current === 'broilers') setBroiler(v);
    else if (current === 'layers') setLayer(v);
    else if (isGrowOut(current)) setGrowOut({ ...growOut, [current]: v });
  };
  const fields: FieldDef<string>[] = current === 'broilers' ? BROILER_FIELDS : current === 'layers' ? LAYER_FIELDS : GROW_OUT_FIELDS;
  const fieldText = (current === 'feed' ? {} : c.fields[current === 'broilers' ? 'broiler' : current === 'layers' ? 'layer' : current]) as Record<string, { label: string; hint?: string }>;

  const result = useMemo(() => {
    if (current === 'broilers') return calcBroilers(toNumbers<BroilerInputs>(broiler));
    if (current === 'layers') return calcLayers(toNumbers<LayerInputs>(layer));
    if (isGrowOut(current)) return calcGrowOut(toNumbers<GrowOutInputs>(growOut[current]));
    return null;
  }, [current, broiler, layer, growOut]);

  const m = (v: number, d?: number) => money(v, currency, d, locale);
  const p = (v: number) => pct(v, locale);
  const loss = !!result && result.profit < 0;
  const maxCost = Math.max(...(result?.costs ?? []).map((x) => x.amount), 1);

  const reset = () => {
    if (current === 'broilers') setBroiler(toStrings(BROILER_DEFAULTS));
    else if (current === 'layers') setLayer(toStrings(LAYER_DEFAULTS));
    else if (isGrowOut(current)) setGrowOut({ ...growOut, [current]: GROW_OUT_START[current] });
    else setFeed(FEED_START);
  };

  const tabLabel = (k: Model) => (k === 'broilers' ? c.broilers : k === 'layers' ? c.layers : k === 'feed' ? c.feedTab : c[k]);
  const inputsTitle = current === 'broilers' ? c.broilerInputs : current === 'layers' ? c.layerInputs : isGrowOut(current) ? c.growOutInputs[current] : '';
  const profitTitle = current === 'broilers' ? c.profitBroiler : current === 'layers' ? c.profitLayer : c.profitGrowOut;
  const costLabel = (key: string) => (key === 'stock' && isGrowOut(current) ? c.stock[current] : c.costs[key as keyof typeof c.costs]);

  return (
    <>
      <PageHero eyebrow={c.eyebrow} title={c.title} lead={c.lead} photo="calculator">
        <p className="muted">
          {c.otherPre}
          <Link to="/contact?service=profitability">{c.otherLink}</Link>
          {c.otherPost}
        </p>
      </PageHero>

      <section className="section" style={{ paddingTop: 48 }}>
        <div className="container">
          <div className="toolbar">
            <div className="segmented segmented--wrap" role="tablist" aria-label={c.model}>
              {MODELS.map((k) => (
                <button key={k} role="tab" aria-selected={current === k} className={current === k ? 'active' : ''} onClick={() => setModel(k)}>
                  {tabLabel(k)}
                </button>
              ))}
            </div>
            <label className="visually-hidden" htmlFor="currency">{c.currency}</label>
            <select id="currency" className="select" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
              {CURRENCIES.map((cur) => <option key={cur.code} value={cur.code}>{currencyName(cur.code, locale)}</option>)}
            </select>
            <button className="btn btn--outline btn--sm" onClick={reset}><RotateCcw size={14} /> {c.reset}</button>
          </div>

          {current === 'feed' || !result ? <FeedCost currency={currency} feed={feed} setFeed={setFeed} /> : (
            <div className="calc">
              <div className="card">
                <h3>{inputsTitle}</h3>
                <div className="alert alert--info" style={{ marginBottom: 20, fontSize: '0.88rem' }}>
                  <Info size={18} style={{ flexShrink: 0 }} />
                  <span>{c.defaultsNote}</span>
                </div>
                <div className="form-row">
                  {fields.map((f) => (
                    <div className="field" key={f.key}>
                      <label htmlFor={f.key}>{fieldText[f.key].label}{f.money ? ` (${currency})` : ''}</label>
                      <input
                        id={f.key}
                        className="input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={f.step ?? 1}
                        value={values[f.key] ?? ''}
                        onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                      />
                      {fieldText[f.key].hint && <small>{fieldText[f.key].hint}</small>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="calc__results">
                <div className={`result-hero ${loss ? 'loss' : ''}`}>
                  <span>{profitTitle}</span>
                  <strong>{m(result.profit)}</strong>
                  <span>{c.perMonth(m(result.monthlyProfit), p(result.marginPct))}</span>
                </div>
                <div className="card">
                  <div className="kv"><span>{c.revenue}</span><strong>{m(result.revenue)}</strong></div>
                  <div className="kv"><span>{c.totalCost}</span><strong>{m(result.totalCost)}</strong></div>
                  <div className="kv"><span>{c.roi}</span><strong>{p(result.roiPct)}</strong></div>
                  <div className="kv">
                    <span>{c.output}</span>
                    <strong>{num(result.unitsSold, 0, locale)} {result.unit === 'animals' && isGrowOut(current) ? c.unitsGrowOut[current] : c.units[result.unit as 'birds' | 'trays']}</strong>
                  </div>
                  <div className="kv">
                    <span>{current === 'broilers' ? c.costPerBird : current === 'layers' ? c.costPerTray : isGrowOut(current) ? c.costPerAnimal[current] : ''}</span>
                    <strong>{m(result.costPerUnit, 2)}</strong>
                  </div>
                  <div className="kv"><span>{c.breakEven}</span><strong>{m(result.breakEvenPrice, 2)} {c.breakEvenUnits[result.breakEvenUnit]}</strong></div>

                  <h4 style={{ margin: '22px 0 12px', fontFamily: 'var(--font-body)', fontSize: '0.95rem' }}>{c.breakdown}</h4>
                  {result.costs.map((cost) => (
                    <div className="bar-row" key={cost.key}>
                      <span>{costLabel(cost.key)}</span>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${(cost.amount / maxCost) * 100}%` }} /></div>
                      <span style={{ textAlign: 'right' }}>{p(result.totalCost ? (cost.amount / result.totalCost) * 100 : 0)}</span>
                    </div>
                  ))}
                </div>
                <div className="card" style={{ marginTop: 16 }}>
                  <p style={{ margin: '0 0 12px' }}>{loss ? c.lossText : c.gainText}</p>
                  <Link to="/contact?service=profitability" className="btn btn--primary btn--block">{c.review}</Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
