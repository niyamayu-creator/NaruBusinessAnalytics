import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  Upload,
} from 'lucide-react';
import { PhaseFrame } from '../components/PhaseFrame';
import { BarComparisonChart } from '../components/Charts';
import {
  downloadCSVReport,
  downloadExcelReport,
  downloadExecutivePDF,
  downloadRScript,
} from '../engine/exportUtils';
import { FULL_EQUIVALENT_R_SCRIPT } from '../engine/rCodeTemplates';
import type { AppSection, ProcessedDataset } from '../types/analytics';

interface Phase6Props {
  dataset: ProcessedDataset;
  onUploadFile: (file: File) => Promise<void>;
  onNavigate: (section: AppSection) => void;
}

const fmtUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const Phase6Deployment: React.FC<Phase6Props> = ({
  dataset,
  onUploadFile,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showFullR, setShowFullR] = useState(false);

  // Simulador de escenarios (valores iniciales basados en datos reales de AirFryer / Lanzamiento)
  const [simBudget, setSimBudget] = useState<number>(1000);
  const [simTicket, setSimTicket] = useState<number>(24.48);
  const [simCPV, setSimCPV] = useState<number>(2.62);
  const [simSalesOverride, setSimSalesOverride] = useState<number | 'auto'>('auto');

  const simResults = useMemo(() => {
    const estimatedSales =
      simSalesOverride === 'auto'
        ? simCPV > 0
          ? simBudget / simCPV
          : 0
        : simSalesOverride;
    const expectedRevenue = estimatedSales * simTicket;
    const expectedROAS = simBudget > 0 ? expectedRevenue / simBudget : 0;
    const impliedCPV = estimatedSales > 0 ? simBudget / estimatedSales : 0;
    const surplus = expectedRevenue - simBudget;
    return {
      estimatedSales,
      expectedRevenue,
      expectedROAS,
      impliedCPV,
      surplus,
    };
  }, [simBudget, simTicket, simCPV, simSalesOverride]);

  const lowReturnCampaigns = dataset.nivel3Campanas.filter((c) => c.alertaBajoRetorno);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onUploadFile(file);
      e.target.value = '';
    }
  };

  return (
    <PhaseFrame
      phaseNumber={6}
      title="Despliegue (Deployment) — Soporte a Decisiones Gerenciales"
      subtitle="Transferencia del análisis a la operación de Naru: tablero gerencial, alertas de bajo retorno, simulador de escenarios, plan de acción y exportación reproducible."
      conceptualExplanation="El despliegue convierte los hallazgos analíticos en herramientas prácticas para la toma de decisiones recurrentes, permitiendo monitorear nuevos ciclos comerciales y exportar evidencia gerencial y técnica."
      objective="Proveer un entorno operativo con alertas automáticas, simulador de sensibilidad comercial, carga de nuevas bases y descargas en Excel, CSV, PDF y script R equivalente."
      activities={[
        'Publicación de ranking gerencial de productos y combinaciones estratégicas.',
        'Activación de alertas de bajo retorno publicitario (umbral < 1.20x estimado).',
        'Definición de recomendaciones tácticas por producto y plan de acción de atribución UTM.',
        'Implementación de simulador de escenarios bajo supuestos explícitos del usuario.',
        'Habilitación de exportación en Excel (.xlsx), CSV, PDF ejecutivo y código R reproducible.',
      ]}
      businessInterpretation="Naru puede utilizar esta consola después de cada lanzamiento o cierre mensual para verificar si la optimización de AirFryer y el etiquetado UTM cierran la brecha de rentabilidad observada en el ciclo actual."
      phaseConclusion="El ciclo CRISP-DM se cierra dejando capacidad instalada de decisión basada en datos y queda preparado para reiniciar iterativamente en Fase 2 al cargar nuevos reportes de Hotmart y Meta Ads."
      prevSection={{ id: 'fase5', label: 'Fase 5: Evaluación' }}
      nextSection={{ id: 'conclusiones', label: 'Ver Conclusiones Finales' }}
      iterativeReturnNote={{
        target: 'fase2',
        label: 'Reiniciar ciclo con nueva base',
        reason: 'Cargar nuevos datos en Fase 2 reinicia el flujo CRISP-DM completo.',
      }}
      onNavigate={onNavigate}
    >
      {/* Centro de Exportación y Actualización */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Exportación gerencial y actualización de base de datos
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Descarga tablas procesadas, el informe ejecutivo en PDF o el script R equivalente; o carga una nueva base.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Actualizar base (.xlsx/.csv)
          </button>
          <button
            type="button"
            onClick={() => downloadExcelReport(dataset)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Descargar Excel
          </button>
          <button
            type="button"
            onClick={() => downloadCSVReport(dataset)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar CSV
          </button>
          <button
            type="button"
            onClick={() => downloadExecutivePDF(dataset)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            Exportar Informe PDF
          </button>
          <button
            type="button"
            onClick={() => downloadRScript()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" />
            Descargar Código R
          </button>
        </div>
      </section>

      {/* Ranking y Alertas de Bajo Retorno */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <BarComparisonChart
            title="Ranking gerencial de ingresos recibidos por producto (USD)"
            unitPrefix="$"
            data={dataset.nivel1Productos.map((p) => ({
              label: p.producto.includes('Airfryer') ? 'Recetas AirFryer' : p.producto,
              value: p.ingresoRecibidoUSD,
              color: p.producto === 'Mujer Metabólica' ? '#059669' : '#0f172a',
              hint: `${p.ventasCompletas} ventas · Ticket ${fmtUSD(p.ticketPromedioUSD)}`,
            }))}
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Alertas de bajo retorno publicitario (&lt; 1.20x)
            </h3>
            <span className="text-xs font-mono text-red-700 font-semibold tabular-nums">
              {lowReturnCampaigns.length} campañas
            </span>
          </div>
          <div className="space-y-2.5">
            {lowReturnCampaigns.map((c) => (
              <div
                key={c.idUnico}
                className="p-3 rounded-lg bg-red-50/70 border border-red-200 text-xs text-red-950 space-y-1"
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    {c.idUnico} ({c.audienciaTemperatura})
                  </span>
                  <span className="font-mono tabular-nums">
                    Retorno est.: {c.retornoEstimado?.toFixed(2)}x
                  </span>
                </div>
                <p className="text-red-900/80">
                  Inversión {fmtUSD(c.inversionUSD)} · {c.comprasMeta} compras Meta · Costo/compra{' '}
                  {fmtUSD(c.costoPorCompraMetaUSD)} frente a ticket {fmtUSD(c.ticketReferenciaUSD)}.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Simulador de Escenarios */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Simulador de escenarios comerciales (Análisis de sensibilidad)
              </h3>
              <p className="text-xs text-slate-500">
                Ajusta presupuesto, ticket promedio, costo por venta o volumen de ventas. Resultados etiquetados como <strong>escenarios simulados, no predicciones validadas</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSimBudget(757.62);
                setSimTicket(24.48);
                setSimCPV(2.62);
                setSimSalesOverride('auto');
              }}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer"
            >
              Cargar base Lanzamiento MM
            </button>
            <button
              type="button"
              onClick={() => {
                setSimBudget(1127.16);
                setSimTicket(5.81);
                setSimCPV(4.39);
                setSimSalesOverride('auto');
              }}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer"
            >
              Cargar base AirFryer
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Presupuesto publicitario (USD)
            </label>
            <input
              type="number"
              min={10}
              step={50}
              value={simBudget}
              onChange={(e) => setSimBudget(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ticket promedio recibido (USD)
            </label>
            <input
              type="number"
              min={1}
              step={0.5}
              value={simTicket}
              onChange={(e) => setSimTicket(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Costo por venta supuesto (USD)
            </label>
            <input
              type="number"
              min={0.1}
              step={0.25}
              value={simCPV}
              disabled={simSalesOverride !== 'auto'}
              onChange={(e) => setSimCPV(Math.max(0.01, Number(e.target.value)))}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Cantidad estimada de ventas
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={simSalesOverride === 'auto' ? Math.round(simResults.estimatedSales) : simSalesOverride}
                onChange={(e) => setSimSalesOverride(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
              />
              {simSalesOverride !== 'auto' && (
                <button
                  type="button"
                  onClick={() => setSimSalesOverride('auto')}
                  className="px-2 py-2 text-[11px] border border-slate-300 rounded-lg bg-slate-50 cursor-pointer"
                >
                  Auto
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200">
            <div className="text-[11px] text-amber-800">Escenario simulado · Retorno esperado</div>
            <div className="mt-1 text-xl font-bold font-mono text-amber-950 tabular-nums">
              {simResults.expectedROAS.toFixed(2)}x
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Ingreso simulado (USD)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
              {fmtUSD(simResults.expectedRevenue)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Excedente simulado tras pauta</div>
            <div className={`mt-1 text-xl font-bold font-mono tabular-nums ${simResults.surplus >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {fmtUSD(simResults.surplus)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Costo/venta implícito</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
              {fmtUSD(simResults.impliedCPV)}
            </div>
          </div>
        </div>
      </section>

      {/* Regla de Decisión Operativa (6.1) + Monitoreo y Mantenimiento (6.2) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            6.1 Plan de despliegue y regla de decisión operativa
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            El resultado se entrega como un cuadro mensual con los indicadores por combinación (Tabla 11) y por campaña (Tabla 16), regido por tres reglas simples:
          </p>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
            <li>
              <strong>Impulsar en el siguiente ciclo:</strong> asignar prioridad presupuestal a la combinación con mayor retorno de la pauta (hoy, <strong>Mujer Metabólica × Lanzamiento</strong>, 9.34x).
            </li>
            <li>
              <strong>Revisar o pausar retorno &lt; 1.00:</strong> intervenir toda campaña con retorno por debajo de 1 (hoy, campaña <strong>Warm 09-11-2026 / META-AIR-2</strong> con 0.69x).
            </li>
            <li>
              <strong>Mantener producto de entrada:</strong> conservar <strong>Recetas AirFryer</strong> como <em>tripwire</em> mientras su retorno global permanezca ≥ 1.00 (hoy 1.33x), elevando su ticket mediante order bumps.{' '}
              <span className="font-mono text-[11px] font-semibold text-amber-800">[POR VALIDAR]</span>
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            6.2 Monitoreo, etiquetado UTM y umbral de re-entrenamiento
          </h3>
          <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4 leading-relaxed">
            <li>
              <strong>Actualización mensual controlada:</strong> recargar cada nueva exportación de Hotmart y Meta manteniendo el mismo filtro de estatus «Completo».
            </li>
            <li>
              <strong>Parametrización UTM obligatoria:</strong> etiquetar cada campaña (<code className="font-mono">src / sck</code>) para que Hotmart registre el origen de cada venta; hoy esas columnas están vacías.{' '}
              <span className="font-mono text-[11px] font-semibold text-amber-800">[DATO NO DISPONIBLE]</span>
            </li>
            <li>
              <strong>Regla práctica para re-correr modelos (lm / rpart):</strong> volver a entrenar regresión y árbol cuando existan <strong>&gt; 2 combinaciones</strong> y <strong>al menos 10 campañas por variable explicativa</strong>; entonces se reportarán R² ajustado y error en datos de prueba.{' '}
              <span className="font-mono text-[11px] font-semibold text-amber-800">[SUPUESTO]</span>
            </li>
          </ol>
        </div>
      </section>

      {/* Sección 7: Manejo Responsable de los Datos, Marco Legal y Referencias */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            7. Manejo responsable de los datos, marco legal y juicio humano
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Gobierno de datos, cumplimiento normativo y transparencia académica del proyecto.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-slate-600 leading-relaxed">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">7.1 Datos personales y minimización</div>
            <p>
              Las bases fuente contienen datos personales de compradores (nombre, correo, teléfono, documento, dirección). El sistema aplica minimización estricta: esas columnas no se leen ni procesan y todo cálculo opera exclusivamente sobre agregados.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">7.2 Marco legal (Colombia y Costa Rica)</div>
            <p>
              El tratamiento se enmarca en la <strong>Ley 1581 de 2012 (Colombia)</strong> bajo el principio de finalidad y en la <strong>Ley 8968 de 2011 (Costa Rica)</strong>, dado que la mayoría de compradores reside en Costa Rica (283 de 289 ventas del lanzamiento y 263 de 266 del evergreen según el documento).
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">7.3–7.4 Transparencia y juicio humano</div>
            <p>
              Todo supuesto se marca con <code className="font-mono">[SUPUESTO]</code> y <code className="font-mono">[POR VALIDAR]</code>. El ranking describe un período puntual: la decisión final de presupuesto permanece en manos del infoproductor. <em>El modelo informa la decisión; no la reemplaza.</em>
            </p>
          </div>
        </div>
        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
          <strong>Referencias del documento:</strong> Chapman, P. et al. (2000), <em>CRISP-DM 1.0: Step-by-step data mining guide</em>; Congreso de Colombia (2012), <em>Ley 1581 de 2012</em>; Asamblea Legislativa de Costa Rica (2011), <em>Ley 8968</em>; Martínez Gallego, H. A. (2026), <em>Material de clase de Introducción a la Analítica de Datos — Universidad del Rosario · EAFIT</em>.
        </div>
      </section>

      {/* Visualización del Código R Equivalente Completo */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Código R equivalente consolidado</h3>
            <p className="text-xs text-slate-500">
              Reproduce las Fases 2, 3 y 4 integrando el script descriptivo de clase y los modelos del documento CRISP-DM.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFullR((v) => !v)}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer"
          >
            {showFullR ? 'Ocultar script completo' : 'Mostrar script completo'}
          </button>
        </div>
        {showFullR && (
          <pre className="p-4 rounded-lg bg-slate-900 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{FULL_EQUIVALENT_R_SCRIPT}</code>
          </pre>
        )}
      </section>
    </PhaseFrame>
  );
};
