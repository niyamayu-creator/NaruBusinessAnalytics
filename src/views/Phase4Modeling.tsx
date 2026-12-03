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

  const purchaseCampaigns = useMemo(
    () =>
      dataset.nivel3Campanas
        .filter((c) => c.tipoCampana === 'Compra')
        .sort((a, b) => (b.retornoEstimado ?? 0) - (a.retornoEstimado ?? 0)),
    [dataset]
  );

  const mmStrat = dataset.nivel2Estrategias.find(
    (s) => s.estrategia === 'Lanzamiento' && s.escenarioEtiqueta !== 'Pendiente atribución UTM'
  );
  const airStrat = dataset.nivel2Estrategias.find((s) => s.estrategia === 'Evergreen');

  const evaluatedTechniques = [
    {
      tecnica: 'Análisis descriptivo',
      familia: 'Exploratoria',
      aporte: 'Ordena y responde directamente cuál combinación producto × estrategia gana.',
      decision: 'Adoptada',
    },
    {
      tecnica: 'Regresión lineal / múltiple',
      familia: 'Supervisada paramétrica',
      aporte: 'Cuantifica cuánto pesa cada factor (estrategia, audiencia, inversión) sobre el retorno.',
      decision: 'Adoptada',
    },
    {
      tecnica: 'Árbol de decisión (regresión)',
      familia: 'Supervisada por reglas',
      aporte: 'Traduce el patrón dominante a una regla accionable «si… entonces…».',
      decision: 'Adoptada',
    },
    {
      tecnica: 'Clustering',
      familia: 'No supervisada',
      aporte: 'Agruparía campañas por perfil (audiencia, CPC, frecuencia), pero no mide ni ordena rentabilidad; con n = 8 los grupos son inestables.',
      decision: 'Alternativa (descartada hoy)',
    },
    {
      tecnica: 'Regresión logística',
      familia: 'Clasificación',
      aporte: 'Predice categoría binaria (rentable ≥ 1 / no rentable) y exige binarizar el retorno perdiendo información de magnitud.',
      decision: 'Alternativa (descartada hoy)',
    },
  ];

  const comparisonCriteria = [
    {
      criterio: 'Objetivo del modelo',
      m1: 'Medir y ordenar el retorno de la pauta observado por combinación y campaña.',
      m2: 'Cuantificar cuánto pesa cada factor sobre el retorno estimado por campaña.',
      m3: 'Traducir el patrón dominante a una regla visual «si… entonces…» (profundidad 1).',
    },
    {
      criterio: 'Tipo de aprendizaje',
      m1: 'Exploratorio descriptivo (basado en 03KPI\'s - Descriptivados.R).',
      m2: 'Supervisado paramétrico (OLS / lm).',
      m3: 'Supervisado no paramétrico por reglas (CART / rpart method="anova").',
    },
    {
      criterio: 'Datos requeridos',
      m1: 'Registros históricos limpios de ventas «Completo» e inversión publicitaria.',
      m2: 'Al menos 10 campañas por variable explicativa y > 2 combinaciones para confirmar coeficientes.',
      m3: 'Múltiples combinaciones y ≥ 10 campañas por predictor para validar mediante poda / prueba.',
    },
    {
      criterio: 'Datos disponibles en Naru',
      m1: `${dataset.hotmartFiltered.length} ventas válidas Hotmart y ${dataset.metaAll.length} campañas Meta.`,
      m2: `Solo n = ${dataset.quality.metaPurchaseCount} campañas de compra; en BD Unificada.csv faltan CPC/CTR/CPM/Frecuencia.`,
      m3: `Solo n = ${dataset.quality.metaPurchaseCount} campañas de compra; profundidad podada a 1 nivel.`,
    },
    {
      criterio: 'Capacidad explicativa',
      m1: 'Alta: descompone el retorno en ticket promedio (4.2x mayor) y costo por venta ($2.62 vs $4.39).',
      m2: 'Señala la dirección (estrategia R² = 0.89), pero confunde estrategia con producto y ticket.',
      m3: 'Explica el 89% de la varianza muestral (SSE 13.45 → 1.48) en un único corte por estrategia.',
    },
    {
      criterio: 'Métricas confirmatorias (datos de prueba)',
      m1: 'No aplica partición predictiva; describe con precisión censal el ciclo observado.',
      m2: '— (pendientes hasta contar con más campañas y ciclos para validación cruzada).',
      m3: '— (ilustración de regla exploratoria; no modelo entrenado fuera de muestra).',
    },
    {
      criterio: 'Facilidad de interpretación',
      m1: 'Inmediata para gerencia y academia.',
      m2: 'Media-Alta (coeficientes y R²), exigiendo cautela anti-circularidad.',
      m3: 'Muy alta (regla única visual).',
    },
    {
      criterio: 'Riesgo de sobreajuste',
      m1: 'Nulo (describe directamente los hechos observados).',
      m2: 'Alto si se ejecuta múltiple completa con n = 6 (en el documento, CPC + frecuencia da R² ajustado = -0.55).',
      m3: 'Muy alto si se permitiera profundidad > 1 con 6 observaciones.',
    },
    {
      criterio: 'Aplicabilidad empresarial actual',
      m1: 'Directa: responde la pregunta de negocio y orienta el presupuesto del próximo ciclo.',
      m2: 'Exploratoria: demuestra que las métricas de puja (CPC, frecuencia, CTR, CPM) no explican la brecha.',
      m3: 'Exploratoria: sintetiza la brecha (4.04x vs 1.04x promedio por campaña) en una regla simple.',
    },
    {
      criterio: 'Limitaciones principales',
      m1: 'Solo 2 combinaciones observadas; estrategia inferida y atribución sin UTM.',
      m2: 'n = 6, colinealidad estrategia-producto-ticket y ausencia de CPC/CTR/CPM en CSV unificado.',
      m3: 'n = 6, variable objetivo estimada y un solo corte posible.',
    },
    {
      criterio: 'Recomendación final',
      m1: 'MODELO PRINCIPAL ADOPTADO: responde la pregunta de negocio en este ciclo.',
      m2: 'ADOPTADO EXPLORATORIO: re-ejecutar con > 2 combinaciones y ≥ 10 campañas/predictor.',
      m3: 'ADOPTADO EXPLORATORIO: útil como regla visual hasta acumular más ciclos.',
    },
  ];

  return (
    <PhaseFrame
      phaseNumber={4}
      title="Modelado (Modeling) — Tres Modelos sobre Dos Niveles de Análisis"
      subtitle="Integración del enfoque descriptivo de clase y los modelos exploratorios del proyecto: Análisis Descriptivo (Modelo 1), Regresión Lineal lm() (Modelo 2) y Árbol de Decisión rpart() (Modelo 3)."
      conceptualExplanation="La pregunta de negocio se aborda con tres modelos de familias distintas aplicados sobre dos niveles: el nivel de negocio (Tabla 11, 2 combinaciones) y el nivel modelable de campaña (Tabla 13, n = 6 campañas de compra). Ninguno reemplaza la decisión descriptiva: la explican desde ángulos complementarios."
      objective="Identificar la combinación ganadora, demostrar por qué el costo por compra en campaña no explica la rentabilidad, evaluar las 5 técnicas (3 adoptadas y 2 alternativas) y dejar métricas confirmatorias en «—» hasta contar con más ciclos."
      activities={[
        '4.3 Hallazgo exploratorio: comparación del costo por compra entre campañas y descomposición Retorno = Ticket ÷ Costo por venta (Tabla 14).',
        '4.4 & 4.8 Selección de técnicas (Tabla 15): 3 adoptadas (Descriptivo, Regresión, Árbol) y 2 alternativas evaluadas (Clustering, Regresión logística).',
        '4.5 Modelo 1: Análisis descriptivo multinivel y retorno estimado por campaña de compra (Tabla 16).',
        '4.6 Modelo 2: Regresión lineal exploratoria lm() sobre retorno estimado con n = 6 y contraste frente a Tabla 17 del informe enriquecido.',
        '4.7 Modelo 3: Árbol de regresión rpart(method="anova", maxdepth=1) y regla accionable resultante.',
      ]}
      rCode={R_CODE_FASE4}
      rCodeNote="Nota académica: El Modelo 1 proviene del script de clase (03KPI's - Descriptivados.R). Los modelos lm() y rpart() proceden del diseño del documento CRISP-DM; las métricas confirmatorias quedan en «—» por tamaño muestral."
      businessInterpretation="Los tres modelos coinciden en la misma señal: la ventaja del lanzamiento (9.34 vs. 1.33) no proviene de comprar clics o compras directas más baratas en Meta ($5.06–$7.56 vs. $4.69–$8.42), sino de multiplicar un ticket 4.2 veces mayor ($24.48 vs. $5.81) con un embudo de 2,952 leads baratos ($0.20–$0.25) que reduce el costo por venta global a $2.62 USD."
      phaseConclusion="El Modelo 1 (Análisis Descriptivo Multinivel) responde la pregunta de negocio para este ciclo. La regresión y el árbol actúan como modelos exploratorios confirmando que la estrategia/producto domina la varianza muestral (89%) y las métricas de puja no la explican; la validación con datos de prueba queda en «—»."
      prevSection={{ id: 'fase3', label: 'Fase 3: Preparación de Datos' }}
      nextSection={{ id: 'fase5', label: 'Fase 5: Evaluación' }}
      iterativeReturnNote={{
        target: 'fase3',
        label: 'Ajustar filtros en Fase 3',
        reason: 'Modificar el escenario de atribución o el estado Hotmart en Fase 3 recalcula todos los modelos.',
      }}
      onNavigate={onNavigate}
    >
      {/* 4.3 Hallazgo Exploratorio + 4.4 Selección de Técnicas (Tablas 14 y 15) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              4.3 Hallazgo exploratorio: el costo por compra no explica la rentabilidad
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              En las 6 campañas de compra, el costo por compra se solapa entre Lanzamiento ($5.06–$7.56; prom. $6.31) y Evergreen ($4.69–$8.42; prom. $5.88). La brecha de retorno (9.34x vs. 1.33x) proviene de descomponer{' '}
              <code className="font-mono text-slate-900">retorno = ticket promedio ÷ costo por venta</code>:
            </p>
          </div>

          <BarComparisonChart
            title="Costo por compra Meta por campaña (USD) — rango solapado"
            unitPrefix="$"
            data={purchaseCampaigns
              .slice()
              .sort((a, b) => (b.costoPorCompraMetaUSD ?? 0) - (a.costoPorCompraMetaUSD ?? 0))
              .map((c) => ({
                label: c.idUnico,
                value: c.costoPorCompraMetaUSD ?? 0,
                color: c.estrategia === 'Lanzamiento' ? '#059669' : '#d97706',
                hint: `${c.estrategia}`,
              }))}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2 text-left">Tabla 14 · Producto</th>
                  <th className="p-2 text-right">Ticket (USD)</th>
                  <th className="p-2 text-right">Costo/venta (USD)</th>
                  <th className="p-2 text-right">Retorno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Mujer Metabólica (Grupo Lanz.)</td>
                  <td className="p-2 text-right font-mono tabular-nums">{fmtUSD(mmStrat?.ticketPromedioUSD ?? null)}</td>
                  <td className="p-2 text-right font-mono tabular-nums">{fmtUSD(mmStrat?.costoPorVentaUSD ?? null)}</td>
                  <td className="p-2 text-right font-mono tabular-nums font-bold text-emerald-700">
                    {mmStrat?.retornoPauta ? `${mmStrat.retornoPauta.toFixed(2)}x` : 'N/D'}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Recetas AirFryer (Evergreen)</td>
                  <td className="p-2 text-right font-mono tabular-nums">{fmtUSD(airStrat?.ticketPromedioUSD ?? null)}</td>
                  <td className="p-2 text-right font-mono tabular-nums">{fmtUSD(airStrat?.costoPorVentaUSD ?? null)}</td>
                  <td className="p-2 text-right font-mono tabular-nums font-bold text-slate-900">
                    {airStrat?.retornoPauta ? `${airStrat.retornoPauta.toFixed(2)}x` : 'N/D'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Dos fuerzas explican la ventaja: (1) ticket 4.2x mayor ($24.48 vs. $5.81) y (2) costo por venta global ($2.62) menor al costo por compra directo en campaña ($6.31) gracias al embudo de 2,952 leads ($0.20–$0.25/lead) que genera 289 ventas frente a 18 atribuidas directo por Meta.{' '}
            <span className="font-mono font-semibold text-amber-800">[POR VALIDAR]</span>
          </p>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            4.4 & 4.8 Técnicas evaluadas: tres adoptadas y dos alternativas (Tabla 15)
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Todas las técnicas adoptadas apuntan al mismo objetivo continuo (retorno de la pauta). Clustering y Regresión logística se documentan como alternativas no adoptadas en este ciclo:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2 text-left">Técnica</th>
                  <th className="p-2 text-left">Familia</th>
                  <th className="p-2 text-left">Qué aporta / por qué se descarta</th>
                  <th className="p-2 text-left">Decisión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {evaluatedTechniques.map((t) => (
                  <tr key={t.tecnica}>
                    <td className="p-2 font-semibold text-slate-900 align-top">{t.tecnica}</td>
                    <td className="p-2 align-top">{t.familia}</td>
                    <td className="p-2 align-top leading-relaxed">{t.aporte}</td>
                    <td className={`p-2 align-top font-semibold whitespace-nowrap ${t.decision === 'Adoptada' ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {t.decision}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            <strong>4.9 Lectura conjunta y métricas confirmatorias:</strong> con 6 campañas de compra, los modelos supervisados exploran y explican este ciclo, pero sus métricas confirmatorias (validación cruzada y error en prueba) quedan en <strong className="font-mono text-slate-900">«—»</strong> hasta acumular más campañas.
          </div>
        </div>
      </section>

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
              <strong>Modelo 1 — Análisis Descriptivo (responde la pregunta de este ciclo):</strong> Ordena el ranking de retorno de la pauta sobre ingresos reales (Nivel 2) y confirma la brecha a nivel de campaña directa (Tabla 16).
            </div>
          </div>

          {/* Ranking de Retorno Publicitario */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Ranking comparativo de retorno publicitario (Nivel 2 — Tabla 11)
            </h3>
            <DataTable data={dataset.nivel2Estrategias} columns={rankingCols} pageSize={10} />
          </div>

          {/* Tabla 16: Retorno estimado por campaña (atribución directa de compras) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                4.5 Retorno estimado por campaña de compra (Tabla 16 — atribución directa Meta)
              </h3>
              <span className="font-mono text-[11px] font-semibold text-amber-800">
                [SUPUESTO: Compras Meta × Ticket del producto ÷ Inversión]
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="p-2.5 text-left">ID / Campaña</th>
                    <th className="p-2.5 text-left">Estrategia</th>
                    <th className="p-2.5 text-right">Inversión (USD)</th>
                    <th className="p-2.5 text-right">Compras Meta</th>
                    <th className="p-2.5 text-right">Costo/compra</th>
                    <th className="p-2.5 text-right">Retorno Estimado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchaseCampaigns.map((c) => (
                    <tr key={c.idUnico}>
                      <td className="p-2.5">
                        <span className="font-mono font-semibold text-slate-900">{c.idUnico}</span>{' '}
                        <span className="text-slate-500">· {c.campana}</span>
                      </td>
                      <td className="p-2.5">{c.estrategia}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{fmtUSD(c.inversionUSD)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{c.comprasMeta ?? '—'}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{fmtUSD(c.costoPorCompraMetaUSD)}</td>
                      <td className={`p-2.5 text-right font-mono tabular-nums font-bold ${c.alertaBajoRetorno ? 'text-red-700' : 'text-emerald-700'}`}>
                        {c.retornoEstimado !== null ? `${c.retornoEstimado.toFixed(2)}x` : 'N/D'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Nota del documento: el retorno directo de campaña en lanzamiento (3.24x–4.84x) es menor que el retorno del producto (9.34x), porque aquí solo cuentan las 18 compras atribuidas directo por Meta y no el embudo de leads (que explica la mayoría de las 289 ventas). Asimismo, el «CPC de enlace» (0.148–0.182 USD en informes Meta originales) difiere del «CPC (todos)» (0.065–0.072 USD) y no es comparable directamente con este último.
            </p>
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
              <span>Modelo 2 exploratorio sobre Retorno Estimado (n = {dataset.quality.metaPurchaseCount}; validación fuera de muestra = «—»)</span>
            </div>
            <p className="leading-relaxed">
              Con seis campañas de compra se ejecutan regresiones exploratorias simples (no una múltiple completa con todas las variables, que sobreajustaría con n = 6). Se bloquean predictores circulares (ticket y costo por venta). El efecto de la estrategia queda confundido con el producto y el ticket, por lo que señala dirección, no magnitudes definitivas.{' '}
              <span className="font-mono font-semibold">[POR VALIDAR]</span>
            </p>
          </div>

          {/* Referencia Tabla 17 del PDF (Informe Meta Enriquecido vs Base Unificada CSV) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                4.6 Contraste con Tabla 17 del documento CRISP-DM (regresiones exploratorias n = 6)
              </h3>
              <span className="font-mono text-[11px] font-semibold text-amber-800">
                [DATO NO DISPONIBLE en BD Unificada.csv: CPC enlace / Frecuencia / CTR / CPM]
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="p-2.5 text-left">Especificación (Doc. PDF)</th>
                    <th className="p-2.5 text-right">Coef. (Doc.)</th>
                    <th className="p-2.5 text-right">R² (Doc.)</th>
                    <th className="p-2.5 text-left">Lectura en documento y disponibilidad en CSV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  <tr>
                    <td className="p-2.5 font-mono text-slate-900">retorno ~ estrategia</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">+3.00</td>
                    <td className="p-2.5 text-right font-mono tabular-nums font-semibold text-emerald-700">0.89</td>
                    <td className="p-2.5">Calculado en vivo abajo (R² ajustado = 0.86); el lanzamiento suma ~3 puntos de retorno.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-mono text-slate-900">retorno ~ CPC enlace</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">+14.39</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">0.02</td>
                    <td className="p-2.5">El CPC no explica el retorno (0.15–0.18 USD en ambos productos). Columna ausente en CSV unificado.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-mono text-slate-900">retorno ~ frecuencia</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">+0.37</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">0.05</td>
                    <td className="p-2.5">La frecuencia casi no explica el retorno (CTR: R² = 0.05; CPM: R² = 0.02). Columna ausente en CSV unificado.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-mono text-slate-900">retorno ~ CPC enlace + frecuencia</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">+16.18 ; +0.39</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">0.07</td>
                    <td className="p-2.5">Juntas tampoco lo explican (R² ajustado = −0.55), confirmando que las métricas de campaña no explican la brecha.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Selector de Variable Predictora Candidata (Cálculo en vivo) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Cálculo OLS en vivo sobre la base cargada — lm(Retorno_estimado ~ X)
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
                  Criterio de calidad: no se fabrican valores sintéticos para CPC, CTR, CPM ni Frecuencia. Si cargas un archivo enriquecido de Meta Ads con estas columnas, el cálculo OLS en vivo se activará automáticamente.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Ecuación y Estadísticos de Ajuste */}
                <div className="p-4 rounded-lg bg-slate-900 text-white font-mono text-xs flex flex-wrap items-center justify-between gap-3">
                  <span>{activeRegression.equation}</span>
                  <span className="text-emerald-400">n = {activeRegression.n} campañas de compra · Validación prueba: —</span>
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
              <strong>4.7 Árbol de decisión (profundidad = 1, ilustración de regla):</strong> {dataset.regressionTree.disclaimer}{' '}
              Según el documento CRISP-DM, el corte por estrategia explica el 89% de la variación del retorno (suma de cuadrados{' '}
              <span className="font-mono">{dataset.regressionTree.sseRoot.toFixed(2)} → {dataset.regressionTree.sseSplit.toFixed(2)}</span>), mientras ningún corte por CPC de enlace, frecuencia, CTR o CPM supera el 31%.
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
              <span>4.9 Lectura conjunta y veredicto de selección</span>
            </div>
            <h3 className="text-lg font-bold">
              Modelo que responde este ciclo: Modelo 1 — Análisis Descriptivo Multinivel
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Los tres modelos adoptados coinciden en la misma señal: la combinación de lanzamiento, apoyada en un ticket 4.2x mayor y en el embudo de leads, domina el retorno; mientras las métricas de costo de campaña no explican la brecha. El Análisis Descriptivo ordena y responde la pregunta con ingresos reales observados; la Regresión Lineal y el Árbol explican la dirección y regla de separación, dejando sus métricas confirmatorias en <strong>«—»</strong> hasta acumular más campañas.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-800">
                    <th className="p-3.5 font-semibold w-48">Criterio de comparación</th>
                    <th className="p-3.5 font-semibold bg-emerald-50/60 text-emerald-950">
                      Modelo 1: Análisis Descriptivo (Principal)
                    </th>
                    <th className="p-3.5 font-semibold">Modelo 2: Regresión Lineal (Exploratorio)</th>
                    <th className="p-3.5 font-semibold">Modelo 3: Árbol de Decisión (Exploratorio)</th>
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
