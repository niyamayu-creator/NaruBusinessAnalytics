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
          Sustentación Académica y Gerencial · Metodología CRISP-DM
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Conclusiones Finales de Negocio y Ciencia de Datos
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Síntesis dinámica generada a partir de {dataset.quality.totalRows} registros reales de{' '}
          {dataset.fileName}, integrando rigor estadístico y aplicabilidad comercial para Naru.
        </p>
      </div>

      {/* Respuesta Directa */}
      <section className="bg-slate-900 text-white rounded-xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <Compass className="w-4 h-4" />
          <span>Respuesta a la pregunta de negocio</span>
        </div>
        <h2 className="text-xl font-bold">
          {dataset.kpisGlobales.mejorCombinacion} es la combinación más rentable observada ({dataset.kpisGlobales.mejorRetorno?.toFixed(2)}x de retorno publicitario).
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Con {mm?.ventasCompletas ?? 0} ventas completas e ingresos recibidos de{' '}
          <strong className="text-white font-mono">{fmtUSD(mm?.ingresoRecibidoUSD ?? null)}</strong> frente a{' '}
          <strong className="text-white font-mono">{fmtUSD(mm?.inversionPublicitariaUSD ?? null)}</strong> de inversión Meta, el lanzamiento genera un excedente post-pauta de{' '}
          <strong className="text-emerald-400 font-mono">{fmtUSD(mm?.excedenteDespuesPautaUSD ?? null)}</strong> (ticket promedio{' '}
          {fmtUSD(mm?.ticketPromedioUSD ?? null)}, costo/venta {fmtUSD(mm?.costoPorVentaUSD ?? null)}). En contraste, Recetas AirFryer × Evergreen logra{' '}
          {air?.ventasCompletas ?? 0} ventas completas, <strong className="text-white font-mono">{fmtUSD(air?.ingresoRecibidoUSD ?? null)}</strong> de ingreso,{' '}
          <strong className="text-white font-mono">{fmtUSD(air?.inversionPublicitariaUSD ?? null)}</strong> de pauta y un retorno de{' '}
          <strong className="text-white font-mono">{air?.retornoPauta?.toFixed(2)}x</strong> (excedente de {fmtUSD(air?.excedenteDespuesPautaUSD ?? null)}).
        </p>
      </section>

      {/* Tres Pilares Conclusivos */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">1. Modelo analítico óptimo hoy</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            El <strong>Modelo 1 (Análisis Descriptivo Multinivel)</strong> es el seleccionado. Frente a solo 6 campañas de compra y ausencia de variables de subasta (CPC, CTR, CPM), los modelos supervisados (lm y rpart) solo cumplen un rol exploratorio y no deben usarse como motores predictivos validados.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">2. Cautela causal obligatoria</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            No se puede afirmar que la estrategia de lanzamiento sea universalmente superior al evergreen: el ticket recibido de Mujer Metabólica ($29.19) quintuplica al de AirFryer ($5.81) y cada producto operó bajo una sola estrategia.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900">3. Valor de CRISP-DM en Naru</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            La metodología evitó errores críticos de negocio: impidió sumar Compras Meta con Ventas Hotmart, diferenció Facturación bruta de Venta al cliente, aisló costos fijos corporativos y trazó explícitamente los supuestos de atribución.
          </p>
        </div>
      </section>

      {/* Cierre */}
      <section className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-emerald-950 max-w-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            La plataforma permanece lista para auditar nuevos ciclos de Naru cargando archivos Excel o CSV actualizados en Fase 2 o Fase 6.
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
