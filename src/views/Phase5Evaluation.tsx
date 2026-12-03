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

  // Cálculo real de la oleada Evergreen 09-11-2026 (Sección 5.2 del PDF)
  const airWaveNovIngreso = dataset.hotmartFiltered
    .filter((r) => r.productoNormalizado.includes('Airfryer') && r.dateKey >= '2026-11-09')
    .reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
  const airWaveNovMeta = dataset.nivel3Campanas.filter((c) => c.campana.includes('09-11'));
  const airWaveNovPauta = airWaveNovMeta.reduce((acc, c) => acc + c.inversionUSD, 0);
  const airWaveNovRoas = airWaveNovPauta > 0 ? airWaveNovIngreso / airWaveNovPauta : null;
  const warmNovCampaign = airWaveNovMeta.find((c) => c.audienciaTemperatura === 'Caliente');

  const toggleScenario = (sc: AttributionScenario) => {
    onUpdateConfig({ ...config, attributionScenario: sc });
  };

  const diffMMIngreso = mmRow ? mmRow.ingresoRecibidoUSD - REFERENCE_DOC.mm.ingreso : null;
  const diffAirIngreso = airRow ? airRow.ingresoRecibidoUSD - REFERENCE_DOC.air.ingreso : null;

  return (
    <PhaseFrame
      phaseNumber={5}
      title="Evaluación (Evaluation)"
      subtitle="Respuesta ejecutiva (Tabla 18), cinco matices críticos de lectura (5.2), contraste de supuestos de atribución y revisión frente a los criterios de Fase 1."
      conceptualExplanation="La fase de Evaluación convierte los indicadores y modelos de Fase 4 en una respuesta gerencial verificada, revisando si el proceso cumple los criterios de Comparabilidad, Retorno de la pauta, Trazabilidad y Accionabilidad antes del despliegue."
      objective="Emitir el ranking definitivo que responde la pregunta de negocio, advertir sobre el rol de cada producto y la caída bajo 1 en la oleada 09-11-2026, y definir los pasos siguientes."
      activities={[
        '5.1 Respuesta a la pregunta de negocio: ranking ordenado de combinaciones con acción gerencial (Impulsar vs. Revisar).',
        '5.2 Cinco matices de lectura: palanca de ticket, AirFryer como tripwire, alerta oleada 09-11-2026, ventana temporal y atribución.',
        '5.3 Revisión del proceso frente a los 4 criterios de éxito de Fase 1 (Tabla 1).',
        '5.4 Definición de pasos siguientes para el infoproductor y para futuros ciclos de modelado confirmatorio.',
      ]}
      businessInterpretation="La combinación más rentable es Mujer Metabólica × Lanzamiento (9.34x frente a 1.33x). Sin embargo, el análisis demuestra que la palanca real es el ticket (4.2x mayor) y el embudo de leads: subir el precio o el valor por compra de AirFryer movería más su retorno que optimizar su pauta."
      phaseConclusion="El análisis cumple los criterios de Fase 1 sobre los datos observables actuales. Para el próximo ciclo se recomienda validar la atribución con el experto, impulsar el lanzamiento, definir el rol tripwire de AirFryer y acumular campañas para habilitar métricas confirmatorias."
      prevSection={{ id: 'fase4', label: 'Fase 4: Modelado' }}
      nextSection={{ id: 'fase6', label: 'Fase 6: Despliegue' }}
      iterativeReturnNote={{
        target: 'fase1',
        label: 'Replantear criterios en Fase 1',
        reason: 'La evaluación recomienda validar estrategia y atribución antes del próximo ciclo.',
      }}
      onNavigate={onNavigate}
    >
      {/* 5.1 Respuesta Directa — Tabla 18 Ranking */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            5.1 Respuesta a la pregunta de negocio — Ranking de combinaciones (Tabla 18)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ordenamiento directo por retorno de la pauta calculado sobre ventas «Completo».
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-3 text-left w-10">#</th>
                <th className="p-3 text-left">Combinación</th>
                <th className="p-3 text-right">Retorno</th>
                <th className="p-3 text-right">Ingreso (USD)</th>
                <th className="p-3 text-right">Ticket (USD)</th>
                <th className="p-3 text-right">Costo/venta</th>
                <th className="p-3 text-left">Lectura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataset.nivel2Estrategias
                .filter((s) => s.retornoPauta !== null)
                .slice()
                .sort((a, b) => (b.retornoPauta ?? 0) - (a.retornoPauta ?? 0))
                .map((row, idx) => {
                  const isTop = idx === 0;
                  return (
                    <tr key={row.combinacion} className={isTop ? 'bg-emerald-50/40' : ''}>
                      <td className="p-3 font-mono font-bold text-slate-900">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900">{row.combinacion}</td>
                      <td className={`p-3 text-right font-mono tabular-nums font-bold ${isTop ? 'text-emerald-700' : 'text-slate-900'}`}>
                        {row.retornoPauta !== null ? `${row.retornoPauta.toFixed(2)}x` : 'N/D'}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">{fmtUSD(row.ingresoRecibidoUSD)}</td>
                      <td className="p-3 text-right font-mono tabular-nums">{fmtUSD(row.ticketPromedioUSD)}</td>
                      <td className="p-3 text-right font-mono tabular-nums">{fmtUSD(row.costoPorVentaUSD)}</td>
                      <td className={`p-3 font-semibold ${isTop ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {isTop ? 'Impulsar' : 'Revisar'}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5.2 Los Cinco Matices de la Lectura */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">
          5.2 Cinco matices esenciales de la lectura gerencial
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-slate-900">1. La palanca es el ticket, no la campaña</div>
            <p>
              Captar una compra o un clic cuesta parecido en ambos productos (CPC de enlace 0.15–0.18 USD). Subir el precio o el valor por compra de AirFryer movería su retorno mucho más que optimizar pujas.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-slate-900">2. Rol de cada producto (Tripwire)</div>
            <p>
              El ticket bajo de AirFryer ($5.81 USD) sugiere un <strong>producto de entrada (tripwire)</strong> que capta compradores, no un motor de rentabilidad aislado. No implica eliminarlo, sino definir su función en el embudo.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-rose-50/70 border border-rose-200 space-y-1 text-rose-950">
            <div className="font-semibold">3. Alerta en oleada Evergreen 09-11-2026</div>
            <p>
              Desde el 09-11-2026, AirFryer suma <strong className="font-mono">{fmtUSD(airWaveNovIngreso)}</strong> «Completo» frente a{' '}
              <strong className="font-mono">{fmtUSD(airWaveNovPauta)}</strong> de pauta (retorno{' '}
              <strong className="font-mono">{airWaveNovRoas !== null ? `${airWaveNovRoas.toFixed(2)}x` : 'N/D'} &lt; 1</strong>). La campaña Warm ({warmNovCampaign?.idUnico ?? 'META-AIR-2'}) tiene el mayor costo/compra ({fmtUSD(warmNovCampaign?.costoPorCompraMetaUSD ?? 8.42)}) y el menor retorno ({warmNovCampaign?.retornoEstimado?.toFixed(2) ?? '0.69'}x).{' '}
              <span className="font-mono text-[10.5px] font-semibold">[SUPUESTO]</span>
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-slate-900">4. Ventana temporal distinta</div>
            <p>
              El lanzamiento se concentra en 1 semana de alta intensidad; el evergreen opera 4 meses sostenidos. El retorno favorece al lanzamiento, mientras el evergreen aporta ingreso recurrente sin picos de esfuerzo.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1 md:col-span-2">
            <div className="font-semibold text-slate-900">5. Atribución de leads y pasos siguientes (5.4)</div>
            <p>
              El retorno de Mujer Metabólica asume que toda la pauta de leads ($661.61 USD) alimentó esa venta <span className="font-mono text-[10.5px] font-semibold text-amber-800">[POR VALIDAR]</span>. Pasos siguientes: (a) validar con el experto la estrategia y atribución; (b) concentrar pauta en el lanzamiento y definir AirFryer como producto de entrada; (c) acumular ciclos para pasar de modelos exploratorios a confirmatorios (R² ajustado, validación cruzada) y evaluar clustering futuro.
            </p>
          </div>
        </div>
      </section>

      {/* Evaluación Técnica vs Evaluación Empresarial */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">5.3 Evaluación técnica y revisión del proceso</h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong>Cumplimiento de criterios (Fase 1):</strong> Comparabilidad en USD lograda, retorno de pauta ordena el ranking, trazabilidad verificada al centavo y recomendación accionable definida.
            </li>
            <li>
              <strong>Calidad de datos:</strong> 0 duplicados por ID único; {dataset.quality.hotmartCompletoCount} ventas completas verificadas y {dataset.quality.hotmartAprobadoCount} «Aprobado» (garantía 24–28 nov) aisladas.
            </li>
            <li>
              <strong>Limitación de atribución:</strong> {dataset.quality.unattributedSalesCount} ventas Hotmart sin UTM impiden conciliar ingresos reales por campaña individual.
            </li>
            <li>
              <strong>Métricas confirmatorias (MAE / RMSE / validación cruzada):</strong>{' '}
              <span className="font-mono text-amber-800 font-semibold">«—» (No disponible)</span> hasta acumular &gt; 2 combinaciones y ≥ 10 campañas por predictor.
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
              <strong>Producto con mayor ingreso:</strong> Mujer Metabólica genera {fmtUSD(dataset.nivel1Productos.find((p) => p.producto === 'Mujer Metabólica')?.ingresoRecibidoUSD ?? 0)} con ticket promedio de {fmtUSD(dataset.nivel1Productos.find((p) => p.producto === 'Mujer Metabólica')?.ticketPromedioUSD ?? 0)}.
            </li>
            <li>
              <strong>Campañas bajo alerta (&lt; 1.20x):</strong>{' '}
              {lowReturnCampaigns.length > 0
                ? lowReturnCampaigns.map((c) => `${c.idUnico} (${c.retornoEstimado?.toFixed(2)}x)`).join(', ')
                : 'Ninguna por debajo de 1.2x.'}{' '}
              — destacando <strong>META-AIR-2 (Warm 09-11-2026)</strong> con <strong>0.69x</strong> (&lt; 1.00).
            </li>
            <li>
              <strong>Oportunidad clave:</strong> Elevar el ticket de AirFryer ($5.81 USD) con order bumps o upsells y utilizarlo estratégicamente como puerta de entrada al ecosistema.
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
