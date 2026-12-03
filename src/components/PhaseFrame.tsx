import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Code2, Copy, Check, Info } from 'lucide-react';
import type { AppSection } from '../types/analytics';

interface PhaseFrameProps {
  phaseNumber?: number;
  title: string;
  subtitle: string;
  conceptualExplanation: string;
  objective: string;
  activities: string[];
  rCode?: string;
  rCodeNote?: string;
  businessInterpretation: string;
  phaseConclusion: string;
  prevSection?: { id: AppSection; label: string };
  nextSection?: { id: AppSection; label: string };
  iterativeReturnNote?: { target: AppSection; label: string; reason: string };
  onNavigate: (section: AppSection) => void;
  children: React.ReactNode; // Sections 5 & 6: Resultados calculados + Visualizaciones
}

export const PhaseFrame: React.FC<PhaseFrameProps> = ({
  phaseNumber,
  title,
  subtitle,
  conceptualExplanation,
  objective,
  activities,
  rCode,
  rCodeNote,
  businessInterpretation,
  phaseConclusion,
  prevSection,
  nextSection,
  iterativeReturnNote,
  onNavigate,
  children,
}) => {
  const [showRCode, setShowRCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!rCode) return;
    navigator.clipboard.writeText(rCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Encabezado de Fase */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-700 tracking-wide">
              {phaseNumber ? `Metodología CRISP-DM · Fase ${phaseNumber} de 6` : 'Metodología CRISP-DM'}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">{subtitle}</p>
          </div>
          {rCode && (
            <button
              type="button"
              onClick={() => setShowRCode((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="w-4 h-4 text-slate-600" />
              {showRCode ? 'Ocultar código R equivalente' : 'Ver código R equivalente'}
            </button>
          )}
        </div>
      </div>

      {/* 1. Explicación conceptual & 2. Objetivo de la fase & 3. Actividades realizadas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">1. Explicación conceptual</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{conceptualExplanation}</p>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-semibold text-slate-900">2. Objetivo de la fase</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{objective}</p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-900">3. Actividades realizadas</h2>
          <ol className="mt-3 space-y-2.5 text-sm text-slate-600">
            {activities.map((act, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-emerald-700 mt-0.5 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className="leading-snug">{act}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Código R de referencia (colapsable) */}
      {rCode && showRCode && (
        <section className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800 bg-slate-950/60">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Info className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {rCodeNote ||
                  'Equivalente académico en R (el procesamiento interactivo de esta aplicación se ejecuta en TypeScript).'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar código R'}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto text-slate-200">
            <code>{rCode}</code>
          </pre>
        </section>
      )}

      {/* 5. Resultados calculados & 6. Visualizaciones */}
      <div className="space-y-6">{children}</div>

      {/* 7. Interpretación empresarial & 8. Conclusión de la fase */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-900">7. Interpretación empresarial</h2>
          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{businessInterpretation}</p>
        </div>

        <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-emerald-400">8. Conclusión de la fase</h2>
          <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">{phaseConclusion}</p>
        </div>
      </section>

      {/* Bucle iterativo y navegación entre fases */}
      <section className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {prevSection && (
            <button
              type="button"
              onClick={() => onNavigate(prevSection.id)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {prevSection.label}
            </button>
          )}
          {iterativeReturnNote && (
            <button
              type="button"
              onClick={() => onNavigate(iterativeReturnNote.target)}
              title={iterativeReturnNote.reason}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Iteración: {iterativeReturnNote.label}
            </button>
          )}
        </div>

        {nextSection && (
          <button
            type="button"
            onClick={() => onNavigate(nextSection.id)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {nextSection.label}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </section>
    </div>
  );
};
