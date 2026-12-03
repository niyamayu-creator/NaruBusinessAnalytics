import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Filter,
  HelpCircle,
  Info,
  RotateCcw,
} from 'lucide-react';
import { BarComparisonChart, TimeSeriesChart } from '../components/Charts';
import type { AppSection, ProcessedDataset, TimeSeriesPoint } from '../types/analytics';

interface ExecutiveDashboardProps {
  dataset: ProcessedDataset;
  onNavigate: (section: AppSection) => void;
}

const formatUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  dataset,
  onNavigate,
}) => {
  const [strategyFilter, setStrategyFilter] = useState<'all' | 'Lanzamiento' | 'Evergreen'>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('all');

  const availableProducts = useMemo(
    () => dataset.nivel1Productos.map((p) => p.producto),
    [dataset]
  );

  const availableMonths = useMemo(
    () => Array.from(new Set(dataset.hotmartFiltered.map((r) => r.monthKey).filter(Boolean))).sort(),
    [dataset]
  );

  const filteredMetrics = useMemo(() => {
    const sales = dataset.hotmartFiltered.filter((r) => {
      const strat = r.productoNormalizado.toLowerCase().includes('airfryer')
        ? 'Evergreen'
        : 'Lanzamiento';
      if (strategyFilter !== 'all' && strat !== strategyFilter) return false;
      if (productFilter !== 'all' && r.productoNormalizado !== productFilter) return false;
      if (periodFilter !== 'all' && r.monthKey !== periodFilter) return false;
      return true;
    });

    const totalSales = sales.length;
    const revenue = sales.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);

    // Investment matching aggregation rules (never duplicate ad spend per sale row)
    let adSpend: number | null = null;
    let aggregationNote = '';

    if (productFilter !== 'all') {
      if (productFilter === '50 Recetas Fáciles y Saludables en Airfryer' && periodFilter === 'all') {
        adSpend = dataset.metaAll
          .filter((m) => m.hojaOrigen.toLowerCase().includes('airfryer'))
          .reduce((a, m) => a + (m.inversionMetaUSD ?? 0), 0);
      } else if (productFilter === 'Mujer Metabólica' && periodFilter === 'all') {
        adSpend = dataset.metaAll
          .filter((m) => m.hojaOrigen.toLowerCase().includes('abril') && m.productoNormalizado === 'Mujer Metabólica')
          .reduce((a, m) => a + (m.inversionMetaUSD ?? 0), 0);
        aggregationNote =
          'La inversión directa solo incluye las 2 campañas explícitas de Mujer Metabólica ($96.01 USD); las 2 campañas de leads ($661.61 USD) corresponden al lanzamiento grupal.';
      } else {
        adSpend = null;
        aggregationNote =
          'No existe inversión publicitaria atribuible a nivel de mes individual o producto complementario (order bump) sin UTM.';
      }
    } else if (periodFilter !== 'all') {
      if (periodFilter === '2026-04' && strategyFilter !== 'Evergreen') {
        adSpend = dataset.metaAll
          .filter((m) => m.hojaOrigen.toLowerCase().includes('abril'))
          .reduce((a, m) => a + (m.inversionMetaUSD ?? 0), 0);
      } else {
        adSpend = null;
        aggregationNote =
          'Las campañas Evergreen de Meta reportan un acumulado histórico (mayo–noviembre 2026) y no un desglose mensual exacto.';
      }
    } else {
      if (strategyFilter === 'all') {
        adSpend = dataset.kpisGlobales.inversionPublicitariaUSD;
      } else if (strategyFilter === 'Lanzamiento') {
        adSpend = dataset.metaAll
          .filter((m) => m.hojaOrigen.toLowerCase().includes('abril'))
          .reduce((a, m) => a + (m.inversionMetaUSD ?? 0), 0);
      } else {
        adSpend = dataset.metaAll
          .filter((m) => m.hojaOrigen.toLowerCase().includes('airfryer'))
          .reduce((a, m) => a + (m.inversionMetaUSD ?? 0), 0);
      }
    }

    const roas = adSpend !== null && adSpend > 0 ? revenue / adSpend : null;
    const ticket = totalSales > 0 ? revenue / totalSales : null;
    const cpv = adSpend !== null && totalSales > 0 ? adSpend / totalSales : null;

    // Daily/monthly series for filtered sales
    const map = new Map<string, TimeSeriesPoint>();
    for (const r of sales) {
      const key = periodFilter !== 'all' || strategyFilter === 'Lanzamiento' ? r.dateKey : r.monthKey;
      const k = key || 'Sin fecha';
      if (!map.has(k)) {
        map.set(k, {
          date: k,
          label: k,
          mujerMetabolicaVentas: 0,
          mujerMetabolicaIngreso: 0,
          orderBumpsVentas: 0,
          orderBumpsIngreso: 0,
          airfryerVentas: 0,
          airfryerIngreso: 0,
          totalVentas: 0,
          totalIngreso: 0,
        });
      }
      const pt = map.get(k)!;
      const val = r.facturacionBrutaUSD ?? 0;
      pt.totalVentas += 1;
      pt.totalIngreso += val;
      if (r.productoNormalizado.toLowerCase().includes('airfryer')) {
        pt.airfryerVentas += 1;
        pt.airfryerIngreso += val;
      } else if (r.productoNormalizado === 'Mujer Metabólica') {
        pt.mujerMetabolicaVentas += 1;
        pt.mujerMetabolicaIngreso += val;
      } else {
        pt.orderBumpsVentas += 1;
        pt.orderBumpsIngreso += val;
      }
    }

    return {
      totalSales,
      revenue,
      adSpend,
      roas,
      ticket,
      cpv,
      aggregationNote,
      series: Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date)),
    };
  }, [dataset, strategyFilter, productFilter, periodFilter]);

  const resetFilters = () => {
    setStrategyFilter('all');
    setProductFilter('all');
    setPeriodFilter('all');
  };

  return (
    <div className="space-y-8">
      {/* Encabezado Ejecutivo y Pregunta de Negocio */}
      <section className="bg-slate-900 text-white rounded-xl p-6 sm:p-8 border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-emerald-400">
              Naru Business Analytics · Maestría en Analítica de Datos · Universidad del Rosario
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              ¿Qué combinación de producto y estrategia de venta es más rentable para mi negocio?
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Evaluación integral bajo las seis fases de CRISP-DM comparando{' '}
              <span className="text-white font-medium">Mujer Metabólica × Lanzamiento</span> frente a{' '}
              <span className="text-white font-medium">Recetas AirFryer × Evergreen</span> con datos
              reales de Hotmart y Meta Ads.
            </p>
          </div>
          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 sm:min-w-[280px] space-y-2">
            <div className="text-xs text-slate-400">Combinación más rentable observada</div>
            <div className="text-base font-semibold text-white">
              {dataset.kpisGlobales.mejorCombinacion}
            </div>
            <div className="flex items-baseline justify-between pt-1 border-t border-slate-700">
              <span className="text-xs text-slate-400">Retorno de la pauta</span>
              <span className="text-xl font-bold font-mono text-emerald-400 tabular-nums">
                {dataset.kpisGlobales.mejorRetorno !== null
                  ? `${dataset.kpisGlobales.mejorRetorno.toFixed(2)}x`
                  : 'N/D'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Modelo recomendado: <span className="text-slate-200">Modelo 1 (Análisis Descriptivo)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Filtros Dinámicos respetando nivel de agregación */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Filter className="w-4 h-4 text-emerald-700" />
            <span>Filtros dinámicos (respetando nivel de agregación disponible)</span>
          </div>
          {(strategyFilter !== 'all' || productFilter !== 'all' || periodFilter !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restablecer filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Estrategia</label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'Lanzamiento', 'Evergreen'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStrategyFilter(st)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    strategyFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'all' ? 'Todas' : st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="exec-product-filter" className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Producto normalizado
            </label>
            <select
              id="exec-product-filter"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            >
              <option value="all">Todos los productos ({availableProducts.length})</option>
              {availableProducts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exec-period-filter" className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Período (mes de venta Hotmart)
            </label>
            <select
              id="exec-period-filter"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            >
              <option value="all">Todos los períodos ({availableMonths.length} meses)</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredMetrics.aggregationNote && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{filteredMetrics.aggregationNote}</span>
          </div>
        )}
      </section>

      {/* Tarjetas KPI Principales (6 indicadores) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Ventas completas</span>
            <span title="Transacciones Hotmart en estado Completo (excluye 9 Aprobado)">
              <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {filteredMetrics.totalSales}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {dataset.kpisGlobales.totalVentasAprobadasExcluidas > 0
              ? `${dataset.kpisGlobales.totalVentasAprobadasExcluidas} Aprobado excluidas`
              : 'Estado filtrado activo'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Ingresos recibidos</div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatUSD(filteredMetrics.revenue)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Facturación bruta USD</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Inversión publicitaria</div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatUSD(filteredMetrics.adSpend)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Meta Ads (8 campañas)</div>
        </div>

        <div className="bg-white border border-emerald-200 bg-emerald-50/30 rounded-xl p-4">
          <div className="text-xs font-medium text-emerald-800">Retorno de la pauta</div>
          <div className="mt-2 text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {filteredMetrics.roas !== null ? `${filteredMetrics.roas.toFixed(2)}x` : 'N/D'}
          </div>
          <div className="mt-1 text-[11px] text-emerald-800/80">Ingreso / Inversión Meta</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Ticket promedio</div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatUSD(filteredMetrics.ticket)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Ingreso / Ventas</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Costo por venta</div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatUSD(filteredMetrics.cpv)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Inversión / Ventas</div>
        </div>
      </section>

      {/* Comparativo Estratégico Visual + Serie Temporal */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BarComparisonChart
          title="Retorno de la pauta por combinación comercial (Nivel 2)"
          unitSuffix="x"
          data={dataset.nivel2Estrategias
            .filter((s) => s.retornoPauta !== null)
            .map((s) => ({
              label: s.estrategia === 'Lanzamiento' ? 'Mujer Metabólica × Lanz.' : 'AirFryer × Evergreen',
              value: s.retornoPauta ?? 0,
              color: s.estrategia === 'Lanzamiento' ? '#059669' : '#0f172a',
              hint: `${s.ventasCompletas} ventas · ${s.escenarioEtiqueta}`,
            }))}
        />

        <TimeSeriesChart
          points={filteredMetrics.series}
          title={
            periodFilter !== 'all' || strategyFilter === 'Lanzamiento'
              ? 'Evolución diaria de ingresos recibidos (USD)'
              : 'Evolución mensual de ingresos recibidos (USD)'
          }
          metric="ingreso"
        />
      </section>

      {/* Proceso Iterativo CRISP-DM + Modelo Recomendado + Alertas de Calidad */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Alertas sobre calidad y disponibilidad de datos
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('fase2')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
            >
              Auditar en Fase 2 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {dataset.quality.alerts.map((al) => (
              <div
                key={al.id}
                className={`p-3.5 rounded-lg border text-xs flex items-start justify-between gap-3 ${
                  al.severity === 'warning'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      al.severity === 'warning' ? 'text-amber-600' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <div className="font-semibold">{al.title}</div>
                    <p className="mt-0.5 text-slate-600 leading-relaxed">{al.detail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(al.phaseRef)}
                  className="text-[11px] font-medium text-slate-700 hover:text-slate-950 underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ir a fase
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Mapa interactivo del proceso iterativo CRISP-DM
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            CRISP-DM es cíclico: los hallazgos de datos (Fase 2) y evaluación (Fase 5) retroalimentan
            las reglas de negocio (Fase 1) y preparación (Fase 3).
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              { id: 'fase1' as const, num: '01', name: 'Entendimiento Negocio' },
              { id: 'fase2' as const, num: '02', name: 'Entendimiento Datos' },
              { id: 'fase3' as const, num: '03', name: 'Preparación Datos' },
              { id: 'fase4' as const, num: '04', name: 'Modelado (Principal)' },
              { id: 'fase5' as const, num: '05', name: 'Evaluación' },
              { id: 'fase6' as const, num: '06', name: 'Despliegue' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors text-left cursor-pointer"
              >
                <div>
                  <span className="font-mono text-[10px] text-emerald-700 block">Fase {item.num}</span>
                  <span className="font-semibold text-slate-900">{item.name}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Modelo recomendado:</strong> Análisis Descriptivo (Modelo 1), por robustez
              empírica ante n = {dataset.quality.metaPurchaseCount} campañas y falta de UTM.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
