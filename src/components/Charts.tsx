import React, { useState } from 'react';
import type {
  CorrelationResult,
  LinearRegressionResult,
  NumericSummary,
  RegressionTreeResult,
  TimeSeriesPoint,
  TreeNode,
} from '../types/analytics';
import type { HistogramBin } from '../engine/statistics';

/* ============================================================================
 * 1. BAR CHART (Comparación de productos, estrategias o campañas)
 * ========================================================================== */
export interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
  hint?: string;
}

export const BarComparisonChart: React.FC<{
  data: BarDatum[];
  title: string;
  unitPrefix?: string;
  unitSuffix?: string;
  height?: number;
}> = ({ data, title, unitPrefix = '', unitSuffix = '', height = 250 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-xl bg-white">
        Sin datos disponibles para {title}.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const w = 640;
  const padL = 56;
  const padR = 20;
  const padT = 24;
  const padB = 58;
  const plotW = w - padL - padR;
  const plotH = height - padT - padB;
  const barStep = plotW / data.length;
  const barW = Math.min(54, barStep * 0.62);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <span className="text-xs font-mono text-emerald-700 tabular-nums">
            {data[hoveredIdx].label}: {unitPrefix}
            {data[hoveredIdx].value.toFixed(2)}
            {unitSuffix}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto overflow-visible">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const tickVal = maxVal * t;
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono tabular-nums"
              >
                {unitPrefix}
                {tickVal >= 100 ? tickVal.toFixed(0) : tickVal.toFixed(1)}
                {unitSuffix}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const bh = (d.value / maxVal) * plotH;
          const x = padL + i * barStep + (barStep - barW) / 2;
          const y = padT + plotH - bh;
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={d.label}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, bh)}
                rx={4}
                fill={d.color || '#0f172a'}
                opacity={hoveredIdx === null || isHovered ? 0.92 : 0.45}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-slate-800 text-[10px] font-mono font-semibold tabular-nums"
              >
                {unitPrefix}
                {d.value >= 100 ? d.value.toFixed(0) : d.value.toFixed(2)}
                {unitSuffix}
              </text>
              <text
                x={x + barW / 2}
                y={padT + plotH + 16}
                textAnchor="middle"
                className="fill-slate-600 text-[10px]"
              >
                {d.label.length > 18 ? d.label.slice(0, 17) + '…' : d.label}
              </text>
              {d.hint && (
                <text
                  x={x + barW / 2}
                  y={padT + plotH + 30}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px]"
                >
                  {d.hint}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 2. HISTOGRAMA (Equivalente a hist() de R)
 * ========================================================================== */
export const HistogramChart: React.FC<{
  bins: HistogramBin[];
  title: string;
  q05?: number;
  q95?: number;
}> = ({ bins, title, q05, q95 }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (bins.length === 0) return null;

  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const w = 620;
  const h = 230;
  const padL = 46;
  const padR = 16;
  const padT = 22;
  const padB = 46;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / bins.length;
  const minX = bins[0].start;
  const maxX = bins[bins.length - 1].end;
  const spanX = maxX - minX || 1;

  const mapX = (val: number) => padL + ((val - minX) / spanX) * plotW;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {hovered !== null && bins[hovered] && (
          <span className="text-xs font-mono text-emerald-700 tabular-nums">
            Rango {bins[hovered].label}: {bins[hovered].count} registros
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono tabular-nums">
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {bins.map((b, i) => {
          const bh = (b.count / maxCount) * plotH;
          const x = padL + i * step + 2;
          const y = padT + plotH - bh;
          return (
            <g
              key={i}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={Math.max(4, step - 4)}
                height={Math.max(1, bh)}
                fill={hovered === i ? '#059669' : '#1e3a5f'}
                rx={2}
              />
              {b.count > 0 && (
                <text
                  x={x + (step - 4) / 2}
                  y={y - 4}
                  textAnchor="middle"
                  className="fill-slate-700 text-[9px] font-mono tabular-nums"
                >
                  {b.count}
                </text>
              )}
              <text
                x={x + (step - 4) / 2}
                y={padT + plotH + 15}
                textAnchor="middle"
                className="fill-slate-500 text-[8.5px] font-mono"
              >
                {b.label}
              </text>
            </g>
          );
        })}

        {q05 !== undefined && (
          <g>
            <line x1={mapX(q05)} y1={padT} x2={mapX(q05)} y2={padT + plotH} stroke="#d97706" strokeWidth={1.5} strokeDasharray="4 2" />
            <text x={mapX(q05) + 3} y={padT + 10} className="fill-amber-700 text-[9px] font-mono">
              Q05 (${q05.toFixed(2)})
            </text>
          </g>
        )}
        {q95 !== undefined && (
          <g>
            <line x1={mapX(q95)} y1={padT} x2={mapX(q95)} y2={padT + plotH} stroke="#d97706" strokeWidth={1.5} strokeDasharray="4 2" />
            <text x={mapX(q95) - 4} y={padT + 10} textAnchor="end" className="fill-amber-700 text-[9px] font-mono">
              Q95 (${q95.toFixed(2)})
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 3. BOXPLOT (Equivalente a boxplot() de R)
 * ========================================================================== */
export const BoxplotChart: React.FC<{
  summaries: NumericSummary[];
  title: string;
}> = ({ summaries, title }) => {
  const valid = summaries.filter((s) => s.n > 0);
  if (valid.length === 0) return null;

  const globalMin = Math.min(...valid.map((s) => s.min));
  const globalMax = Math.max(...valid.map((s) => s.max));
  const span = globalMax - globalMin || 1;
  const w = 620;
  const h = 72 + valid.length * 46;
  const padL = 175;
  const padR = 30;
  const plotW = w - padL - padR;

  const mapX = (v: number) => padL + ((v - globalMin) / span) * plotW;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-slate-900 mb-2">{title}</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = globalMin + span * t;
          const x = mapX(val);
          return (
            <g key={t}>
              <line x1={x} y1={16} x2={x} y2={h - 26} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={x} y={h - 8} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono tabular-nums">
                ${val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {valid.map((s, idx) => {
          const cy = 36 + idx * 46;
          const xMin = mapX(s.min);
          const xQ1 = mapX(s.q25);
          const xMed = mapX(s.median);
          const xQ3 = mapX(s.q75);
          const xMax = mapX(s.max);
          const boxW = Math.max(4, xQ3 - xQ1);

          return (
            <g key={s.variable + idx}>
              <text x={padL - 10} y={cy + 4} textAnchor="end" className="fill-slate-700 text-[10.5px] font-medium">
                {s.scope.length > 26 ? s.scope.slice(0, 25) + '…' : s.scope}
              </text>
              {/* Whisker line */}
              <line x1={xMin} y1={cy} x2={xMax} y2={cy} stroke="#64748b" strokeWidth={1.5} />
              <line x1={xMin} y1={cy - 7} x2={xMin} y2={cy + 7} stroke="#64748b" strokeWidth={1.5} />
              <line x1={xMax} y1={cy - 7} x2={xMax} y2={cy + 7} stroke="#64748b" strokeWidth={1.5} />
              {/* IQR Box */}
              <rect
                x={xQ1}
                y={cy - 11}
                width={boxW}
                height={22}
                fill="#ecfdf5"
                stroke="#059669"
                strokeWidth={1.5}
                rx={2}
              />
              {/* Median */}
              <line x1={xMed} y1={cy - 11} x2={xMed} y2={cy + 11} stroke="#0f172a" strokeWidth={2.5} />
              {/* Mean marker */}
              <circle cx={mapX(s.mean)} cy={cy} r={3} fill="#d97706" />
              <text x={xMax + 6} y={cy + 4} className="fill-slate-500 text-[9px] font-mono tabular-nums">
                Med ${s.median.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
        <span>Caja verde: rango intercuartílico (Q25–Q75)</span>
        <span>·</span>
        <span>Línea negra: mediana</span>
        <span>·</span>
        <span>Punto ámbar: media aritmética</span>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. SERIE TEMPORAL (Ventas e Ingresos en el tiempo)
 * ========================================================================== */
export const TimeSeriesChart: React.FC<{
  points: TimeSeriesPoint[];
  title: string;
  metric: 'ventas' | 'ingreso';
}> = ({ points, title, metric }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (points.length === 0) return null;

  const getVal = (p: TimeSeriesPoint) => (metric === 'ventas' ? p.totalVentas : p.totalIngreso);
  const getMM = (p: TimeSeriesPoint) =>
    metric === 'ventas'
      ? p.mujerMetabolicaVentas + p.orderBumpsVentas
      : p.mujerMetabolicaIngreso + p.orderBumpsIngreso;
  const getAir = (p: TimeSeriesPoint) => (metric === 'ventas' ? p.airfryerVentas : p.airfryerIngreso);

  const maxVal = Math.max(...points.map(getVal), 1);
  const w = 720;
  const h = 240;
  const padL = 54;
  const padR = 16;
  const padT = 20;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / points.length;
  const barW = Math.max(3, Math.min(28, step * 0.72));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 inline-block" />
            Lanzamiento Abril
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
            Evergreen AirFryer
          </span>
        </div>
      </div>

      {hovered !== null && points[hovered] && (
        <div className="mb-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 tabular-nums">
          Fecha {points[hovered].label}: Total{' '}
          {metric === 'ventas'
            ? `${points[hovered].totalVentas} ventas`
            : `$${points[hovered].totalIngreso.toFixed(2)} USD`}{' '}
          (Lanzamiento:{' '}
          {metric === 'ventas'
            ? points[hovered].mujerMetabolicaVentas + points[hovered].orderBumpsVentas
            : `$${(points[hovered].mujerMetabolicaIngreso + points[hovered].orderBumpsIngreso).toFixed(2)}`}
          {' · '}AirFryer:{' '}
          {metric === 'ventas'
            ? points[hovered].airfryerVentas
            : `$${points[hovered].airfryerIngreso.toFixed(2)}`}
          )
        </div>
      )}

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const v = maxVal * t;
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono tabular-nums">
                {metric === 'ingreso' ? `$${v.toFixed(0)}` : Math.round(v)}
              </text>
            </g>
          );
        })}

        {points.map((p, i) => {
          const mmH = (getMM(p) / maxVal) * plotH;
          const airH = (getAir(p) / maxVal) * plotH;
          const x = padL + i * step + (step - barW) / 2;
          const showLabel = points.length <= 12 || i % Math.ceil(points.length / 8) === 0;
          return (
            <g
              key={p.date}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              {airH > 0 && (
                <rect
                  x={x}
                  y={padT + plotH - airH}
                  width={barW}
                  height={Math.max(1.5, airH)}
                  fill="#059669"
                  rx={1.5}
                />
              )}
              {mmH > 0 && (
                <rect
                  x={x}
                  y={padT + plotH - airH - mmH}
                  width={barW}
                  height={Math.max(1.5, mmH)}
                  fill="#0f172a"
                  rx={1.5}
                />
              )}
              {showLabel && (
                <text
                  x={x + barW / 2}
                  y={padT + plotH + 16}
                  textAnchor="middle"
                  className="fill-slate-500 text-[9px] font-mono"
                >
                  {p.label.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 5. SCATTER + REGRESIÓN LINEAL Y RESIDUOS (Modelo 2: lm())
 * ========================================================================== */
export const ScatterRegressionChart: React.FC<{
  model: LinearRegressionResult;
}> = ({ model }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (!model.available || model.points.length === 0) return null;

  const xs = model.points.map((p) => p.x);
  const ys = model.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const padXSpan = (maxX - minX) * 0.15 || 0.5;
  const x0 = minX - padXSpan;
  const x1 = maxX + padXSpan;

  const allY = [...ys, ...model.points.map((p) => p.yHat)];
  const minY = Math.min(0, ...allY);
  const maxY = Math.max(...allY) * 1.15 || 1;

  const w = 620;
  const h = 260;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const mapX = (x: number) => padL + ((x - x0) / (x1 - x0 || 1)) * plotW;
  const mapY = (y: number) => padT + plotH - ((y - minY) / (maxY - minY || 1)) * plotH;

  const lineY0 = model.intercept + model.slope * x0;
  const lineY1 = model.intercept + model.slope * x1;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Dispersión y recta de regresión: {model.predictorLabel}
        </h3>
        {hovered !== null && model.points[hovered] && (
          <span className="text-xs font-mono text-emerald-700 tabular-nums">
            {model.points[hovered].id}: obs {model.points[hovered].y.toFixed(2)}x · pred{' '}
            {model.points[hovered].yHat.toFixed(2)}x · res {model.points[hovered].residual.toFixed(2)}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const yVal = minY + (maxY - minY) * t;
          const y = mapY(yVal);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono tabular-nums">
                {yVal.toFixed(1)}x
              </text>
            </g>
          );
        })}

        {/* Regression line */}
        <line
          x1={mapX(x0)}
          y1={mapY(lineY0)}
          x2={mapX(x1)}
          y2={mapY(lineY1)}
          stroke="#059669"
          strokeWidth={2}
        />

        {/* Residual stems & points */}
        {model.points.map((pt, i) => {
          const cx = mapX(pt.x);
          const cy = mapY(pt.y);
          const cyHat = mapY(pt.yHat);
          return (
            <g
              key={pt.id}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <line x1={cx} y1={cy} x2={cx} y2={cyHat} stroke="#d97706" strokeDasharray="3 2" strokeWidth={1.3} />
              <circle
                cx={cx}
                cy={cy}
                r={hovered === i ? 6 : 4.8}
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              <text x={cx + 7} y={cy - 5} className="fill-slate-700 text-[9px] font-mono">
                {pt.id}
              </text>
              <text
                x={cx}
                y={padT + plotH + 16}
                textAnchor="middle"
                className="fill-slate-500 text-[9px] font-mono"
              >
                {pt.xLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 6. MATRIZ DE CORRELACIÓN VISUAL
 * ========================================================================== */
export const CorrelationSummaryPanel: React.FC<{ correlations: CorrelationResult[] }> = ({
  correlations,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-semibold text-slate-900">
        Análisis de correlación de Pearson (cor() en R)
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {correlations.map((c, idx) => {
          const absR = c.r !== null ? Math.abs(c.r) : 0;
          const barColor =
            c.r === null ? 'bg-slate-300' : c.r >= 0 ? 'bg-emerald-600' : 'bg-amber-600';
          return (
            <div key={idx} className="border border-slate-200 rounded-lg p-4 space-y-2 bg-slate-50/50">
              <div className="text-xs font-semibold text-slate-800">
                {c.varX} vs. {c.varY}
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                  {c.r !== null ? `r = ${c.r.toFixed(3)}` : 'N/D'}
                </span>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  n = {c.n} {c.pValue !== null ? `· p = ${c.pValue.toFixed(4)}` : ''}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, absR * 100)}%` }} />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{c.note}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. ÁRBOL DE DECISIÓN DE REGRESIÓN INTERACTIVO (Modelo 3: rpart anova, depth=1)
 * ========================================================================== */
export const RegressionTreeDiagram: React.FC<{ tree: RegressionTreeResult }> = ({ tree }) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('root');

  const findNode = (node: TreeNode, id: string): TreeNode | null => {
    if (node.id === id) return node;
    if (node.left) {
      const l = findNode(node.left, id);
      if (l) return l;
    }
    if (node.right) {
      const r = findNode(node.right, id);
      if (r) return r;
    }
    return null;
  };

  const selected = findNode(tree.root, selectedNodeId) || tree.root;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Árbol de Decisión de Regresión Interactivo (rpart · método anova · profundidad = {tree.maxDepth})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Haz clic en cualquier nodo para inspeccionar el detalle estadístico de la partición.
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-700 tabular-nums">
          R² explicada del árbol: {(tree.varianceExplainedR2 * 100).toFixed(1)}%
        </span>
      </div>

      {/* Diagrama jerárquico */}
      <div className="flex flex-col items-center space-y-4 py-2">
        {/* Nodo Raíz */}
        <button
          type="button"
          onClick={() => setSelectedNodeId(tree.root.id)}
          className={`w-full max-w-md text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            selected.id === tree.root.id
              ? 'border-emerald-600 bg-emerald-50/40'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{tree.root.label}</span>
            <span className="font-mono tabular-nums">n = {tree.root.n} (100%)</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
              Retorno medio: {tree.root.meanReturn.toFixed(2)}x
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              SSE = {tree.root.sse.toFixed(2)}
            </span>
          </div>
          {tree.splitVariable && (
            <div className="mt-2 text-xs text-emerald-800 font-medium">
              Variable de división óptima: {tree.splitVariable}
            </div>
          )}
        </button>

        {/* Conectores y Nodos Hijos */}
        {tree.root.left && tree.root.right && (
          <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {[tree.root.left, tree.root.right].map((child, idx) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedNodeId(child.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selected.id === child.id
                    ? 'border-emerald-600 bg-emerald-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div className="text-[11px] font-medium text-emerald-700">
                  Rama {idx === 0 ? 'Izquierda (Mayor retorno)' : 'Derecha (Menor retorno)'}
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-900">{child.label}</div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                    {child.meanReturn.toFixed(2)}x
                  </span>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    n = {child.n} ({child.pctSample.toFixed(1)}%)
                  </span>
                </div>
                <div className="mt-1.5 text-[11px] font-mono text-slate-500 tabular-nums">
                  Rango: {child.minReturn.toFixed(2)}x – {child.maxReturn.toFixed(2)}x · DE:{' '}
                  {child.sdReturn.toFixed(2)}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detalle del nodo seleccionado */}
      <div className="border-t border-slate-200 pt-4 grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
        <div>
          <span className="text-slate-500 block">Nodo inspeccionado</span>
          <span className="font-semibold text-slate-900">{selected.label}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Observaciones</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {selected.n} ({selected.pctSample.toFixed(1)}%)
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Retorno promedio</span>
          <span className="font-mono font-semibold text-emerald-700 tabular-nums">
            {selected.meanReturn.toFixed(2)}x
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Desv. Estándar</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {selected.sdReturn.toFixed(3)}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Suma Cuadrados Error</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {selected.sse.toFixed(3)}
          </span>
        </div>
      </div>
    </div>
  );
};
