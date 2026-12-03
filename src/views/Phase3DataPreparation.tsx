import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Layers, SlidersHorizontal } from 'lucide-react';
import { PhaseFrame } from '../components/PhaseFrame';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { R_CODE_FASE3 } from '../engine/rCodeTemplates';
import type {
  AppSection,
  CampaignMetricRow,
  PreparationConfig,
  ProcessedDataset,
  ProductMetricRow,
  StrategyGroupMetricRow,
} from '../types/analytics';

interface Phase3Props {
  dataset: ProcessedDataset;
  config: PreparationConfig;
  onUpdateConfig: (next: PreparationConfig) => void;
  onNavigate: (section: AppSection) => void;
}

const fmtUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const Phase3DataPreparation: React.FC<Phase3Props> = ({
  dataset,
  config,
  onUpdateConfig,
  onNavigate,
}) => {
  const [levelTab, setLevelTab] = useState<'nivel1' | 'nivel2' | 'nivel3' | 'costos'>('nivel2');

  const nivel1Cols: ColumnDef<ProductMetricRow>[] = [
    { key: 'prod', label: 'Producto', sortValue: (r) => r.producto, render: (r) => <span className="font-semibold text-slate-900">{r.producto}</span> },
    { key: 'rol', label: 'Rol', sortValue: (r) => r.rol, render: (r) => r.rol },
    { key: 'est', label: 'Estrategia', sortValue: (r) => r.estrategia, render: (r) => r.estrategia },
    { key: 'vc', label: 'Ventas Completas', align: 'right', sortValue: (r) => r.ventasCompletas, render: (r) => r.ventasCompletas },
    { key: 'va', label: 'Aprobadas (excl.)', align: 'right', sortValue: (r) => r.ventasAprobadas, render: (r) => r.ventasAprobadas },
    { key: 'ing', label: 'Ingreso Recibido USD', align: 'right', sortValue: (r) => r.ingresoRecibidoUSD, render: (r) => fmtUSD(r.ingresoRecibidoUSD) },
    { key: 'tic', label: 'Ticket Promedio USD', align: 'right', sortValue: (r) => r.ticketPromedioUSD, render: (r) => fmtUSD(r.ticketPromedioUSD) },
    { key: 'part', label: 'Part. %', align: 'right', sortValue: (r) => r.participacionIngresosPct, render: (r) => `${r.participacionIngresosPct.toFixed(1)}%` },
  ];

  const nivel2Cols: ColumnDef<StrategyGroupMetricRow>[] = [
    { key: 'comb', label: 'Combinación Comercial', sortValue: (r) => r.combinacion, render: (r) => <span className="font-semibold text-slate-900">{r.combinacion}</span> },
    { key: 'esc', label: 'Escenario', render: (r) => <span className="text-slate-600">{r.escenarioEtiqueta}</span> },
    { key: 'vc', label: 'Ventas', align: 'right', sortValue: (r) => r.ventasCompletas, render: (r) => r.ventasCompletas },
    { key: 'ing', label: 'Ingreso Recibido', align: 'right', sortValue: (r) => r.ingresoRecibidoUSD, render: (r) => fmtUSD(r.ingresoRecibidoUSD) },
    { key: 'inv', label: 'Inversión Meta', align: 'right', sortValue: (r) => r.inversionPublicitariaUSD, render: (r) => fmtUSD(r.inversionPublicitariaUSD) },
    {
      key: 'roas',
      label: 'Retorno Pauta',
      align: 'right',
      sortValue: (r) => r.retornoPauta ?? 0,
      render: (r) => (
        <span className="font-semibold text-emerald-700">
          {r.retornoPauta !== null ? `${r.retornoPauta.toFixed(2)}x` : 'N/D'}
        </span>
      ),
    },
    { key: 'tic', label: 'Ticket Prom.', align: 'right', sortValue: (r) => r.ticketPromedioUSD ?? 0, render: (r) => fmtUSD(r.ticketPromedioUSD) },
    { key: 'cpv', label: 'Costo / Venta', align: 'right', sortValue: (r) => r.costoPorVentaUSD ?? 0, render: (r) => fmtUSD(r.costoPorVentaUSD) },
    { key: 'exc', label: 'Excedente', align: 'right', sortValue: (r) => r.excedenteDespuesPautaUSD, render: (r) => fmtUSD(r.excedenteDespuesPautaUSD) },
  ];

  const nivel3Cols: ColumnDef<CampaignMetricRow>[] = [
    { key: 'id', label: 'ID', sortValue: (r) => r.idUnico, render: (r) => <span className="font-mono font-semibold">{r.idUnico}</span> },
    { key: 'camp', label: 'Campaña Meta', sortValue: (r) => r.campana, render: (r) => <span className="max-w-[210px] block truncate" title={r.campana}>{r.campana}</span> },
    { key: 'tipo', label: 'Tipo', sortValue: (r) => r.tipoCampana, render: (r) => r.tipoCampana },
    { key: 'temp', label: 'Audiencia', sortValue: (r) => r.audienciaTemperatura, render: (r) => r.audienciaTemperatura },
    { key: 'inv', label: 'Inversión', align: 'right', sortValue: (r) => r.inversionUSD, render: (r) => fmtUSD(r.inversionUSD) },
    { key: 'comp', label: 'Compras Meta', align: 'right', sortValue: (r) => r.comprasMeta ?? -1, render: (r) => (r.comprasMeta !== null ? r.comprasMeta : '—') },
    { key: 'leads', label: 'Leads Meta', align: 'right', sortValue: (r) => r.leadsMeta ?? -1, render: (r) => (r.leadsMeta !== null ? r.leadsMeta : '—') },
    {
      key: 'cpa',
      label: 'Costo / Conv.',
      align: 'right',
      sortValue: (r) => r.costoPorCompraMetaUSD ?? r.costoPorLeadUSD ?? 0,
      render: (r) =>
        r.costoPorCompraMetaUSD !== null
          ? `${fmtUSD(r.costoPorCompraMetaUSD)} /compra`
          : r.costoPorLeadUSD !== null
          ? `${fmtUSD(r.costoPorLeadUSD)} /lead`
          : 'N/D',
    },
    {
      key: 'ret',
      label: 'Retorno Estimado*',
      align: 'right',
      sortValue: (r) => r.retornoEstimado ?? -1,
      render: (r) =>
        r.retornoEstimado !== null ? (
          <span className={r.alertaBajoRetorno ? 'text-red-700 font-semibold' : 'text-emerald-700 font-semibold'}>
            {r.retornoEstimado.toFixed(2)}x
          </span>
        ) : (
          <span className="text-slate-400">N/A (Leads)</span>
        ),
    },
  ];

  return (
    <PhaseFrame
      phaseNumber={3}
      title="Preparación de los Datos (Data Preparation)"
      subtitle="Limpieza trazable, separación de entidades, control de supuestos de atribución y construcción de los tres niveles analíticos."
      conceptualExplanation="La preparación de datos transforma registros crudos heterogéneos en conjuntos analíticos válidos. En este negocio, el error más grave sería sumar Compras Meta con Ventas Hotmart, duplicar la inversión publicitaria en cada fila o mezclar Venta al cliente con Facturación bruta recibida."
      objective="Generar tablas limpias y trazables en tres niveles independientes (Producto individual, Producto × Estrategia y Campaña Meta), preservando los valores faltantes estructurales y los atípicos legítimos."
      activities={[
        'Verificación de duplicados por ID único y estandarización de productos y fechas.',
        'Separación en tres tablas independientes: ventas Hotmart, campañas Meta y costos operativos.',
        'Filtrado de transacciones Hotmart en estado Completo (excluyendo 9 Aprobado por defecto).',
        'Verificación de campo financiero: Facturación bruta USD = Ingreso recibido (no sumar Venta al cliente USD).',
        'Construcción de KPIs (ROAS, Ticket, Costo/Venta, Costo/Lead, Excedente) y diferenciación de atribución asumida vs. confirmada.',
      ]}
      rCode={R_CODE_FASE3}
      rCodeNote="Equivalente académico basado en subset(), quantile(), ifelse(), as.factor() y cbind() del script de clase."
      businessInterpretation="Al agrupar Mujer Metabólica con sus 3 order bumps bajo el escenario de lanzamiento de abril, los indicadores reflejan exactamente la dinámica económica real de un embudo con producto ancla y complementos, manteniendo la transparencia sobre las 2 campañas de leads sin producto explícito."
      phaseConclusion="Los tres niveles analíticos quedan listos para Fase 4 (Modelado). Nivel 1 desglosa 5 productos, Nivel 2 compara las 2 estrategias principales sin doble conteo de inversión, y Nivel 3 separa las 6 campañas de compra de las 2 campañas de captación de leads."
      prevSection={{ id: 'fase2', label: 'Fase 2: Entendimiento Datos' }}
      nextSection={{ id: 'fase4', label: 'Fase 4: Modelado (Principal)' }}
      iterativeReturnNote={{
        target: 'fase2',
        label: 'Revisar auditoría en Fase 2',
        reason: 'Volver a Fase 2 si se carga un nuevo archivo o se detectan estados inesperados.',
      }}
      onNavigate={onNavigate}
    >
      {/* Panel Interactivo de Reglas de Limpieza y Transformación */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <SlidersHorizontal className="w-4 h-4 text-emerald-700" />
          <span>Controles interactivos de preparación (impactan Fases 4, 5 y 6 en tiempo real)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Control 1: Filtro Estado Hotmart */}
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
            <div className="text-xs font-semibold text-slate-900">1. Filtro de estado Hotmart</div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(['Completo', 'Completo+Aprobado'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateConfig({ ...config, statusFilter: st })}
                  className={`flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                    config.statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {st === 'Completo' ? 'Solo Completo (546)' : 'Incl. Aprobado (555)'}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              Criterio CRISP-DM estándar: usar solo transacciones en estado Completo.
            </p>
          </div>

          {/* Control 2: Escenario de Atribución */}
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
            <div className="text-xs font-semibold text-slate-900">2. Escenario de atribución</div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(['assumed', 'confirmed'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onUpdateConfig({ ...config, attributionScenario: sc })}
                  className={`flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                    config.attributionScenario === sc ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {sc === 'assumed' ? 'Asumida (Grupo MM)' : 'Confirmada (Estricta)'}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              {config.attributionScenario === 'assumed'
                ? 'Incluye 3 order bumps + 2 campañas de leads en Mujer Metabólica × Lanzamiento.'
                : 'Separa estrictamente Mujer Metabólica (234 ventas) de order bumps y leads.'}
            </p>
          </div>

          {/* Control 3: Tratamiento de Atípicos por Cuantiles */}
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
            <div className="text-xs font-semibold text-slate-900">3. Valores atípicos (quantile)</div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => onUpdateConfig({ ...config, trimOutliers: false })}
                className={`flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                  !config.trimOutliers ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Conservar válidos
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ ...config, trimOutliers: true })}
                className={`flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                  config.trimOutliers ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Probar corte 5%–95%
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Se recomienda conservar valores atípicos válidos porque los tickets de $4.44 USD son order bumps reales.
            </p>
          </div>
        </div>

        {/* Bitácora Trazable de Transformaciones */}
        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <div className="text-xs font-semibold text-slate-800">Bitácora trazable de transformación</div>
          <div className="space-y-2">
            {dataset.transformations.map((t) => (
              <div
                key={t.stepNumber}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 bg-white text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Paso {t.stepNumber}: {t.title}
                    </span>
                  </div>
                  <p className="text-slate-600">{t.detail}</p>
                  <code className="block text-[10.5px] font-mono text-slate-500">{t.rEquivalent}</code>
                </div>
                <div className="font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums shrink-0">
                  {t.beforeCount} → <strong className="text-emerald-700">{t.afterCount}</strong> filas
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reglas de Integridad Contable y Conversión */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Reglas críticas aplicadas:</strong> (1) No se suman Compras Meta (230 eventos atribuidos por píxel) a Ventas Hotmart ({dataset.hotmartFiltered.length} transacciones reales). (2) No se suma Venta al cliente USD con Facturación bruta USD. (3) La tasa de conversión comercial no se calcula en producto donde no existe un denominador homogéneo de clics/sesiones.
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 flex items-start gap-2.5">
          <Layers className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <strong>Conversión por captación (denominador válido):</strong> En las 2 campañas de leads de abril (2,952 leads) frente a las 289 ventas completas del grupo Lanzamiento Abril, la tasa de conversión aproximada sobre leads captados es{' '}
            <strong className="font-mono tabular-nums">{((289 / 2952) * 100).toFixed(2)}%</strong> (sujeta al supuesto de atribución grupal).
          </div>
        </div>
      </section>

      {/* Tres Niveles de Análisis + Costos Operativos */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'nivel1' as const, label: 'Nivel 1: Producto Individual' },
            { id: 'nivel2' as const, label: 'Nivel 2: Producto × Estrategia' },
            { id: 'nivel3' as const, label: 'Nivel 3: Campaña Meta (8)' },
            { id: 'costos' as const, label: 'Contexto: Costos Operativos (7)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLevelTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                levelTab === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {levelTab === 'nivel1' && (
          <DataTable
            data={dataset.nivel1Productos}
            columns={nivel1Cols}
            pageSize={10}
          />
        )}

        {levelTab === 'nivel2' && (
          <DataTable
            data={dataset.nivel2Estrategias}
            columns={nivel2Cols}
            pageSize={10}
          />
        )}

        {levelTab === 'nivel3' && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">
              * El Retorno Estimado en Nivel 3 se calcula como <code className="font-mono">(Compras Meta × Ticket promedio del producto) / Inversión Meta</code>. Es una <strong>estimación</strong> y no un ingreso real atribuido por UTM.
            </p>
            <DataTable
              data={dataset.nivel3Campanas}
              columns={nivel3Cols}
              searchableText={(r) => `${r.idUnico} ${r.campana} ${r.producto} ${r.audienciaTemperatura}`}
              searchPlaceholder="Filtrar campañas Meta..."
              pageSize={10}
            />
          </div>
        )}

        {levelTab === 'costos' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Estructura de costos operativos (solo contexto empresarial)
              </h3>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                Empresa: {fmtUSD(dataset.totalCostoEmpresaUSD)}/mes · Prorrateo proyecto: {fmtUSD(dataset.totalCostoProyectoUSD)}/mes
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Estos rubros no poseen asignación por producto ni período exacto, por lo que no se descuentan arbitrariamente del retorno de la pauta.
            </p>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2.5 text-left">ID</th>
                  <th className="p-2.5 text-left">Concepto</th>
                  <th className="p-2.5 text-right">Costo Mensual Empresa USD</th>
                  <th className="p-2.5 text-right">Costo Mensual / Proyecto USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.costosOperativos.map((c) => (
                  <tr key={c.idUnico}>
                    <td className="p-2.5 font-mono">{c.idUnico}</td>
                    <td className="p-2.5 font-medium text-slate-900">{c.concepto}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">{fmtUSD(c.costoMensualEmpresaUSD)}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums">{fmtUSD(c.costoMensualProyectoUSD)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PhaseFrame>
  );
};
