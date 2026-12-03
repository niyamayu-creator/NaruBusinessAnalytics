import type { CorrelationResult, FrequencyEntry, NumericSummary } from '../types/analytics';

export function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function sampleSd(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function describeNumeric(variable: string, scope: string, rawValues: Array<number | null | undefined>): NumericSummary {
  const valid = rawValues.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const missing = rawValues.length - valid.length;
  const n = valid.length;

  if (n === 0) {
    return {
      variable,
      scope,
      n: 0,
      missing,
      mean: 0,
      sd: 0,
      median: 0,
      min: 0,
      max: 0,
      range: 0,
      q05: 0,
      q25: 0,
      q50: 0,
      q75: 0,
      q95: 0,
      iqr: 0,
      cv: null,
      skew: null,
      lowerFence: 0,
      upperFence: 0,
      outliersCount: 0,
    };
  }

  const sorted = [...valid].sort((a, b) => a - b);
  const m = mean(valid);
  const sd = sampleSd(valid);
  const q05 = quantile(sorted, 0.05);
  const q25 = quantile(sorted, 0.25);
  const q50 = quantile(sorted, 0.5);
  const q75 = quantile(sorted, 0.75);
  const q95 = quantile(sorted, 0.95);
  const iqr = q75 - q25;
  const lowerFence = q25 - 1.5 * iqr;
  const upperFence = q75 + 1.5 * iqr;
  const outliersCount = valid.filter((v) => v < lowerFence || v > upperFence).length;
  const cv = m !== 0 ? (sd / m) * 100 : null;

  let skew: number | null = null;
  if (n >= 3 && sd > 0) {
    const m3 = valid.reduce((acc, v) => acc + ((v - m) / sd) ** 3, 0) / n;
    skew = m3;
  }

  return {
    variable,
    scope,
    n,
    missing,
    mean: m,
    sd,
    median: q50,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    range: sorted[sorted.length - 1] - sorted[0],
    q05,
    q25,
    q50,
    q75,
    q95,
    iqr,
    cv,
    skew,
    lowerFence,
    upperFence,
    outliersCount,
  };
}

export function frequencyTable(rawValues: string[]): FrequencyEntry[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const val of rawValues) {
    const label = val.trim() || '(Vacío)';
    counts.set(label, (counts.get(label) || 0) + 1);
    total++;
  }
  if (total === 0) return [];
  return Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      count,
      proportion: count / total,
      percentage: (count / total) * 100,
    }))
    .sort((a, b) => b.count - a.count);
}

// Regularized incomplete beta / Student-t two-tailed p-value approximation
function logGamma(z: number): number {
  const coef = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.1208650973866179e-2,
    -0.5395239384953e-5,
  ];
  let x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    y += 1;
    ser += coef[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betacf(a: number, b: number, x: number): number {
  const MAXIT = 100;
  const EPS = 3e-7;
  const FPMIN = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function betai(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function studentTTwoTailedPValue(tStat: number, df: number): number | null {
  if (!Number.isFinite(tStat) || df <= 0) return null;
  const x = df / (df + tStat * tStat);
  return betai(df / 2, 0.5, x);
}

export function pearsonCorrelation(
  varX: string,
  varY: string,
  xs: number[],
  ys: number[],
  note: string
): CorrelationResult {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) {
    return {
      varX,
      varY,
      n,
      r: null,
      r2: null,
      pValue: null,
      note: 'Observaciones insuficientes (n < 3) para calcular correlación de Pearson.',
    };
  }
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) {
    return {
      varX,
      varY,
      n,
      r: null,
      r2: null,
      pValue: null,
      note: 'Varianza cero en una de las variables; correlación indeterminada.',
    };
  }
  const r = num / Math.sqrt(denX * denY);
  const r2 = r * r;
  const t = Math.abs(r) >= 1 ? Infinity : r * Math.sqrt((n - 2) / (1 - r2));
  const pValue = Number.isFinite(t) ? studentTTwoTailedPValue(t, n - 2) : 0;
  return { varX, varY, n, r, r2, pValue, note };
}

export interface HistogramBin {
  label: string;
  start: number;
  end: number;
  count: number;
}

export function buildHistogram(values: number[], requestedBins = 8): HistogramBin[] {
  if (values.length === 0) return [];
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  if (minVal === maxVal) {
    return [{ label: `${minVal.toFixed(2)}`, start: minVal, end: maxVal, count: values.length }];
  }
  const binsCount = Math.max(4, Math.min(14, requestedBins));
  const width = (maxVal - minVal) / binsCount;
  const bins: HistogramBin[] = Array.from({ length: binsCount }, (_, i) => {
    const start = minVal + i * width;
    const end = i === binsCount - 1 ? maxVal : minVal + (i + 1) * width;
    return {
      label: `$${start.toFixed(1)}–$${end.toFixed(1)}`,
      start,
      end,
      count: 0,
    };
  });
  for (const v of values) {
    let idx = Math.floor((v - minVal) / width);
    if (idx >= binsCount) idx = binsCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count++;
  }
  return bins;
}
