import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Scale } from 'lucide-react';
import { PhaseFrame } from '../components/PhaseFrame';
import { DataTable, type ColumnDef } from '../components/DataTable';
import {
  BarComparisonChart,
  BoxplotChart,
  CorrelationSummaryPanel,
  HistogramChart,
  RegressionTreeDiagram,
  ScatterRegressionChart,
  TimeSeriesChart,
} from '../components/Charts';
import { buildHistogram } from '../engine/statistics';
import { R_CODE_FASE4 } from '../engine/rCodeTemplates';
import type { AppSection, ProcessedDataset, StrategyGroupMetricRow } from '../types/analytics';

interface Phase4Props {
  dataset: ProcessedDataset;
  onNavigate: (section: AppSection) => void;
}

const fmtUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const Phase4Modeling: React.FC<Phase4Props> = ({ dataset, onNavigate }) => {
  const [activeModelTab, setActiveModelTab] = useState<'modelo1' | 'modelo2' | 'modelo3' | 'comparacion'>('modelo1');
  const [selectedPredictor, setSelectedPredictor] = useState<string>('estrategia');
  const [timeGranularity, setTimeGranularity] = useState<'daily' | 'monthly'>('daily');

  const validFactValues = useMemo(
    () =>
      dataset.hotmartFiltered
        .map((r) => r.facturacionBrutaUSD)
        .filter((v): v is number => v !== null),
    [dataset]
  );

  const histBins = useMemo(() => buildHistogram(validFactValues, 8), [validFactValues]);

  const activeRegression = useMemo(
    () =>
      dataset.regressionModels.find((m) => m.predictorName === selectedPredictor) ||
      dataset.regressionModels[0],
    [dataset, selectedPredictor]
  );

  const rankingCols: ColumnDef<StrategyGroupMetricRow>[] = [
    { key: 'comb', label: 'Combinación Producto × Estrategia', sortValue: (r) => r.combinacion, render: (r) => <span className="font-semibold text-slate-900">{r.combinacion}</span> },
    { key: 'vc', label: 'Ventas', align: 'right', sortValue: (r) => r.ventasCompletas, render: (r) => r.ventasCompletas },
    { key: 'ing', label: 'Ingreso USD', align: 'right', sortValue: (r) => r.ingresoRecibidoUSD, render: (r) => fmtUSD(r.ingresoRecibidoUSD) },
    { key: 'inv', label: 'Inversión Meta USD', align: 'right', sortValue: (r) => r.inversionPublicitariaUSD, render: (r) => fmtUSD(r.inversionPublicitariaUSD) },
    {
      key: 'roas',
      label: 'Retorno Pauta',
      align: 'right',
      sortValue: (r) => r.retornoPauta ?? 0,
      render: (r) => (
        <span className="font-bold text-emerald-700">
          {r.retornoPauta !== null ? `${r.retornoPauta.toFixed(2)}x` : 'N/D'}
        </span>
      ),
    },
    { key: 'tic', label: 'Ticket Prom.', align: 'right', sortValue: (r) => r.ticketPromedioUSD ?? 0, render: (r) => fmtUSD(r.ticketPromedioUSD) },
    { key: 'cpv', label: 'Costo / Venta', align: 'right', sortValue: (r) => r.costoPorVentaUSD ?? 0, render: (r) => fmtUSD(r.costoPorVentaUSD) },
    { key: 'exc', label: 'Excedente USD', align: 'right', sortValue: (r) => r.excedenteDespuesPautaUSD, render: (r) => fmtUSD(r.excedenteDespuesPautaUSD) },
  ];

  const comparisonCriteria = [
    {
      criterio: 'Objetivo del modelo',
      m1: 'Medir y comparar el desempeño comercial observado por producto, estrategia y campaña.',
      m2: 'Estimar el efecto lineal de variables de campaña sobre el retorno estimado.',
      m3: 'Identificar reglas comerciales interpretables de partición asociadas a mayor retorno.',
    },
    {
      criterio: 'Tipo de aprendizaje',
      m1: 'Análisis descriptivo / estadístico exploratorio (no supervisado).',
      m2: 'Modelado estadístico paramétrico supervisado (OLS / lm).',
      m3: 'Machine Learning supervisado no paramétrico (CART / rpart anova).',
    },
    {
      criterio: 'Datos requeridos',
      m1: 'Registros históricos limpios de ventas e inversión publicitaria agregable.',
      m2: 'n ≥ 20–30 campañas independientes con predictores continuos no colineales (CPC, CTR, CPM).',
      m3: 'n ≥ 30–50 campañas para particionar y validar mediante poda / cross-validation.',
    },
    {
      criterio: 'Datos disponibles en Naru',
      m1: `${dataset.hotmartFiltered.length} ventas válidas Hotmart y ${dataset.metaAll.length} campañas Meta.`,
      m2: `Solo n = ${dataset.quality.metaPurchaseCount} campañas de compra; sin CPC, CTR, CPM ni Frecuencia.`,
      m3: `Solo n = ${dataset.quality.metaPurchaseCount} campañas de compra; profundidad restringida a 1 nivel.`,
    },
    {
      criterio: 'Capacidad explicativa',
      m1: 'Alta a nivel agregado: explica exactamente dónde se genera ingreso, ticket y costo.',
      m2: 'Limitada: Producto, Estrategia y Audiencia Caliente son colineales entre sí.',
      m3: 'Alta en comunicación de reglas simples, pero confunde efecto producto con estrategia.',
    },
    {
      criterio: 'Capacidad predictiva demostrada',
      m1: 'No predice fuera de muestra; describe con precisión el período histórico observado.',
      m2: 'No demostrada: con n = 6, un R² alto refleja separación de 2 grupos, no generalización.',
      m3: 'No demostrada: modelo estrictamente exploratorio sin conjunto de validación independiente.',
    },
    {
      criterio: 'Facilidad de interpretación',
      m1: 'Inmediata para gerencia y academia.',
      m2: 'Media-Alta (coeficientes y valores p), pero exige cautela contra circularidad.',
      m3: 'Muy alta (reglas SI-ENTONCES visuales).',
    },
    {
      criterio: 'Riesgo de sobreajuste',
      m1: 'Nulo (describe directamente los hechos observados sin ajustar parámetros predictivos).',
      m2: 'Alto si se agregan múltiples predictores con n = 6 grados de libertad limitados.',
      m3: 'Muy alto si se permitiera profundidad > 1 con 6 observaciones.',
    },
    {
      criterio: 'Aplicabilidad empresarial actual',
      m1: 'Directa: permite reasignar presupuesto y diagnosticar campañas de bajo retorno hoy.',
      m2: 'Complementaria/exploratoria; útil como marco para futuras mediciones de Meta Ads.',
      m3: 'Exploratoria; resume en una regla visual la brecha entre ambos productos.',
    },
    {
      criterio: 'Responde la pregunta de negocio',
      m1: 'Sí, directamente con ingresos reales observados en Hotmart e inversión Meta.',
      m2: 'Parcialmente, usando un retorno estimado y sujeto a colinealidad.',
      m3: 'Parcialmente, mediante una única partición exploratoria sobre retorno estimado.',
    },
    {
      criterio: 'Limitaciones principales',
      m1: 'No aísla causalmente producto vs. estrategia ni estima elasticidad marginal.',
      m2: 'Muestra pequeña (n = 6), ausencia de métricas de anuncio y riesgo de lectura causal.',
      m3: 'Muestra pequeña (n = 6), variable objetivo estimada y un solo corte posible.',
    },
    {
      criterio: 'Recomendación final',
      m1: 'MODELO RECOMENDADO ACTUAL: base principal para la decisión comercial y sustentación.',
      m2: 'Uso exploratorio hoy; candidato futuro con n ≥ 30 campañas y variables de puja.',
      m3: 'Uso exploratorio hoy; candidato futuro para segmentación no lineal con mayor historial.',
    },
  ];

  return (
    <PhaseFrame
      phaseNumber={4}
      title="Modelado (Modeling) — Evaluación de los Tres Enfoques"
      subtitle="Sección principal de análisis: ejecución y contraste riguroso entre Análisis Descriptivo (Modelo 1), Regresión Lineal lm() (Modelo 2) y Árbol de Decisión rpart() (Modelo 3)."
      conceptualExplanation="En CRISP-DM el modelado no consiste en aplicar algoritmos complejos por defecto, sino en evaluar técnicas acordes con la naturaleza y el volumen real de los datos disponibles."
      objective="Comparar exclusivamente los tres modelos definidos en el documento académico para responder la pregunta de rentabilidad sin caer en sobreajuste ni circularidad matemática."
      activities={[
        'Ejecución del Modelo 1: estadística descriptiva, ranking de retorno, ticket promedio, costo por venta, series temporales y correlación.',
        'Ejecución del Modelo 2: regresión lineal simple lm() sobre el retorno estimado de las 6 campañas de compra, bloqueando variables circulares.',
        'Ejecución del Modelo 3: árbol de regresión exploratorio rpart(method="anova") limitado a profundidad 1.',
        'Evaluación comparativa de los tres modelos bajo 12 criterios técnicos y empresariales.',
      ]}
      rCode={R_CODE_FASE4}
      rCodeNote="Nota académica: El Modelo 1 proviene del script de clase (03KPI's - Descriptivados.R). Los modelos lm() y rpart() proceden del diseño del documento CRISP-DM."
      businessInterpretation="Los tres enfoques coinciden en señalar una amplia superioridad observada en Mujer Metabólica × Lanzamiento frente a Recetas AirFryer × Evergreen, pero solo el Análisis Descriptivo se apoya en ingresos reales observados sin depender de estimaciones muestrales con n = 6."
      phaseConclusion="El Modelo 1 (Análisis Descriptivo Multinivel) es el método más apropiado para la base actual. Un R² elevado en lm() o rpart() con 6 campañas refleja la separación entre los 2 grupos de producto y no capacidad predictiva generalizable."
      prevSection={{ id: 'fase3', label: 'Fase 3: Preparación de Datos' }}
      nextSection={{ id: 'fase5', label: 'Fase 5: Evaluación' }}
      iterativeReturnNote={{
        target: 'fase3',
        label: 'Ajustar filtros en Fase 3',
        reason: 'Modificar el escenario de atribución o el estado Hotmart en Fase 3 recalcula todos los modelos.',
      }}
      onNavigate={onNavigate}
    >
      {/* Selector Principal de Modelos */}
      <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-200/80 rounded-xl w-fit">
        {[
          { id: 'modelo1' as const, label: 'Modelo 1 · Análisis Descriptivo' },
          { id: 'modelo2' as const, label: 'Modelo 2 · Regresión Lineal (lm)' },
          { id: 'modelo3' as const, label: 'Modelo 3 · Árbol de Regresión (rpart)' },
          { id: 'comparacion' as const, label: 'Comparación y Selección del Mejor Modelo' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveModelTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeModelTab === tab.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* =====================================================================
          MODELO 1: ANÁLISIS DESCRIPTIVO
         ===================================================================== */}
      {activeModelTab === 'modelo1' && (
        <div className="space-y-6">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <strong>Modelo 1 — Análisis Descriptivo (Enfoque del script de clase):</strong> Identifica cuál combinación de producto y estrategia presenta el mayor retorno publicitario observado directamente en los datos reales sin supuestos paramétricos.
            </div>
          </div>

          {/* Ranking de Retorno Publicitario */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Ranking comparativo de retorno publicitario (Nivel 2)
            </h3>
            <DataTable data={dataset.nivel2Estrategias} columns={rankingCols} pageSize={10} />
          </div>

          {/* Gráficos de Barras: Ingreso vs Inversión y Ticket vs CPV */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BarComparisonChart
              title="Ingreso recibido USD por combinación estratégica"
              unitPrefix="$"
              data={dataset.nivel2Estrategias.map((s) => ({
                label: s.estrategia === 'Lanzamiento' ? 'Mujer Metabólica × Lanz.' : 'AirFryer × Evergreen',
                value: s.ingresoRecibidoUSD,
                color: s.estrategia === 'Lanzamiento' ? '#059669' : '#0f172a',
                hint: `Inv. ${fmtUSD(s.inversionPublicitariaUSD)}`,
              }))}
            />
            <BarComparisonChart
              title="Ticket promedio vs. Costo por venta (USD) — Nivel 2"
              unitPrefix="$"
              data={dataset.nivel2Estrategias.flatMap((s) => {
                const short = s.estrategia === 'Lanzamiento' ? 'MM Lanz.' : 'AirFryer';
                return [
                  {
                    label: `${short} Ticket`,
                    value: s.ticketPromedioUSD ?? 0,
                    color: '#059669',
                    hint: 'Ingreso / Venta',
                  },
                  {
                    label: `${short} CPV`,
                    value: s.costoPorVentaUSD ?? 0,
                    color: '#d97706',
                    hint: 'Pauta / Venta',
                  },
                ];
              })}
            />
          </div>

          {/* Serie Temporal con selector Diario / Mensual */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Análisis temporal de las ventas</h3>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTimeGranularity('daily')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    timeGranularity === 'daily' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Serie diaria
                </button>
                <button
                  type="button"
                  onClick={() => setTimeGranularity('monthly')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    timeGranularity === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Serie mensual
                </button>
              </div>
            </div>
            <TimeSeriesChart
              points={timeGranularity === 'daily' ? dataset.dailySeries : dataset.monthlySeries}
              title={
                timeGranularity === 'daily'
                  ? 'Cantidad de ventas completas por día'
                  : 'Cantidad de ventas completas por mes'
              }
              metric="ventas"
            />
          </div>

          {/* Histograma y Boxplot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HistogramChart
              bins={histBins}
              title="Histograma de Facturación bruta USD (ventas válidas)"
              q05={dataset.numericSummaries[0]?.q05}
              q95={dataset.numericSummaries[0]?.q95}
            />
            <BoxplotChart
              title="Boxplot comparativo por grupo de producto"
              summaries={dataset.numericSummaries.filter((s) =>
                s.variable.startsWith('Facturación bruta USD')
              )}
            />
          </div>

          {/* Análisis de Correlación */}
          <CorrelationSummaryPanel correlations={dataset.correlations} />
        </div>
      )}

      {/* =====================================================================
          MODELO 2: REGRESIÓN LINEAL SIMPLE (lm)
         ===================================================================== */}
      {activeModelTab === 'modelo2' && (
        <div className="space-y-6">
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-1.5 text-xs text-amber-950">
            <div className="font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Advertencia metodológica sobre Retorno Estimado y tamaño muestral (n = {dataset.quality.metaPurchaseCount})</span>
            </div>
            <p className="leading-relaxed">
              Dado que Hotmart carece de atribución UTM por campaña, la variable dependiente es un{' '}
              <strong>Retorno Estimado</strong> = <code className="font-mono">(Compras Meta × Ticket promedio del producto) / Inversión</code>{' '}
              (identificado expresamente como <strong>estimación</strong> y no ingreso real atribuido). Con solo 6 campañas de compra, los modelos se limitan a <strong>regresiones lineales simples</strong> (1 predictor) y se bloquean predictores circulares (ticket, costo por venta o componentes directos del retorno).
            </p>
          </div>

          {/* Selector de Variable Predictora Candidata */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Selección de variable independiente candidata — lm(Retorno_estimado ~ X)
              </h3>
              <span className="text-xs text-slate-500">
                Producto y Estrategia son colineales (1:1); no se incluyen juntos.
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {dataset.regressionModels.map((m) => (
                <button
                  key={m.predictorName}
                  type="button"
                  onClick={() => setSelectedPredictor(m.predictorName)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    selectedPredictor === m.predictorName
                      ? 'bg-slate-900 text-white border-slate-900'
                      : m.available
                      ? 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                      : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/70'
                  }`}
                >
                  {m.predictorName === 'estrategia'
                    ? 'Estrategia / Producto'
                    : m.predictorName === 'temperatura'
                    ? 'Temperatura audiencia'
                    : m.predictorName === 'inversion'
                    ? 'Inversión Meta USD'
                    : `${m.predictorName.toUpperCase()} (No disp.)`}
                </button>
              ))}
            </div>

            {!activeRegression.available ? (
              <div className="p-5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                <div className="font-semibold text-slate-900">
                  Variable no disponible en la base actual: {activeRegression.predictorLabel}
                </div>
                <p>{activeRegression.reasonIfUnavailable}</p>
                <p className="text-slate-500">
                  Criterio de calidad: no se fabrican valores sintéticos para CPC, CTR, CPM ni Frecuencia. Si cargas un archivo enriquecido de Meta Ads con estas columnas, el modelo se calculará automáticamente.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Ecuación y Estadísticos de Ajuste */}
                <div className="p-4 rounded-lg bg-slate-900 text-white font-mono text-xs flex flex-wrap items-center justify-between gap-3">
                  <span>{activeRegression.equation}</span>
                  <span className="text-emerald-400">n = {activeRegression.n} campañas de compra</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Intercepto (β₀)</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {activeRegression.intercept.toFixed(3)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Pendiente (β₁)</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {activeRegression.slope.toFixed(4)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">R²</div>
                    <div className="text-base font-bold font-mono tabular-nums text-emerald-700">
                      {(activeRegression.r2 * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">R² ajustado</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {activeRegression.adjustedR2 !== null
                        ? `${(activeRegression.adjustedR2 * 100).toFixed(1)}%`
                        : 'N/D'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Valor p (β₁)</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {activeRegression.pValueSlope !== null
                        ? activeRegression.pValueSlope.toFixed(4)
                        : 'N/D'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Error Est. Res.</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {activeRegression.residualStdError !== null
                        ? activeRegression.residualStdError.toFixed(3)
                        : 'N/D'}
                    </div>
                  </div>
                </div>

                <ScatterRegressionChart model={activeRegression} />

                {/* Tabla de Residuos */}
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <th className="p-2.5 text-left">Campaña</th>
                        <th className="p-2.5 text-left">Predictor (X)</th>
                        <th className="p-2.5 text-right">Retorno Estimado (Y)</th>
                        <th className="p-2.5 text-right">Valor Ajustado (Ŷ)</th>
                        <th className="p-2.5 text-right">Residuo (Y − Ŷ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeRegression.points.map((pt) => (
                        <tr key={pt.id}>
                          <td className="p-2.5 font-mono font-semibold">{pt.id}</td>
                          <td className="p-2.5">{pt.xLabel}</td>
                          <td className="p-2.5 text-right font-mono tabular-nums">{pt.y.toFixed(2)}x</td>
                          <td className="p-2.5 text-right font-mono tabular-nums">{pt.yHat.toFixed(2)}x</td>
                          <td className="p-2.5 text-right font-mono tabular-nums">
                            {pt.residual >= 0 ? `+${pt.residual.toFixed(2)}` : pt.residual.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  <strong>Interpretación del modelo:</strong> {activeRegression.interpretation}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODELO 3: ÁRBOL DE DECISIÓN DE REGRESIÓN (rpart)
         ===================================================================== */}
      {activeModelTab === 'modelo3' && (
        <div className="space-y-6">
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-950">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Modelo exploratorio (no predictivo validado):</strong> {dataset.regressionTree.disclaimer}
            </div>
          </div>

          <RegressionTreeDiagram tree={dataset.regressionTree} />

          {/* Importancia de variables y Reglas de Negocio */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Reducción de varianza (SSE) e importancia de predictores
              </h3>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2 text-left">Variable predictora</th>
                    <th className="py-2 text-right">Reducción SSE</th>
                    <th className="py-2 text-right">Importancia relativa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataset.regressionTree.variableImportance.map((vi) => (
                    <tr key={vi.variable}>
                      <td className="py-2 font-medium text-slate-900">{vi.variable}</td>
                      <td className="py-2 text-right font-mono tabular-nums">{vi.sseReduction.toFixed(3)}</td>
                      <td className="py-2 text-right font-mono tabular-nums text-emerald-700">
                        {vi.importancePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-slate-500">
                Nota: Estrategia/Producto y Audiencia Caliente producen la misma reducción de SSE porque las 2 campañas de Mujer Metabólica corresponden simultáneamente a audiencia caliente y estrategia Lanzamiento.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Reglas comerciales extraídas (profundidad = 1)
              </h3>
              <div className="space-y-3">
                {dataset.regressionTree.rules.map((r, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div className="font-semibold text-slate-900 flex items-center justify-between">
                      <span>{r.rule}</span>
                      <span className="font-mono text-emerald-700 tabular-nums">
                        {r.meanReturn.toFixed(2)}x (n={r.n})
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{r.interpretation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          COMPARACIÓN Y SELECCIÓN DEL MEJOR MODELO
         ===================================================================== */}
      {activeModelTab === 'comparacion' && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Scale className="w-4 h-4" />
              <span>Veredicto metodológico de selección de modelo</span>
            </div>
            <h3 className="text-lg font-bold">
              Modelo seleccionado para la base actual: Modelo 1 — Análisis Descriptivo Multinivel
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Aunque la Regresión Lineal (lm) y el Árbol de Regresión (rpart) muestran un R² elevado cuando dividen los dos productos, <strong>no se selecciona un modelo únicamente por tener un R² alto</strong>: con solo 6 campañas de compra, colinealidad perfecta entre producto y estrategia, y ausencia de métricas de puja (CPC, CTR, CPM), los modelos supervisados funcionan únicamente como exploración preliminar. El Análisis Descriptivo es el único método que responde la pregunta con ingresos reales observados y cero sobreajuste.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-800">
                    <th className="p-3.5 font-semibold w-48">Criterio de comparación</th>
                    <th className="p-3.5 font-semibold bg-emerald-50/60 text-emerald-950">
                      Modelo 1: Análisis Descriptivo (Recomendado)
                    </th>
                    <th className="p-3.5 font-semibold">Modelo 2: Regresión Lineal (lm)</th>
                    <th className="p-3.5 font-semibold">Modelo 3: Árbol de Regresión (rpart)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {comparisonCriteria.map((row) => (
                    <tr key={row.criterio} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-semibold text-slate-900 align-top">{row.criterio}</td>
                      <td className="p-3.5 bg-emerald-50/25 align-top leading-relaxed">{row.m1}</td>
                      <td className="p-3.5 align-top leading-relaxed">{row.m2}</td>
                      <td className="p-3.5 align-top leading-relaxed">{row.m3}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PhaseFrame>
  );
};
