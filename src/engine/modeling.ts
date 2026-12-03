import { mean, sampleSd, studentTTwoTailedPValue } from './statistics';
import type {
  CampaignMetricRow,
  LinearRegressionResult,
  RegressionTreeResult,
  TreeNode,
} from '../types/analytics';

function fitSimpleOLS(
  predictorName: string,
  predictorLabel: string,
  items: Array<{ id: string; label: string; x: number; xLabel: string; y: number }>
): LinearRegressionResult {
  const n = items.length;
  if (n < 3) {
    return {
      predictorName,
      predictorLabel,
      available: false,
      reasonIfUnavailable: `Observaciones insuficientes (n = ${n} < 3) para ajustar un modelo OLS.`,
      n,
      intercept: 0,
      slope: 0,
      seIntercept: null,
      seSlope: null,
      tSlope: null,
      pValueSlope: null,
      r2: 0,
      adjustedR2: null,
      residualStdError: null,
      fStatistic: null,
      equation: 'No disponible',
      points: [],
      interpretation: 'No es posible estimar la recta de regresión por falta de observaciones.',
    };
  }

  const xs = items.map((i) => i.x);
  const ys = items.map((i) => i.y);
  const mx = mean(xs);
  const my = mean(ys);

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx === 0) {
    return {
      predictorName,
      predictorLabel,
      available: false,
      reasonIfUnavailable: `La variable "${predictorLabel}" tiene varianza cero en las campañas disponibles.`,
      n,
      intercept: 0,
      slope: 0,
      seIntercept: null,
      seSlope: null,
      tSlope: null,
      pValueSlope: null,
      r2: 0,
      adjustedR2: null,
      residualStdError: null,
      fStatistic: null,
      equation: 'No disponible',
      points: [],
      interpretation: 'Sin variabilidad en el predictor.',
    };
  }

  const slope = sxy / sxx;
  const intercept = my - slope * mx;

  const points = items.map((it) => {
    const yHat = intercept + slope * it.x;
    const residual = it.y - yHat;
    return { ...it, yHat, residual };
  });

  const sse = points.reduce((acc, p) => acc + p.residual ** 2, 0);
  const ssr = syy - sse;
  const r2 = syy > 0 ? Math.max(0, Math.min(1, ssr / syy)) : 0;
  const df = n - 2;
  const adjustedR2 = df > 0 ? 1 - (1 - r2) * ((n - 1) / df) : null;
  const mse = df > 0 ? sse / df : null;
  const rse = mse !== null ? Math.sqrt(mse) : null;
  const seSlope = mse !== null ? Math.sqrt(mse / sxx) : null;
  const seIntercept = mse !== null ? Math.sqrt(mse * (1 / n + (mx * mx) / sxx)) : null;
  const tSlope = seSlope && seSlope > 0 ? slope / seSlope : null;
  const pValueSlope = tSlope !== null && df > 0 ? studentTTwoTailedPValue(tSlope, df) : null;
  const fStatistic = mse !== null && mse > 0 ? ssr / mse : null;

  const sign = slope >= 0 ? '+' : '-';
  const equation = `Retorno_est = ${intercept.toFixed(3)} ${sign} ${Math.abs(slope).toFixed(3)} · (${predictorLabel})`;

  let interpretation = '';
  if (pValueSlope !== null && pValueSlope < 0.05) {
    interpretation = `Con n = ${n} campañas de compra, "${predictorLabel}" presenta asociación estadísticamente significativa con el retorno estimado (R² = ${(r2 * 100).toFixed(1)}%, p = ${pValueSlope.toFixed(4)}). No obstante, el tamaño muestral reducido exige cautela y prohíbe inferir causalidad.`;
  } else {
    interpretation = `Con n = ${n} campañas de compra, la pendiente estimada (${slope.toFixed(3)}) explica ${(r2 * 100).toFixed(1)}% de la varianza muestral (p = ${pValueSlope !== null ? pValueSlope.toFixed(4) : 'N/D'}), sin evidencia concluyente para generalización predictiva.`;
  }

  return {
    predictorName,
    predictorLabel,
    available: true,
    n,
    intercept,
    slope,
    seIntercept,
    seSlope,
    tSlope,
    pValueSlope,
    r2,
    adjustedR2,
    residualStdError: rse,
    fStatistic,
    equation,
    points,
    interpretation,
  };
}

export function buildLinearRegressions(campaigns: CampaignMetricRow[]): LinearRegressionResult[] {
  const purchaseCampaigns = campaigns.filter(
    (c) => c.tipoCampana === 'Compra' && c.retornoEstimado !== null
  );

  // 1. Estrategia / Producto (collinear 1:1 in current dataset)
  const estrategiaModel = fitSimpleOLS(
    'estrategia',
    'Estrategia (1=Lanzamiento/MM, 0=Evergreen/AirFryer)',
    purchaseCampaigns.map((c) => ({
      id: c.idUnico,
      label: c.campana,
      x: c.estrategia === 'Lanzamiento' ? 1 : 0,
      xLabel: c.estrategia,
      y: c.retornoEstimado!,
    }))
  );

  // 2. Temperatura de audiencia (ordinal 1=Fría, 2=Tibia/Templada, 3=Caliente)
  const tempValid = purchaseCampaigns.filter((c) => c.audienciaScore > 0);
  const temperaturaModel = fitSimpleOLS(
    'temperatura',
    'Temperatura Audiencia (1=Fría, 2=Tibia, 3=Caliente)',
    tempValid.map((c) => ({
      id: c.idUnico,
      label: c.campana,
      x: c.audienciaScore,
      xLabel: c.audienciaTemperatura,
      y: c.retornoEstimado!,
    }))
  );

  // 3. Inversión Meta USD
  const inversionModel = fitSimpleOLS(
    'inversion',
    'Inversión Meta USD',
    purchaseCampaigns.map((c) => ({
      id: c.idUnico,
      label: c.campana,
      x: c.inversionUSD,
      xLabel: `$${c.inversionUSD.toFixed(2)}`,
      y: c.retornoEstimado!,
    }))
  );

  // 4. Optional Meta granular metrics (CPC, CTR, CPM, Frecuencia) - only if present in file
  const checkOptional = (
    key: 'cpcEnlace' | 'ctr' | 'cpm' | 'frecuencia',
    name: string,
    label: string
  ): LinearRegressionResult => {
    const valid = purchaseCampaigns.filter((c) => c[key] !== null && c[key] !== undefined);
    if (valid.length < 3) {
      return {
        predictorName: name,
        predictorLabel: label,
        available: false,
        reasonIfUnavailable: `No disponible en la base actual: la columna "${label}" no existe en BD Unificada.csv (${valid.length} observaciones válidas).`,
        n: valid.length,
        intercept: 0,
        slope: 0,
        seIntercept: null,
        seSlope: null,
        tSlope: null,
        pValueSlope: null,
        r2: 0,
        adjustedR2: null,
        residualStdError: null,
        fStatistic: null,
        equation: 'No disponible',
        points: [],
        interpretation: `Variable "${label}" ausente en los datos cargados.`,
      };
    }
    return fitSimpleOLS(
      name,
      label,
      valid.map((c) => ({
        id: c.idUnico,
        label: c.campana,
        x: c[key]!,
        xLabel: c[key]!.toFixed(2),
        y: c.retornoEstimado!,
      }))
    );
  };

  return [
    estrategiaModel,
    temperaturaModel,
    inversionModel,
    checkOptional('cpcEnlace', 'cpc', 'CPC de enlace (USD)'),
    checkOptional('ctr', 'ctr', 'CTR (%)'),
    checkOptional('cpm', 'cpm', 'CPM (USD)'),
    checkOptional('frecuencia', 'frecuencia', 'Frecuencia'),
  ];
}

function calcSSE(values: number[]): number {
  if (values.length <= 1) return 0;
  const m = mean(values);
  return values.reduce((acc, v) => acc + (v - m) ** 2, 0);
}

function makeNode(
  id: string,
  label: string,
  isLeaf: boolean,
  values: number[],
  totalN: number,
  splitCondition?: string,
  left?: TreeNode,
  right?: TreeNode
): TreeNode {
  const n = values.length;
  return {
    id,
    isLeaf,
    label,
    splitCondition,
    n,
    pctSample: totalN > 0 ? (n / totalN) * 100 : 0,
    meanReturn: n > 0 ? mean(values) : 0,
    sdReturn: n > 1 ? sampleSd(values) : 0,
    minReturn: n > 0 ? Math.min(...values) : 0,
    maxReturn: n > 0 ? Math.max(...values) : 0,
    sse: calcSSE(values),
    left,
    right,
  };
}

export function buildRegressionTree(campaigns: CampaignMetricRow[]): RegressionTreeResult {
  const purchaseCampaigns = campaigns.filter(
    (c) => c.tipoCampana === 'Compra' && c.retornoEstimado !== null
  );
  const n = purchaseCampaigns.length;

  if (n < 4) {
    const vals = purchaseCampaigns.map((c) => c.retornoEstimado!);
    const root = makeNode('root', 'Nodo Raíz (Todas las campañas)', true, vals, n);
    return {
      available: false,
      n,
      maxDepth: 1,
      splitVariable: null,
      sseRoot: root.sse,
      sseSplit: root.sse,
      varianceExplainedR2: 0,
      variableImportance: [],
      root,
      rules: [],
      disclaimer: 'Observaciones insuficientes (n < 4) para dividir el árbol de regresión.',
    };
  }

  const allValues = purchaseCampaigns.map((c) => c.retornoEstimado!);
  const sseRoot = calcSSE(allValues);

  interface CandidateSplit {
    variable: string;
    conditionLeft: string;
    conditionRight: string;
    leftRows: CampaignMetricRow[];
    rightRows: CampaignMetricRow[];
    sseSplit: number;
    reduction: number;
  }

  const candidates: CandidateSplit[] = [];

  // Candidate 1: Estrategia / Producto
  const stratLeft = purchaseCampaigns.filter((c) => c.estrategia === 'Lanzamiento');
  const stratRight = purchaseCampaigns.filter((c) => c.estrategia === 'Evergreen');
  if (stratLeft.length > 0 && stratRight.length > 0) {
    const sse =
      calcSSE(stratLeft.map((c) => c.retornoEstimado!)) +
      calcSSE(stratRight.map((c) => c.retornoEstimado!));
    candidates.push({
      variable: 'Estrategia / Producto',
      conditionLeft: 'Estrategia = Lanzamiento (Mujer Metabólica)',
      conditionRight: 'Estrategia = Evergreen (Recetas AirFryer)',
      leftRows: stratLeft,
      rightRows: stratRight,
      sseSplit: sse,
      reduction: Math.max(0, sseRoot - sse),
    });
  }

  // Candidate 2: Temperatura de audiencia (Caliente vs Fría/Tibia)
  const tempHotLeft = purchaseCampaigns.filter((c) => c.audienciaTemperatura === 'Caliente');
  const tempHotRight = purchaseCampaigns.filter((c) => c.audienciaTemperatura !== 'Caliente');
  if (tempHotLeft.length > 0 && tempHotRight.length > 0) {
    const sse =
      calcSSE(tempHotLeft.map((c) => c.retornoEstimado!)) +
      calcSSE(tempHotRight.map((c) => c.retornoEstimado!));
    candidates.push({
      variable: 'Temperatura de audiencia',
      conditionLeft: 'Audiencia = Caliente',
      conditionRight: 'Audiencia ∈ {Fría, Tibia/Templada}',
      leftRows: tempHotLeft,
      rightRows: tempHotRight,
      sseSplit: sse,
      reduction: Math.max(0, sseRoot - sse),
    });
  }

  // Candidate 3: Inversión Meta USD (best continuous threshold)
  const sortedByInv = [...purchaseCampaigns].sort((a, b) => a.inversionUSD - b.inversionUSD);
  let bestInvSplit: CandidateSplit | null = null;
  for (let i = 0; i < sortedByInv.length - 1; i++) {
    if (sortedByInv[i].inversionUSD === sortedByInv[i + 1].inversionUSD) continue;
    const threshold = (sortedByInv[i].inversionUSD + sortedByInv[i + 1].inversionUSD) / 2;
    const left = sortedByInv.filter((c) => c.inversionUSD <= threshold);
    const right = sortedByInv.filter((c) => c.inversionUSD > threshold);
    if (left.length > 0 && right.length > 0) {
      const sse =
        calcSSE(left.map((c) => c.retornoEstimado!)) +
        calcSSE(right.map((c) => c.retornoEstimado!));
      const reduction = Math.max(0, sseRoot - sse);
      if (!bestInvSplit || reduction > bestInvSplit.reduction) {
        bestInvSplit = {
          variable: 'Inversión Meta USD',
          conditionLeft: `Inversión <= $${threshold.toFixed(2)} USD`,
          conditionRight: `Inversión > $${threshold.toFixed(2)} USD`,
          leftRows: left,
          rightRows: right,
          sseSplit: sse,
          reduction,
        };
      }
    }
  }
  if (bestInvSplit) candidates.push(bestInvSplit);

  candidates.sort((a, b) => b.reduction - a.reduction);
  const best = candidates[0];

  if (!best) {
    const root = makeNode('root', 'Nodo Raíz', true, allValues, n);
    return {
      available: false,
      n,
      maxDepth: 1,
      splitVariable: null,
      sseRoot,
      sseSplit: sseRoot,
      varianceExplainedR2: 0,
      variableImportance: [],
      root,
      rules: [],
      disclaimer: 'No se encontró una partición válida.',
    };
  }

  const totalRed = candidates.reduce((acc, c) => acc + c.reduction, 0);
  const variableImportance = candidates.map((c) => ({
    variable: c.variable,
    sseReduction: c.reduction,
    importancePct: totalRed > 0 ? (c.reduction / totalRed) * 100 : 0,
  }));

  const leftNode = makeNode(
    'node-left',
    best.conditionLeft,
    true,
    best.leftRows.map((r) => r.retornoEstimado!),
    n,
    best.conditionLeft
  );
  const rightNode = makeNode(
    'node-right',
    best.conditionRight,
    true,
    best.rightRows.map((r) => r.retornoEstimado!),
    n,
    best.conditionRight
  );

  const root = makeNode(
    'root',
    'Nodo Raíz (Campañas de Compra)',
    false,
    allValues,
    n,
    `División óptima: ${best.variable}`,
    leftNode,
    rightNode
  );

  const varianceExplainedR2 = sseRoot > 0 ? (sseRoot - best.sseSplit) / sseRoot : 0;

  return {
    available: true,
    n,
    maxDepth: 1,
    splitVariable: best.variable,
    sseRoot,
    sseSplit: best.sseSplit,
    varianceExplainedR2,
    variableImportance,
    root,
    rules: [
      {
        rule: `SI ${best.conditionLeft}`,
        n: leftNode.n,
        meanReturn: leftNode.meanReturn,
        interpretation: `Agrupa ${leftNode.n} campañas (${leftNode.pctSample.toFixed(1)}% de la muestra) con retorno estimado promedio de ${leftNode.meanReturn.toFixed(2)}x (rango ${leftNode.minReturn.toFixed(2)}x – ${leftNode.maxReturn.toFixed(2)}x).`,
      },
      {
        rule: `SI ${best.conditionRight}`,
        n: rightNode.n,
        meanReturn: rightNode.meanReturn,
        interpretation: `Agrupa ${rightNode.n} campañas (${rightNode.pctSample.toFixed(1)}% de la muestra) con retorno estimado promedio de ${rightNode.meanReturn.toFixed(2)}x (rango ${rightNode.minReturn.toFixed(2)}x – ${rightNode.maxReturn.toFixed(2)}x).`,
      },
    ],
    disclaimer:
      'Modelo estrictamente exploratorio (profundidad máxima = 1, n = 6 campañas de compra). No constituye un modelo predictivo validado fuera de muestra. Nota: Estrategia, Producto y Temperatura Caliente coinciden en las 2 campañas de Mujer Metabólica.',
  };
}
