import React, { useMemo, useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { PhaseFrame } from '../components/PhaseFrame';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { BarComparisonChart, BoxplotChart, HistogramChart } from '../components/Charts';
import { buildHistogram } from '../engine/statistics';
import { R_CODE_FASE2 } from '../engine/rCodeTemplates';
import type {
  AppSection,
  NumericSummary,
  ProcessedDataset,
  RawRecord,
  VariableMetadata,
} from '../types/analytics';

interface Phase2Props {
  dataset: ProcessedDataset;
  onUploadFile: (file: File) => Promise<void>;
  onResetBundled: () => Promise<void>;
  isLoading: boolean;
  uploadError: string | null;
  onNavigate: (section: AppSection) => void;
}

export const Phase2DataUnderstanding: React.FC<Phase2Props> = ({
  dataset,
  onUploadFile,
  onResetBundled,
  isLoading,
  uploadError,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'resumen' | 'diccionario' | 'estadisticas' | 'graficos'>('resumen');

  const firstFive = useMemo(() => dataset.rawRecords.slice(0, 5), [dataset]);

  const hotmartAllFact = useMemo(
    () =>
      dataset.hotmartAll
        .map((r) => r.facturacionBrutaUSD)
        .filter((v): v is number => v !== null),
    [dataset]
  );

  const histBins = useMemo(() => buildHistogram(hotmartAllFact, 8), [hotmartAllFact]);

  const varColumns: ColumnDef<VariableMetadata>[] = [
    { key: 'name', label: 'Variable', sortValue: (r) => r.name, render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
    { key: 'rType', label: 'Tipo R', sortValue: (r) => r.rType, render: (r) => <span className="font-mono text-emerald-700">{r.rType}</span> },
    { key: 'role', label: 'Rol analítico', sortValue: (r) => r.role, render: (r) => r.role },
    { key: 'missing', label: 'Faltantes (NA)', align: 'right', sortValue: (r) => r.missingCount, render: (r) => `${r.missingCount} (${r.missingPct.toFixed(1)}%)` },
    { key: 'unique', label: 'Únicos', align: 'right', sortValue: (r) => r.uniqueCount, render: (r) => r.uniqueCount },
    { key: 'desc', label: 'Descripción', render: (r) => <span className="text-slate-600">{r.description}</span> },
  ];

  const statColumns: ColumnDef<NumericSummary>[] = [
    { key: 'var', label: 'Variable', sortValue: (r) => r.variable, render: (r) => <span className="font-semibold text-slate-900">{r.variable}</span> },
    { key: 'scope', label: 'Subconjunto', render: (r) => <span className="text-slate-500">{r.scope}</span> },
    { key: 'n', label: 'n', align: 'right', sortValue: (r) => r.n, render: (r) => r.n },
    { key: 'mean', label: 'Media', align: 'right', sortValue: (r) => r.mean, render: (r) => r.mean.toFixed(2) },
    { key: 'median', label: 'Mediana', align: 'right', sortValue: (r) => r.median, render: (r) => r.median.toFixed(2) },
    { key: 'sd', label: 'DE (sd)', align: 'right', sortValue: (r) => r.sd, render: (r) => r.sd.toFixed(2) },
    { key: 'min', label: 'Mín', align: 'right', sortValue: (r) => r.min, render: (r) => r.min.toFixed(2) },
    { key: 'q25', label: 'Q1 (25%)', align: 'right', sortValue: (r) => r.q25, render: (r) => r.q25.toFixed(2) },
    { key: 'q75', label: 'Q3 (75%)', align: 'right', sortValue: (r) => r.q75, render: (r) => r.q75.toFixed(2) },
    { key: 'max', label: 'Máx', align: 'right', sortValue: (r) => r.max, render: (r) => r.max.toFixed(2) },
    { key: 'cv', label: 'CV (%)', align: 'right', sortValue: (r) => r.cv ?? 0, render: (r) => (r.cv !== null ? `${r.cv.toFixed(1)}%` : 'N/D') },
  ];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onUploadFile(file);
      e.target.value = '';
    }
  };

  return (
    <PhaseFrame
      phaseNumber={2}
      title="Entendimiento de los Datos (Data Understanding)"
      subtitle="Lectura directa, auditoría estructural y exploración estadística inicial de la base unificada sin generar datos sintéticos."
      conceptualExplanation="En esta fase se inspecciona la materia prima real: dimensiones, tipos de variables, valores faltantes, duplicados y distribuciones iniciales, replicando los comandos exploratorios del script de R visto en clase."
      objective="Verificar la integridad real de BD Unificada (570 registros y 28 variables esperadas), auditar la calidad de datos y detectar heterogeneidad estructural entre Hotmart, Meta Ads y Costos operativos."
      activities={[
        'Carga y decodificación segura del archivo CSV/Excel real (Windows-1252 / UTF-8).',
        'Inspección de los primeros 5 registros (head) y estructura de columnas (str, sapply).',
        'Verificación de conteos por Tipo de registro y Estado original de Hotmart.',
        'Cálculo de estadísticos descriptivos (media, mediana, DE, cuartiles, rango y CV%).',
        'Auditoría de duplicados por ID único, valores faltantes estructurales y distribución temporal.',
      ]}
      rCode={R_CODE_FASE2}
      rCodeNote="Equivalente académico basado en 03KPI's - Descriptivados.R (head, str, sapply, describe, table, prop.table, barplot, hist, boxplot)."
      businessInterpretation="La auditoría confirma que la base mezcla tres niveles de granularidad en una sola tabla: transacciones individuales (Hotmart), agregados de campaña (Meta) y costos fijos mensuales. Analizar la columna de facturación sin separar estas entidades produciría promedios distorsionados."
      phaseConclusion={`Base verificada: ${dataset.quality.totalRows} registros y ${dataset.quality.totalColumns} variables (${dataset.quality.hotmartCount} Hotmart: ${dataset.quality.hotmartCompletoCount} Completo y ${dataset.quality.hotmartAprobadoCount} Aprobado; ${dataset.quality.metaCount} Meta; ${dataset.quality.costosCount} Costos). Se requiere pasar a Fase 3 para separar entidades y filtrar estados válidos.`}
      prevSection={{ id: 'fase1', label: 'Fase 1: Negocio' }}
      nextSection={{ id: 'fase3', label: 'Fase 3: Preparación de Datos' }}
      onNavigate={onNavigate}
    >
      {/* Carga de archivo real Excel o CSV */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Fuente de datos activa: {dataset.fileName}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cargada el {dataset.loadedAt} · Puedes subir una nueva versión en formato Excel (.xlsx) o CSV (.csv).
            </p>
            {uploadError && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {isLoading ? 'Procesando...' : 'Cargar Excel / CSV'}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onResetBundled}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Usar base original
          </button>
        </div>
      </section>

      {/* Verificación de Dimensiones y Calidad */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Dimensiones (dim)</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {dataset.quality.totalRows} × {dataset.quality.totalColumns}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Verificado
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Ventas Hotmart</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {dataset.quality.hotmartCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {dataset.quality.hotmartCompletoCount} Completo · {dataset.quality.hotmartAprobadoCount} Aprobado
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Campañas Meta</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {dataset.quality.metaCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {dataset.quality.metaPurchaseCount} Compra · {dataset.quality.metaLeadCount} Leads
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Costos operativos</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {dataset.quality.costosCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Contexto mensual</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Duplicados (ID único)</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {dataset.quality.duplicateIdsCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Filas exactas: {dataset.quality.exactDuplicateRowsCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Hotmart sin UTM</div>
          <div className="mt-1 text-xl font-bold font-mono text-amber-700 tabular-nums">
            {dataset.quality.unattributedSalesCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Sin campaña asignada</div>
        </div>
      </section>

      {/* Auditoría de Fuentes (Tabla 7) y Calidad de Datos (Tabla 10) del Documento CRISP-DM */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            2.1 Recopilación de las cinco fuentes originales (Tabla 7)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2 text-left">Fuente</th>
                  <th className="p-2 text-left">Producto</th>
                  <th className="p-2 text-left">Contenido</th>
                  <th className="p-2 text-right">Registros</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Ventas Hotmart</td>
                  <td className="p-2">Mujer Metabólica (+OB)</td>
                  <td className="p-2">Estatus, fecha, producto, moneda, facturación</td>
                  <td className="p-2 text-right font-mono tabular-nums">289 «Completo»</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Ventas Hotmart</td>
                  <td className="p-2">Recetas AirFryer</td>
                  <td className="p-2">Mismos campos transaccionales</td>
                  <td className="p-2 text-right font-mono tabular-nums">257 «Completo»</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Pauta Meta</td>
                  <td className="p-2">Mujer Metabólica</td>
                  <td className="p-2">Campañas de leads y ventas, inversión y resultados</td>
                  <td className="p-2 text-right font-mono tabular-nums">4 campañas</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Pauta Meta</td>
                  <td className="p-2">Recetas AirFryer</td>
                  <td className="p-2">Histórico evergreen: compra, retención y captura</td>
                  <td className="p-2 text-right font-mono tabular-nums">4 campañas</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900">Costos operativos</td>
                  <td className="p-2">Transversal</td>
                  <td className="p-2">Estructura de costos fijos mensuales del equipo</td>
                  <td className="p-2 text-right font-mono tabular-nums">{dataset.quality.costosCount} rubros</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            <strong>2.2 Uso de variables (Tablas 8 y 9):</strong> En ventas se emplean <em>Estatus</em> (solo «Completo»), <em>Fecha</em> (infiere estrategia y arma series), <em>Producto</em> (separa ancla de order bumps) y <em>Facturación/Moneda</em>. En pauta: <em>Campaña/Objetivo</em>, <em>Inversión (USD)</em>, <em>Resultados</em> y <em>Retención/Captura</em> (contexto en evergreen).
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            2.3 Calidad de los datos y tratamiento (Tabla 10)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2 text-left">Aspecto</th>
                  <th className="p-2 text-left">Hallazgo</th>
                  <th className="p-2 text-left">Tratamiento aplicado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="p-2 font-semibold text-slate-900 align-top">Separador / codificación</td>
                  <td className="p-2 align-top">CSV usan «;» y utf-8-sig / Windows-1252.</td>
                  <td className="p-2 align-top">Lectura y detección automática de codificación y separador.</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900 align-top">Estatus mezclados</td>
                  <td className="p-2 align-top">AirFryer trae «Completo» (257) y «Aprobado» (9).</td>
                  <td className="p-2 align-top">Las 9 «Aprobado» son del 24–28 nov 2026 (en garantía); se excluyen por prudencia. <span className="font-mono text-[11px] font-semibold text-amber-800">[POR VALIDAR]</span></td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900 align-top">Monedas múltiples</td>
                  <td className="p-2 align-top">Ventas en CRC, USD, MXN y GTQ.</td>
                  <td className="p-2 align-top">Se usa Facturación bruta USD ya consolidada por Hotmart.</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900 align-top">Atribución de compras</td>
                  <td className="p-2 align-top">En lanzamiento Meta atribuye pocas compras (18).</td>
                  <td className="p-2 align-top">La venta ocurre vía embudo de leads; el retorno se mide sobre ingreso «Completo».</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold text-slate-900 align-top">Datos personales</td>
                  <td className="p-2 align-top">Fuentes originales contienen datos de compradores.</td>
                  <td className="p-2 align-top">Minimización: no se leen ni procesan; análisis 100% agregado.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Navegación interna de sub-vistas de Fase 2 */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { id: 'resumen' as const, label: 'Primeros 5 registros y Frecuencias' },
          { id: 'diccionario' as const, label: 'Diccionario y Faltantes (28 vars)' },
          { id: 'estadisticas' as const, label: 'Estadísticas (describe / CV%)' },
          { id: 'graficos' as const, label: 'Distribuciones (barplot / hist / boxplot)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'resumen' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Primeros cinco registros — head(bd_naru, 5)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="p-2.5">Tipo registro</th>
                    <th className="p-2.5">ID único</th>
                    <th className="p-2.5">Producto normalizado</th>
                    <th className="p-2.5">Fecha venta / inicio</th>
                    <th className="p-2.5">Estado</th>
                    <th className="p-2.5 text-right">Venta Cliente USD</th>
                    <th className="p-2.5 text-right">Facturación Bruta USD</th>
                    <th className="p-2.5">Moneda</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {firstFive.map((r: RawRecord) => (
                    <tr key={r.rowIndex} className="hover:bg-slate-50">
                      <td className="p-2.5">{r.tipoRegistro}</td>
                      <td className="p-2.5 font-mono">{r.idUnico}</td>
                      <td className="p-2.5 font-medium text-slate-900">{r.productoNormalizado}</td>
                      <td className="p-2.5 font-mono tabular-nums">{r.fechaVentaInicio}</td>
                      <td className="p-2.5">{r.estadoOriginal}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">
                        {r.ventaAlClienteUSD !== null ? `$${r.ventaAlClienteUSD.toFixed(2)}` : 'NA'}
                      </td>
                      <td className="p-2.5 text-right font-mono tabular-nums">
                        {r.facturacionBrutaUSD !== null ? `$${r.facturacionBrutaUSD.toFixed(2)}` : 'NA'}
                      </td>
                      <td className="p-2.5 font-mono">{r.monedaCompra || 'NA'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tablas de Frecuencias (table & prop.table) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(['Producto normalizado', 'Estado original', 'Moneda compra', 'Evidencia'] as const).map((catKey) => {
              const rows = dataset.categoricalTables[catKey] || [];
              return (
                <div key={catKey} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Distribución categórica: {catKey} (table / prop.table)
                  </h3>
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600">
                        <th className="py-2 text-left">Categoría</th>
                        <th className="py-2 text-right">Frecuencia (n)</th>
                        <th className="py-2 text-right">Proporción</th>
                        <th className="py-2 text-right">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((entry) => (
                        <tr key={entry.value}>
                          <td className="py-2 font-medium text-slate-800">{entry.value}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{entry.count}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{entry.proportion.toFixed(4)}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-emerald-700">
                            {entry.percentage.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'diccionario' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Nota sobre valores faltantes: los campos vacíos entre Hotmart, Meta Ads y Costos operativos son{' '}
            <strong>NA estructurales</strong> (por ejemplo, una fila de venta Hotmart no tiene Inversión Meta USD ni viceversa).
          </p>
          <DataTable
            data={dataset.variables}
            columns={varColumns}
            searchableText={(r) => `${r.name} ${r.role} ${r.description} ${r.rType}`}
            searchPlaceholder="Filtrar variables..."
            pageSize={14}
          />
        </div>
      )}

      {activeTab === 'estadisticas' && (
        <DataTable
          data={dataset.numericSummaries}
          columns={statColumns}
          searchableText={(r) => `${r.variable} ${r.scope}`}
          searchPlaceholder="Buscar variable numérica..."
          pageSize={12}
        />
      )}

      {activeTab === 'graficos' && (
        <div className="space-y-6">
          {/* 2.4 Exploración inicial: contraste temporal Lanzamiento vs Evergreen */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              2.4 Exploración inicial: concentración temporal para inferir estrategia (Figuras 1–3 del PDF)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              La forma temporal de las ventas fundamenta la clasificación estratégica: <strong>Mujer Metabólica</strong> concentra sus 289 ventas «Completo» en <strong>1 sola semana</strong> (23–29 abril 2026, patrón Lanzamiento) alcanzando <strong>9.34 USD</strong> de retorno por cada dólar invertido, mientras <strong>Recetas AirFryer</strong> distribuye sus 257 ventas «Completo» en <strong>4 meses</strong> (ago–nov 2026, patrón Evergreen) con retorno de <strong>1.33 USD</strong> por dólar ($1,493.77 USD frente a $1,127.16 USD de pauta).
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarComparisonChart
                title="Ventas diarias en Lanzamiento (1 semana: 23–29 abr 2026)"
                data={dataset.dailySeries
                  .filter((d) => d.date.startsWith('2026-04'))
                  .map((d) => ({
                    label: d.date.slice(5),
                    value: d.mujerMetabolicaVentas + d.orderBumpsVentas,
                    color: '#059669',
                    hint: `$${(d.mujerMetabolicaIngreso + d.orderBumpsIngreso).toFixed(0)}`,
                  }))}
              />
              <BarComparisonChart
                title="Ventas mensuales en Evergreen (4 meses: ago–nov 2026)"
                data={dataset.monthlySeries
                  .filter((m) => m.date >= '2026-08')
                  .map((m) => ({
                    label: m.date,
                    value: m.airfryerVentas,
                    color: '#d97706',
                    hint: `$${m.airfryerIngreso.toFixed(0)}`,
                  }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BarComparisonChart
              title="Distribución de ventas Hotmart por producto (barplot)"
              data={dataset.nivel1Productos.map((p) => ({
                label: p.producto.includes('Airfryer') ? 'Recetas AirFryer' : p.producto,
                value: p.ventasCompletas + p.ventasAprobadas,
                color: p.estrategia === 'Lanzamiento' ? '#0f172a' : '#059669',
                hint: `${p.estrategia}`,
              }))}
            />
            <HistogramChart
              bins={histBins}
              title="Histograma de Facturación bruta USD — Hotmart (hist)"
            />
            <div className="lg:col-span-2">
              <BoxplotChart
                title="Boxplot de Facturación bruta USD por segmento de producto"
                summaries={dataset.numericSummaries.filter((s) =>
                  s.variable.startsWith('Facturación bruta USD')
                )}
              />
            </div>
            <div className="lg:col-span-2">
              <BarComparisonChart
                title="Distribución de inversión publicitaria por campaña Meta Ads (USD)"
                unitPrefix="$"
                data={dataset.nivel3Campanas.map((c) => ({
                  label: c.idUnico,
                  value: c.inversionUSD,
                  color: c.tipoCampana === 'Captación de Leads' ? '#d97706' : '#059669',
                  hint: c.tipoCampana,
                }))}
              />
            </div>
          </div>
        </div>
      )}
    </PhaseFrame>
  );
};
