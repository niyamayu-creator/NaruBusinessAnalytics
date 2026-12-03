import React, { useState } from 'react';
import { PhaseFrame } from '../components/PhaseFrame';
import type { AppSection, ProcessedDataset } from '../types/analytics';

interface Phase1Props {
  dataset: ProcessedDataset;
  onNavigate: (section: AppSection) => void;
}

export const Phase1Business: React.FC<Phase1Props> = ({ dataset, onNavigate }) => {
  const [selectedStrategy, setSelectedStrategy] = useState<'lanzamiento' | 'evergreen'>('lanzamiento');

  const successCriteria = [
    {
      criterio: 'Comparabilidad',
      verificacion:
        'Todas las combinaciones se expresan con los mismos indicadores directos y la misma unidad (USD y razones), a partir de las mismas fuentes.',
    },
    {
      criterio: 'Retorno de la pauta',
      verificacion:
        'Se calcula ingreso recibido ÷ pauta para cada combinación; la combinación ganadora es la de mayor retorno.',
    },
    {
      criterio: 'Trazabilidad',
      verificacion:
        'Cada indicador puede rastrearse hasta el archivo y el cálculo que lo origina.',
    },
    {
      criterio: 'Accionabilidad',
      verificacion:
        'La recomendación indica qué combinación impulsar y cuál revisar o frenar en el próximo ciclo.',
    },
  ];

  const resourcesInventory = [
    {
      recurso: 'Datos de ventas',
      detalle:
        'Dos bases de Hotmart (historial de ventas), una por producto, con estatus, fecha, producto, moneda y facturación.',
    },
    {
      recurso: 'Datos de pauta',
      detalle:
        'Dos informes de campañas de Meta, uno por producto, con inversión, resultados y métricas de desempeño.',
    },
    {
      recurso: 'Costos operativos',
      detalle:
        'Un archivo con la estructura de costos fijos mensuales del equipo, usado como contexto del negocio.',
    },
    {
      recurso: 'Herramientas analíticas',
      detalle:
        'Motor estadístico en la aplicación web y scripts reproducibles en R / Python (pandas) para cálculo y graficación.',
    },
  ];

  const assumptionsAndRestrictions = [
    {
      tipo: '[SUPUESTO]',
      enunciado:
        'La estrategia de cada producto se infiere de la distribución temporal de sus ventas: concentración en pocos días => Lanzamiento; ventas sostenidas por meses => Evergreen. [POR VALIDAR con el experto]',
    },
    {
      tipo: '[SUPUESTO]',
      enunciado:
        'La pauta reportada en cada informe de Meta corresponde en su totalidad al producto de ese informe durante el período observado.',
    },
    {
      tipo: '[RESTRICCIÓN]',
      enunciado:
        'No se estima margen neto real: la rentabilidad se mide solo con indicadores directos observables (sin supuestos de coproducción ni impuestos).',
    },
    {
      tipo: '[RESTRICCIÓN]',
      enunciado:
        'Solo se consideran ventas con estatus «Completo». Las ventas en otros estatus se excluyen del cálculo de ingreso.',
    },
    {
      tipo: '[RESTRICCIÓN]',
      enunciado:
        'No se usan datos personales de compradores (nombre, correo, teléfono, documento, dirección): el análisis trabaja solo con agregados.',
    },
  ];

  const risksAndContingencies = [
    {
      riesgo: 'Atribución imperfecta de la pauta al producto',
      contingencia:
        'Documentar el supuesto y validar con el experto; reportar el retorno como indicador de pauta, no como margen neto.',
    },
    {
      riesgo: 'Volumen limitado (dos combinaciones: un lanzamiento y un evergreen)',
      contingencia:
        'Entregar análisis descriptivo sólido y diseño de modelo; no forzar un modelo predictivo sin datos suficientes.',
    },
    {
      riesgo: 'Diferencias de moneda entre ventas (CRC, USD, MXN, GTQ)',
      contingencia:
        'Normalizar toda la facturación en la moneda base USD del reporte de Hotmart antes de agregar.',
    },
    {
      riesgo: 'Comparar estrategias de naturaleza distinta',
      contingencia:
        'Usar indicadores de eficiencia (razones), no solo totales, para que el lanzamiento y el evergreen sean comparables.',
    },
  ];

  return (
    <PhaseFrame
      phaseNumber={1}
      title="Entendimiento del Negocio (Business Understanding)"
      subtitle="Capa de decisión de negocio para infoproductores en etapa de escala: contexto de Naru, pregunta rectora, criterios de éxito y separación entre retorno de pauta y margen neto."
      conceptualExplanation="La primera fase de CRISP-DM traduce una necesidad gerencial real en un problema analítico estructurado, estableciendo métricas observables, convenciones de transparencia ([SUPUESTO], [POR VALIDAR], [DATO NO DISPONIBLE]), alcance y restricciones antes de modelar datos."
      objective="Dotar al infoproductor de una vista comparable «producto × estrategia» que identifique qué combinación es más rentable para concentrar el presupuesto de pauta en la ganadora y revisar o frenar la de menor retorno en el próximo ciclo."
      activities={[
        'Diagnóstico del negocio en etapa de escala: datos dispersos entre Hotmart, Meta Ads y estructura de costos fijos.',
        'Formulación de la pregunta de negocio y descomposición operativa mediante ranking por retorno de la pauta.',
        'Definición de los 4 criterios de éxito del negocio (Comparabilidad, Retorno de la pauta, Trazabilidad, Accionabilidad).',
        'Inventario de recursos, supuestos de trabajo [SUPUESTO], puntos [POR VALIDAR] y restricciones de privacidad.',
        'Establecimiento de objetivos de minería de datos, criterios de éxito técnico y rol contextual de los costos operativos.',
      ]}
      businessInterpretation="Diferenciar los indicadores directos observables (retorno de la pauta = ingreso recibido ÷ inversión en publicidad) del margen neto corporativo evita supuestos arbitrarios de coproducción o impuestos, y explica por qué el presupuesto de pauta es la palanca de corto plazo que sostiene la estructura fija."
      phaseConclusion="El proyecto queda acotado a comparar Mujer Metabólica × Lanzamiento frente a Recetas AirFryer × Evergreen bajo indicadores directos comparables en USD, documentando explícitamente la inferencia de estrategia y la atribución grupal hasta validarlos con el experto."
      prevSection={{ id: 'dashboard', label: 'Volver al Dashboard Ejecutivo' }}
      nextSection={{ id: 'fase2', label: 'Fase 2: Entendimiento de los Datos' }}
      onNavigate={onNavigate}
    >
      {/* Contexto, Modelo Comercial y Pregunta de Negocio */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3.5">
          <div className="text-[11px] font-medium text-emerald-700">
            Proyecto CRISP-DM · Maestría Universidad del Rosario · EAFIT · Prof. Hugo A. Martínez Gallego
          </div>
          <h3 className="text-sm font-semibold text-slate-900">1.1 Contexto de Naru en etapa de escala</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Un infoproductor en etapa de escala como <strong>Naru</strong> vende productos digitales (cursos,
            guías, recetarios) mediante <strong>Hotmart</strong> y publicidad pagada en <strong>Meta Ads</strong>,
            operando varios productos y estrategias en paralelo —lanzamientos puntuales y ventas permanentes
            (<em>evergreen</em>)— con un equipo de costos mensuales fijos.
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            El problema no es la falta de datos: las plataformas registran cada venta y cada dólar invertido, pero
            viven dispersos en archivos separados. Sin una vista unificada comparable, las decisiones sobre dónde
            asignar el presupuesto publicitario se toman por intuición.
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>1.2 Objetivo del negocio:</strong> concentrar el presupuesto de pauta y el esfuerzo del equipo en
            la combinación de mayor retorno y revisar o frenar la de menor retorno en el próximo ciclo.
          </p>
        </div>

        <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-3.5">
          <h3 className="text-sm font-semibold text-emerald-400">1.3 Pregunta de negocio y alcance de medición</h3>
          <div className="p-4 rounded-lg bg-slate-800 border border-slate-700">
            <div className="text-[11px] text-slate-400">Pregunta rectora del proyecto</div>
            <div className="mt-1 text-base font-semibold text-white">
              «¿Qué combinación de producto y estrategia de venta es más rentable para mi negocio?»
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Alcance de la medición:</strong> la rentabilidad se mide con <strong>indicadores directos observables</strong>{' '}
            (sin estimar margen neto real, que exigiría supuestos de coproducción, impuestos y prorrateos no
            verificables). El indicador principal es el <strong>retorno de la pauta</strong> (ingreso recibido ÷
            inversión en publicidad), acompañado de ingreso recibido, ticket promedio, costo por venta y conversión.
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Descomposición operativa:</strong> construir un cuadro comparable «producto × estrategia» y
            ordenar de mayor a menor retorno de la pauta; el primer lugar del ranking responde la pregunta.
          </p>
        </div>
      </section>

      {/* Tabla 1: Criterios de Éxito del Negocio + Objetivos de Minería (Tabla 6) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            1.4 Criterios de éxito del negocio (Tabla 1 del documento)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2.5 text-left w-36">Criterio</th>
                  <th className="p-2.5 text-left">Cómo se verifica</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {successCriteria.map((row) => (
                  <tr key={row.criterio}>
                    <td className="p-2.5 font-semibold text-slate-900 align-top">{row.criterio}</td>
                    <td className="p-2.5 align-top leading-relaxed">{row.verificacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            1.9 Objetivos de minería de datos y criterios técnicos (Tabla 6)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-2.5 text-left">Objetivo de minería</th>
                  <th className="p-2.5 text-left">Criterio de éxito técnico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900 align-top">
                    Construir un dataset único «producto × estrategia» con indicadores directos
                  </td>
                  <td className="p-2.5 align-top leading-relaxed">
                    Reúne las cuatro fuentes transaccionales en una tabla comparable, sin datos personales.
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900 align-top">
                    Calcular y ordenar el retorno de la pauta por combinación
                  </td>
                  <td className="p-2.5 align-top leading-relaxed">
                    El ranking se reproduce exactamente a partir de los datos y cálculos documentados.
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold text-slate-900 align-top">
                    Diseñar un modelo que explique el retorno de la pauta
                  </td>
                  <td className="p-2.5 align-top leading-relaxed">
                    Especificación de variable objetivo y explicativas lista; métricas confirmatorias en «—» hasta contar con más ciclos.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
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
              1.7 Terminología operativa: diferencia mecánica entre venta concentrada en ventana corta y venta continua.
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
                <div className="mt-1 text-sm font-semibold text-slate-900">Ventana corta (1 semana)</div>
                <p className="mt-1 text-xs text-slate-600">
                  289 ventas concentradas del 23 al 29 de abril de 2026 tras captación previa de leads.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Arquitectura de oferta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Producto ancla + Order Bumps</div>
                <p className="mt-1 text-xs text-slate-600">
                  Mujer Metabólica ($29.19 recibido) + 3 complementos ($4.44 c/u); ticket grupal $24.48.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Estructura de pauta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">2 Compra + 2 Captación Leads</div>
                <p className="mt-1 text-xs text-slate-600">
                  2,952 leads captados ($661.61; $0.20–$0.25/lead) + pauta directa ($96.01).
                </p>
              </div>
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-emerald-800">Ventaja / Riesgo</div>
                <div className="mt-1 text-sm font-semibold text-emerald-900">Retorno 9.34x · Alta concentración</div>
                <p className="mt-1 text-xs text-emerald-800">
                  El embudo convierte 289 ventas frente a solo 18 atribuidas directo por Meta.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Ventana temporal</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Sostenida (4 meses)</div>
                <p className="mt-1 text-xs text-slate-600">
                  257 ventas «Completo» distribuidas entre agosto y noviembre de 2026 sin picos de cierre.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Arquitectura de oferta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Producto de entrada (tripwire)</div>
                <p className="mt-1 text-xs text-slate-600">
                  50 Recetas AirFryer ($5.81 promedio recibido tras comisiones Hotmart).
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Estructura de pauta</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">4 Campañas de compra directa</div>
                <p className="mt-1 text-xs text-slate-600">
                  Frío, Templado (26-08) y Cold, Warm (09-11) con $1,127.16 USD invertidos.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                <div className="text-[11px] text-amber-800">Ventaja / Riesgo</div>
                <div className="mt-1 text-sm font-semibold text-amber-900">Retorno 1.33x · Margen estrecho</div>
                <p className="mt-1 text-xs text-amber-800">
                  Aporta recurrencia, pero su ticket bajo ($5.81) queda cerca del costo por venta ($4.39).
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Recursos (Tabla 2) + Costos Operativos como Contexto (1.8) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            1.5 Inventario de recursos disponibles (Tabla 2)
          </h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-2.5 text-left w-36">Recurso</th>
                <th className="p-2.5 text-left">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {resourcesInventory.map((r) => (
                <tr key={r.recurso}>
                  <td className="p-2.5 font-semibold text-slate-900 align-top">{r.recurso}</td>
                  <td className="p-2.5 align-top leading-relaxed">{r.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            1.8 Costos operativos como contexto vs. Retorno de pauta
          </h3>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-900">
            Retorno de la pauta = Ingreso recibido (ventas «Completo») ÷ Inversión en pauta (USD)
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            El equipo opera con costos fijos mensuales (personal, herramientas y reservas) que suman{' '}
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              ${dataset.totalCostoEmpresaUSD.toLocaleString('es-CO', { minimumFractionDigits: 2 })} USD/mes
            </span>{' '}
            a nivel corporativo (<span className="font-mono font-semibold tabular-nums">${dataset.totalCostoProyectoUSD.toFixed(2)} USD/mes</span>{' '}
            prorrateados por proyecto activo).
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Estos costos <strong>no entran en la medición de rentabilidad directa</strong>, pero explican por qué es
            crítico concentrar la pauta en la combinación ganadora: cada ciclo debe sostener una estructura fija y el
            presupuesto publicitario es la palanca de corto plazo que el infoproductor sí controla.
          </p>
        </div>
      </section>

      {/* Supuestos y Restricciones (Tabla 3) + Riesgos y Contingencias (Tabla 4) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Supuestos de trabajo y restricciones del análisis (Tabla 3)
          </h3>
          <div className="space-y-2.5">
            {assumptionsAndRestrictions.map((item, i) => (
              <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <span
                  className={`font-mono text-[11px] font-semibold mr-2 ${
                    item.tipo === '[SUPUESTO]' ? 'text-amber-800' : 'text-slate-900'
                  }`}
                >
                  {item.tipo}
                </span>
                <span>{item.enunciado}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            1.6 Riesgos y contingencias (Tabla 4)
          </h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-2.5 text-left">Riesgo</th>
                <th className="p-2.5 text-left">Contingencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {risksAndContingencies.map((rc) => (
                <tr key={rc.riesgo}>
                  <td className="p-2.5 font-semibold text-slate-900 align-top">{rc.riesgo}</td>
                  <td className="p-2.5 align-top leading-relaxed">{rc.contingencia}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PhaseFrame>
  );
};
