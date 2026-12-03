import React from 'react';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import type { AppSection, ProcessedDataset } from '../types/analytics';

interface ConclusionsViewProps {
  dataset: ProcessedDataset;
  onNavigate: (section: AppSection) => void;
}

const fmtUSD = (v: number | null) =>
  v === null
    ? 'N/D'
    : `$${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ConclusionsView: React.FC<ConclusionsViewProps> = ({ dataset, onNavigate }) => {
  const mm = dataset.nivel2Estrategias.find(
    (s) => s.estrategia === 'Lanzamiento' && s.escenarioEtiqueta !== 'Pendiente atribución UTM'
  );
  const air = dataset.nivel2Estrategias.find((s) => s.estrategia === 'Evergreen');

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-emerald-700">
          Sustentación Académica y Gerencial · Maestría Universidad del Rosario · EAFIT · Prof. Hugo A. Martínez Gallego
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Conclusiones Finales — Capa de Decisión para Infoproductores
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Síntesis dinámica generada a partir de {dataset.quality.totalRows} registros reales de{' '}
          {dataset.fileName} (solo ventas «Completo»), integrando rigor estadístico, trazabilidad de supuestos y manejo responsable de datos.
        </p>
      </div>

      {/* Respuesta Directa */}
      <section className="bg-slate-900 text-white rounded-xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <Compass className="w-4 h-4" />
          <span>Respuesta a la pregunta de negocio</span>
        </div>
        <h2 className="text-xl font-bold">
          {dataset.kpisGlobales.mejorCombinacion} es la combinación más rentable observada ({dataset.kpisGlobales.mejorRetorno?.toFixed(2)}x de retorno de la pauta).
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Con {mm?.ventasCompletas ?? 0} ventas completas e ingresos recibidos de{' '}
          <strong className="text-white font-mono">{fmtUSD(mm?.ingresoRecibidoUSD ?? null)}</strong> frente a{' '}
          <strong className="text-white font-mono">{fmtUSD(mm?.inversionPublicitariaUSD ?? null)}</strong> de inversión Meta en una semana, el lanzamiento genera un excedente post-pauta de{' '}
          <strong className="text-emerald-400 font-mono">{fmtUSD(mm?.excedenteDespuesPautaUSD ?? null)}</strong> (ticket promedio{' '}
          {fmtUSD(mm?.ticketPromedioUSD ?? null)}, costo/venta {fmtUSD(mm?.costoPorVentaUSD ?? null)}). En contraste, Recetas AirFryer × Evergreen logra{' '}
          {air?.ventasCompletas ?? 0} ventas completas en 4 meses, <strong className="text-white font-mono">{fmtUSD(air?.ingresoRecibidoUSD ?? null)}</strong> de ingreso,{' '}
          <strong className="text-white font-mono">{fmtUSD(air?.inversionPublicitariaUSD ?? null)}</strong> de pauta y un retorno de{' '}
          <strong className="text-white font-mono">{air?.retornoPauta?.toFixed(2)}x</strong> (ticket {fmtUSD(air?.ticketPromedioUSD ?? null)}, costo/venta {fmtUSD(air?.costoPorVentaUSD ?? null)}).
        </p>
      </section>

      {/* Tres Pilares Conclusivos */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">1. Tres modelos, una misma señal</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            El <strong>Modelo 1 (Análisis Descriptivo)</strong> responde la pregunta de este ciclo sobre ingresos reales observados. La <strong>Regresión Lineal</strong> y el <strong>Árbol (profundidad 1)</strong> operan como modelos exploratorios confirmando que el ticket (4.2x mayor) y el embudo de 2,952 leads explican el 89% de la brecha, mientras las métricas de puja (CPC, frecuencia, CTR, CPM) no la explican; las métricas confirmatorias quedan en «—» hasta contar con ≥ 10 campañas por variable.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">2. Decisión comercial y rol de portafolio</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            No se afirma superioridad causal universal del lanzamiento frente al evergreen porque cada producto operó bajo una sola estrategia. La regla accionable indica: impulsar el lanzamiento de Mujer Metabólica, pausar campañas con retorno &lt; 1 (como Warm 09-11-2026 con 0.69x) y evaluar AirFryer como producto de entrada (<em>tripwire</em>) elevando su valor por compra.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">3. Gobierno de datos y rigor CRISP-DM</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            El proyecto evita sumar Compras Meta con Ventas Hotmart, separa el retorno de pauta de costos fijos de estructura, bloquea variables circulares, documenta explícitamente los <code className="font-mono">[SUPUESTO]</code> y <code className="font-mono">[POR VALIDAR]</code>, y cumple las leyes de protección de datos personales (<strong>Ley 1581/2012 de Colombia</strong> y <strong>Ley 8968/2011 de Costa Rica</strong>) trabajando únicamente sobre agregados.
          </p>
        </div>
      </section>

      {/* Cierre */}
      <section className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-emerald-950 max-w-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            El modelo informa la decisión; no la reemplaza. La plataforma queda lista para auditar nuevos ciclos de Naru cargando exportaciones actualizadas en Fase 2 o Fase 6.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          Volver al Dashboard Ejecutivo <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
