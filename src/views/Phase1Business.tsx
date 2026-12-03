import React, { useState } from 'react';
import { PhaseFrame } from '../components/PhaseFrame';
import type { AppSection, ProcessedDataset } from '../types/analytics';

interface Phase1Props {
  dataset: ProcessedDataset;
  onNavigate: (section: AppSection) => void;
}

export const Phase1Business: React.FC<Phase1Props> = ({ dataset, onNavigate }) => {
  const [selectedStrategy, setSelectedStrategy] = useState<'lanzamiento' | 'evergreen'>('lanzamiento');

  return (
    <PhaseFrame
      phaseNumber={1}
      title="Entendimiento del Negocio (Business Understanding)"
      subtitle="Definición del contexto comercial de Naru, la pregunta central de rentabilidad, los objetivos de minería de datos y la distinción entre retorno de pauta y rentabilidad neta."
      conceptualExplanation="La primera fase de CRISP-DM traduce una necesidad gerencial real en un problema analítico estructurado, estableciendo métricas de éxito, alcance y restricciones antes de modelar datos."
      objective="Determinar qué combinación de producto digital y estrategia comercial (Lanzamiento vs. Evergreen) genera mayor eficiencia publicitaria para orientar la asignación presupuestal de Naru."
      activities={[
        'Relevamiento del modelo de negocio de Naru como infoproductor digital en Hotmart y Meta Ads.',
        'Formulación de la pregunta de negocio y desglose en objetivos comerciales y de minería de datos.',
        'Definición del indicador principal (Retorno de la pauta = Ingreso recibido / Inversión publicitaria).',
        'Separación conceptual entre eficiencia publicitaria (ROAS) y rentabilidad neta corporativa.',
        'Identificación de riesgos de atribución, supuestos de lanzamiento y restricciones muestrales.',
      ]}
      businessInterpretation="Diferenciar el retorno de la pauta (eficiencia directa de Meta Ads sobre ingreso recibido en Hotmart) de la rentabilidad neta empresarial evita decisiones erróneas al mezclar gastos fijos de estructura corporativa con el desempeño específico de un embudo."
      phaseConclusion="El negocio requiere comparar Mujer Metabólica × Lanzamiento frente a Recetas AirFryer × Evergreen bajo un marco riguroso que evite atribuir ventas sin respaldo UTM y documente explícitamente el supuesto sobre productos complementarios."
      prevSection={{ id: 'dashboard', label: 'Volver al Dashboard Ejecutivo' }}
      nextSection={{ id: 'fase2', label: 'Fase 2: Entendimiento de los Datos' }}
      onNavigate={onNavigate}
    >
      {/* Contexto, Modelo Comercial y Pregunta de Negocio */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Contexto de Naru y modelo de infoproductos</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Naru</strong> es un negocio digital de infoproductos orientados a salud, metabolismo y
            alimentación práctica comercializados a través de <strong>Hotmart</strong> (procesador de pagos y
            liquidación multi-moneda) y promovidos mediante pauta pagada en <strong>Meta Ads</strong>.
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            El portafolio analizado combina un producto de ticket medio-alto vendido en evento puntual de
            lanzamiento (<em>Mujer Metabólica</em> junto con tres <em>order bumps</em>: Restauración
            Intestinal, Cenas Antiinflamatorias e Infusiones Liberadoras) y un recetario de bajo ticket en
            venta continua (<em>50 Recetas Fáciles y Saludables en Airfryer</em>).
          </p>
        </div>

        <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-emerald-400">Problema y pregunta de negocio</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Sin una metodología unificada, los reportes separados de Hotmart y Meta Ads generan confusión
            entre valor pagado por el cliente vs. ingreso recibido, y entre campañas de compra directa vs.
            campañas de captación de leads.
          </p>
          <div className="p-4 rounded-lg bg-slate-800 border border-slate-700">
            <div className="text-[11px] text-slate-400">Pregunta rectora del proyecto</div>
            <div className="mt-1 text-base font-semibold text-white">
              ¿Qué combinación de producto y estrategia de venta es más rentable para mi negocio?
            </div>
          </div>
        </div>
      </section>

      {/* Objetivos Comerciales, Minería de Datos y Criterios de Éxito */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">Objetivos comerciales</h3>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li>Identificar la combinación producto × estrategia con mayor retorno por cada dólar invertido en pauta.</li>
            <li>Comparar ticket promedio, costo por venta y volumen de ingresos entre Lanzamiento y Evergreen.</li>
            <li>Definir recomendaciones accionables para reasignar presupuesto publicitario y optimizar campañas con bajo retorno.</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">Objetivos de minería de datos</h3>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li>Unificar y depurar los registros de Hotmart, Meta Ads y costos operativos manteniendo trazabilidad.</li>
            <li>Calcular KPIs multinivel (producto, grupo estratégico y campaña) con estadística descriptiva reproducible.</li>
            <li>Evaluar comparativamente 3 enfoques: Análisis Descriptivo, Regresión Lineal (lm) y Árbol de Regresión (rpart).</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">Criterios de éxito</h3>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li><strong>Comercial:</strong> Responder con evidencia verificable qué estrategia priorizar y cuánto excedente genera tras pauta.</li>
            <li><strong>Analítico:</strong> No inventar datos ni atribuir ventas sin respaldo, seleccionando el modelo más honesto y defendible frente a las limitaciones reales.</li>
          </ul>
        </div>
      </section>

      {/* Comparativa Visual: Lanzamiento vs Evergreen */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Comparativa visual: Estrategia de Lanzamiento vs. Estrategia Evergreen
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Selecciona una estrategia para inspeccionar su mecánica comercial y comportamiento en Naru.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedStrategy('lanzamiento')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                selectedStrategy === 'lanzamiento'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Estrategia Lanzamiento
            </button>
            <button
              type="button"
              onClick={() => setSelectedStrategy('evergreen')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                selectedStrategy === 'evergreen'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Estrategia Evergreen
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {selectedStrategy === 'lanzamiento' ? (
            <>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Ventana temporal</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Pico concentrado (Abril 2026)</div>
                <p className="mt-1 text-xs text-slate-600">Captación previa de leads + apertura de carrito del 23 al 29 de abril.</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Arquitectura de oferta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Producto ancla + Order Bumps</div>
                <p className="mt-1 text-xs text-slate-600">Mujer Metabólica ($29.19 recibido) + 3 complementos ($4.44 c/u).</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Estructura de pauta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">2 Compra + 2 Captación Leads</div>
                <p className="mt-1 text-xs text-slate-600">2,952 leads captados ($661.61) y retargeting caliente ($96.01).</p>
              </div>
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-emerald-800">Ventaja / Riesgo</div>
                <div className="mt-1 text-sm font-semibold text-emerald-900">Alto ROAS, alta concentración</div>
                <p className="mt-1 text-xs text-emerald-800">Exige esfuerzo intenso de producción y depende de un único ciclo observado.</p>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Ventana temporal</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Flujo continuo (Ago–Nov 2026)</div>
                <p className="mt-1 text-xs text-slate-600">Ventas diarias constantes sin cierres de carrito ni evento en vivo.</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Arquitectura de oferta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Ticket bajo directo</div>
                <p className="mt-1 text-xs text-slate-600">50 Recetas AirFryer ($5.81 promedio recibido tras comisiones).</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Estructura de pauta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">4 Campañas de conversión directa</div>
                <p className="mt-1 text-xs text-slate-600">Tráfico frío y templado optimizado a compra ($1,127.16 invertidos).</p>
              </div>
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                <div className="text-[11px] text-amber-800">Ventaja / Riesgo</div>
                <div className="mt-1 text-sm font-semibold text-amber-900">Previsibilidad vs. margen estrecho</div>
                <p className="mt-1 text-xs text-amber-800">Ticket bajo ($5.81) deja poco margen frente al costo por venta ($4.39).</p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Indicador Principal vs Rentabilidad Neta + Riesgos/Restricciones */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Retorno de la pauta vs. Rentabilidad neta empresarial
          </h3>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-900">
            Retorno de la pauta (ROAS) = Ingreso recibido (Facturación bruta USD) / Inversión publicitaria Meta USD
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            El <strong>retorno de la pauta</strong> mide cuántas veces se recupera la inversión en Meta Ads
            antes de gastos fijos operativos. Por su parte, la <strong>rentabilidad neta empresarial</strong>{' '}
            involucra costos fijos mensuales de estructura (nómina, software, legal, impuestos), los cuales en
            la base suman <span className="font-mono font-semibold">${dataset.totalCostoEmpresaUSD.toLocaleString('es-CO', { minimumFractionDigits: 2 })} USD/mes</span>{' '}
            a nivel corporativo (<span className="font-mono font-semibold">${dataset.totalCostoProyectoUSD.toFixed(2)} USD/mes</span> prorrateados por proyecto)
            y no deben descontarse arbitrariamente de campañas puntuales sin un centro de costos completo.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Alcance, riesgos, supuestos y restricciones
          </h3>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li><strong>Restricción de diseño observacional:</strong> Cada producto fue probado bajo una sola estrategia (no existe Mujer Metabólica en Evergreen ni AirFryer en Lanzamiento).</li>
            <li><strong>Riesgo de atribución:</strong> Hotmart no trae UTM por campaña; la vinculación a nivel campaña requiere estimar retornos con base en compras Meta × ticket del producto.</li>
            <li><strong>Supuesto clave a validar:</strong> Los 3 order bumps de abril y las 2 campañas de leads sin producto explícito pertenecen al lanzamiento de Mujer Metabólica.</li>
          </ul>
        </div>
      </section>
    </PhaseFrame>
  );
};
