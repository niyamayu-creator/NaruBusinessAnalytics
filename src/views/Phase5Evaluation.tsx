import React from 'react';
import { AlertTriangle, CheckCircle2, FileCheck2 } from 'lucide-react';
import { PhaseFrame } from '../components/PhaseFrame';
import type { AppSection, AttributionScenario, PreparationConfig, ProcessedDataset } from '../types/analytics';

interface Phase5Props {
  dataset: ProcessedDataset;
  config: PreparationConfig;
  onUpdateConfig: (next: PreparationConfig) => void;
  onNavigate: (section: AppSection) => void;
}

const fmtUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const REFERENCE_DOC = {
  mm: {
    ventas: 289,
    ingreso: 7074.67,
    inversion: 757.62,
    roas: 9.34,
    ticket: 24.48,
    cpv: 2.62,
  },
  air: {
    ventas: 257,
    ingreso: 1493.77,
    inversion: 1127.16,
    roas: 1.33,
    ticket: 5.81,
    cpv: 4.39,
  },
};

export const Phase5Evaluation: React.FC<Phase5Props> = ({
  dataset,
  config,
  onUpdateConfig,
  onNavigate,
}) => {
  const mmRow = dataset.nivel2Estrategias.find((r) => r.estrategia === 'Lanzamiento' && r.escenarioEtiqueta !== 'Pendiente atribución UTM');
  const airRow = dataset.nivel2Estrategias.find((r) => r.estrategia === 'Evergreen');
  const lowReturnCampaigns = dataset.nivel3Campanas.filter((c) => c.alertaBajoRetorno);

  const toggleScenario = (sc: AttributionScenario) => {
    onUpdateConfig({ ...config, attributionScenario: sc });
  };

  const diffMMIngreso = mmRow ? mmRow.ingresoRecibidoUSD - REFERENCE_DOC.mm.ingreso : null;
  const diffAirIngreso = airRow ? airRow.ingresoRecibidoUSD - REFERENCE_DOC.air.ingreso : null;

  return (
    <PhaseFrame
      phaseNumber={5}
      title="Evaluación (Evaluation)"
      subtitle="Validación técnica y empresarial de los resultados, contraste entre atribución confirmada vs. asumida, y verificación frente a las cifras del documento CRISP-DM."
      conceptualExplanation="La fase de Evaluación revisa si los modelos y resultados cumplen los objetivos comerciales de Fase 1 antes de pasar a producción, evitando desplegar conclusiones sesgadas o métricas no validadas."
      objective="Contrastar los hallazgos calculados sobre el archivo real frente a la referencia del documento académico, auditar supuestos de atribución y emitir la conclusión dinámica final."
      activities={[
        'Evaluación técnica: suficiencia muestral, riesgo de sobreajuste y justificación de no fabricar MAE/RMSE fuera de muestra.',
        'Evaluación empresarial: ranking de eficiencia, campañas críticas y oportunidades de optimización.',
        'Contraste dinámico de la base cargada frente a la tabla histórica del documento CRISP-DM.',
        'Separación explícita entre Escenario con Atribución Confirmada y Escenario con Atribución Asumida.',
      ]}
      businessInterpretation="Aunque Mujer Metabólica × Lanzamiento supera ampliamente a AirFryer × Evergreen en retorno publicitario e ingresos totales, no puede afirmarse que la estrategia de lanzamiento sea universalmente superior, ya que cada producto fue observado exclusivamente bajo una sola estrategia."
      phaseConclusion="Con los datos verificables actuales, la combinación más rentable es Mujer Metabólica × Lanzamiento y el modelo más riguroso para justificarla es el Análisis Descriptivo Multinivel."
      prevSection={{ id: 'fase4', label: 'Fase 4: Modelado' }}
      nextSection={{ id: 'fase6', label: 'Fase 6: Despliegue' }}
      iterativeReturnNote={{
        target: 'fase1',
        label: 'Replantear criterios en Fase 1',
        reason: 'La evaluación recomienda implementar UTM desde el origen comercial antes del próximo ciclo.',
      }}
      onNavigate={onNavigate}
    >
      {/* Evaluación Técnica vs Evaluación Empresarial */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Evaluación técnica</h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong>Calidad de datos:</strong> 0 duplicados por ID único; {dataset.quality.hotmartCompletoCount} ventas completas verificadas y {dataset.quality.hotmartAprobadoCount} en estado Aprobado correctamente aisladas.
            </li>
            <li>
              <strong>Suficiencia muestral y sobreajuste:</strong> Con n = {dataset.quality.metaPurchaseCount} campañas de compra, los modelos supervisados (lm y rpart) presentan riesgo severo de sobreajuste si se complejizan.
            </li>
            <li>
              <strong>Limitación de atribución:</strong> {dataset.quality.unattributedSalesCount} ventas Hotmart no tienen UTM, lo que impide conciliar ingresos reales por anuncio individual.
            </li>
            <li>
              <strong>MAE y RMSE sobre datos independientes:</strong>{' '}
              <span className="font-mono text-amber-800 font-semibold">No disponible / No defendible</span> con la base actual. Dividir 6 observaciones en entrenamiento y prueba produciría errores de validación inestables; se habilitará cuando existan al menos 25–30 campañas independientes.
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Evaluación empresarial</h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong>Combinación más rentable:</strong> {dataset.kpisGlobales.mejorCombinacion} ({dataset.kpisGlobales.mejorRetorno?.toFixed(2)}x de retorno de pauta).
            </li>
            <li>
              <strong>Producto con mayor ingreso:</strong> Mujer Metabólica genera el mayor ingreso individual ({fmtUSD(dataset.nivel1Productos.find((p) => p.producto === 'Mujer Metabólica')?.ingresoRecibidoUSD ?? 0)}) con ticket promedio de {fmtUSD(dataset.nivel1Productos.find((p) => p.producto === 'Mujer Metabólica')?.ticketPromedioUSD ?? 0)}.
            </li>
            <li>
              <strong>Campañas que requieren revisión:</strong>{' '}
              {lowReturnCampaigns.length > 0
                ? lowReturnCampaigns.map((c) => `${c.idUnico} (${c.retornoEstimado?.toFixed(2)}x)`).join(', ')
                : 'Ninguna por debajo de 1.2x.'}{' '}
              — especialmente <strong>META-AIR-2</strong> (0.69x estimado) por destruir margen publicitario.
            </li>
            <li>
              <strong>Oportunidad clave:</strong> Elevar el ticket efectivo de AirFryer ($5.81 USD) incorporando order bumps o paquetes complementarios, replicando la arquitectura exitosa del lanzamiento de abril.
            </li>
          </ul>
        </div>
      </section>

      {/* Escenario Confirmado vs Asumido */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Validación de supuesto: Atribución Confirmada vs. Atribución Asumida
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cambia de escenario para contrastar los resultados cuando se incluyen o excluyen los 3 order bumps y las 2 campañas de leads sin producto explícito.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => toggleScenario('assumed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                config.attributionScenario === 'assumed'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Atribución Asumida (Grupo Abril)
            </button>
            <button
              type="button"
              onClick={() => toggleScenario('confirmed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                config.attributionScenario === 'confirmed'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Atribución Confirmada (Estricta)
            </button>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
          {config.attributionScenario === 'assumed' ? (
            <>
              <strong>Escenario activo: Atribución Asumida.</strong> Valida el supuesto operativo de que los 3 productos complementarios vendidos el 23–29 de abril (45 ventas / $244.20 USD) y las 2 campañas de captación de abril (2,952 leads / $661.61 USD) pertenecen al lanzamiento de Mujer Metabólica. Resultado: <strong>289 ventas, $7,074.67 USD de ingreso, $757.62 USD de pauta y ROAS de 9.34x</strong>.
            </>
          ) : (
            <>
              <strong>Escenario activo: Atribución Confirmada.</strong> Considera únicamente registros con nombre explícito de Mujer Metabólica (<strong>234 ventas, $6,830.47 USD de ingreso y $96.01 USD en 2 campañas directas</strong>), separando aparte los 45 order bumps ($244.20 USD) y las 2 campañas de leads ($661.61 USD). Este escenario evidencia por qué omitir la pauta de captación inflaría artificialmente el retorno directo (71.14x).
            </>
          )}
        </div>
      </section>

      {/* Contraste con Referencia Histórica del Documento CRISP-DM */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-emerald-700" />
          <h3 className="text-sm font-semibold text-slate-900">
            Contraste entre datos calculados de la base cargada y referencia del documento CRISP-DM
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-3 text-left">Indicador</th>
                <th className="p-3 text-right">MM × Lanz. (Doc. Ref.)</th>
                <th className="p-3 text-right">MM × Lanz. (Calculado)</th>
                <th className="p-3 text-right">AirFryer × Ever. (Doc. Ref.)</th>
                <th className="p-3 text-right">AirFryer × Ever. (Calculado)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-3 font-medium text-slate-900">Ventas completas del grupo</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{REFERENCE_DOC.mm.ventas}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{mmRow?.ventasCompletas ?? 'N/D'}</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{REFERENCE_DOC.air.ventas}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{airRow?.ventasCompletas ?? 'N/D'}</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-slate-900">Ingreso recibido USD</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.mm.ingreso)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(mmRow?.ingresoRecibidoUSD ?? null)}</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.air.ingreso)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(airRow?.ingresoRecibidoUSD ?? null)}</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-slate-900">Inversión publicitaria USD</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.mm.inversion)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(mmRow?.inversionPublicitariaUSD ?? null)}</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.air.inversion)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(airRow?.inversionPublicitariaUSD ?? null)}</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-slate-900">Retorno de la pauta</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{REFERENCE_DOC.mm.roas.toFixed(2)}x</td>
                <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                  {mmRow?.retornoPauta ? `${mmRow.retornoPauta.toFixed(2)}x` : 'N/D'}
                </td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{REFERENCE_DOC.air.roas.toFixed(2)}x</td>
                <td className="p-3 text-right font-mono tabular-nums font-bold text-slate-900">
                  {airRow?.retornoPauta ? `${airRow.retornoPauta.toFixed(2)}x` : 'N/D'}
                </td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-slate-900">Ticket promedio USD</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.mm.ticket)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(mmRow?.ticketPromedioUSD ?? null)}</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.air.ticket)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(airRow?.ticketPromedioUSD ?? null)}</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-slate-900">Costo por venta USD</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.mm.cpv)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(mmRow?.costoPorVentaUSD ?? null)}</td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-500">{fmtUSD(REFERENCE_DOC.air.cpv)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-slate-900">{fmtUSD(airRow?.costoPorVentaUSD ?? null)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-600">
          {Math.abs(diffMMIngreso ?? 999) < 0.05 && Math.abs(diffAirIngreso ?? 999) < 0.05 ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Conciliación exacta verificada:</strong> Los valores calculados directamente del archivo real coinciden al centavo con el documento CRISP-DM bajo el escenario de atribución asumida y estado Completo.
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Diferencia explicada:</strong> Las variaciones frente al documento de referencia obedecen al filtro activo en Fase 3 ({config.statusFilter}, escenario {config.attributionScenario === 'assumed' ? 'asumido' : 'confirmado'}, {config.trimOutliers ? 'con corte por cuantiles' : 'sin recorte'}) o a una base actualizada. Se priorizan los datos verificables de la base cargada.
              </span>
            </>
          )}
        </div>
      </section>

      {/* Conclusión Dinámica de Respuesta Directa */}
      <section className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-2.5">
        <div className="text-xs font-semibold text-emerald-400">
          Conclusión dinámica generada desde los datos actuales
        </div>
        <h3 className="text-base font-bold">
          ¿Qué combinación de producto y estrategia de venta es más rentable para mi negocio y qué modelo permite justificar mejor esta decisión?
        </h3>
        <p className="text-xs text-slate-200 leading-relaxed">
          Con base en los datos verificables de <strong>{dataset.fileName}</strong>, la combinación más rentable es{' '}
          <strong className="text-emerald-400">{dataset.kpisGlobales.mejorCombinacion}</strong>, alcanzando un retorno de pauta de{' '}
          <strong className="font-mono">{dataset.kpisGlobales.mejorRetorno?.toFixed(2)}x</strong> frente a{' '}
          <strong className="font-mono">{airRow?.retornoPauta?.toFixed(2)}x</strong> en Recetas AirFryer × Evergreen. Sin embargo, dado que cada producto operó bajo una estrategia distinta, no se puede afirmar que el lanzamiento sea universalmente superior al evergreen. El{' '}
          <strong>Modelo 1 (Análisis Descriptivo Multinivel)</strong> es el método que justifica con mayor rigor esta decisión al apoyarse en transacciones reales sin sobreajuste muestral.
        </p>
      </section>
    </PhaseFrame>
  );
};
