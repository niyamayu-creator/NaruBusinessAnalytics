import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileCheck2,
  GitBranch,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Rocket,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { loadBundledDataset, parseUploadedFile } from './engine/dataParser';
import { processDataset } from './engine/crispAnalysis';
import { ExecutiveDashboard } from './views/ExecutiveDashboard';
import { Phase1Business } from './views/Phase1Business';
import { Phase2DataUnderstanding } from './views/Phase2DataUnderstanding';
import { Phase3DataPreparation } from './views/Phase3DataPreparation';
import { Phase4Modeling } from './views/Phase4Modeling';
import { Phase5Evaluation } from './views/Phase5Evaluation';
import { Phase6Deployment } from './views/Phase6Deployment';
import { ConclusionsView } from './views/ConclusionsView';
import type { AppSection, PreparationConfig, RawRecord } from './types/analytics';

interface RawDatasetState {
  headers: string[];
  records: RawRecord[];
  fileName: string;
}

const DEFAULT_PREP_CONFIG: PreparationConfig = {
  removeDuplicates: true,
  statusFilter: 'Completo',
  attributionScenario: 'assumed',
  trimOutliers: false,
  trimLowerQuantile: 0.05,
  trimUpperQuantile: 0.95,
};

interface NavItem {
  id: AppSection;
  shortLabel: string;
  label: string;
  phaseBadge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    shortLabel: 'Resumen',
    label: 'Dashboard Ejecutivo',
    icon: LayoutDashboard,
  },
  {
    id: 'fase1',
    shortLabel: 'Fase 1',
    label: '1. Entendimiento del Negocio',
    phaseBadge: 'F1',
    icon: Briefcase,
  },
  {
    id: 'fase2',
    shortLabel: 'Fase 2',
    label: '2. Entendimiento de Datos',
    phaseBadge: 'F2',
    icon: Database,
  },
  {
    id: 'fase3',
    shortLabel: 'Fase 3',
    label: '3. Preparación de Datos',
    phaseBadge: 'F3',
    icon: SlidersHorizontal,
  },
  {
    id: 'fase4',
    shortLabel: 'Fase 4',
    label: '4. Modelado Analítico',
    phaseBadge: 'F4',
    icon: GitBranch,
  },
  {
    id: 'fase5',
    shortLabel: 'Fase 5',
    label: '5. Evaluación de Modelos',
    phaseBadge: 'F5',
    icon: ClipboardCheck,
  },
  {
    id: 'fase6',
    shortLabel: 'Fase 6',
    label: '6. Despliegue y Simulador',
    phaseBadge: 'F6',
    icon: Rocket,
  },
  {
    id: 'conclusiones',
    shortLabel: 'Conclusiones',
    label: 'Conclusiones Finales',
    icon: FileCheck2,
  },
];

const QUICK_LINKS: { id: AppSection; label: string }[] = [
  { id: 'dashboard', label: 'Resumen' },
  { id: 'fase2', label: 'Datos' },
  { id: 'fase4', label: 'Modelos' },
  { id: 'fase6', label: 'Despliegue' },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [visitedSections, setVisitedSections] = useState<Set<AppSection>>(
    () => new Set<AppSection>(['dashboard'])
  );
  const [rawState, setRawState] = useState<RawDatasetState | null>(null);
  const [prepConfig, setPrepConfig] = useState<PreparationConfig>(DEFAULT_PREP_CONFIG);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDefaultData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setUploadError(null);
    try {
      const parsed = await loadBundledDataset();
      setRawState({
        headers: parsed.headers,
        records: parsed.records,
        fileName: parsed.fileName,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No fue posible cargar la base unificada predeterminada.';
      setLoadError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDefaultData();
  }, [loadDefaultData]);

  const handleNavigate = useCallback((section: AppSection) => {
    setActiveSection(section);
    setVisitedSections((prev) => {
      if (prev.has(section)) return prev;
      const next = new Set(prev);
      next.add(section);
      return next;
    });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUploadFile = useCallback(async (file: File) => {
    setIsLoading(true);
    setUploadError(null);
    setLoadError(null);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.records.length === 0) {
        throw new Error('El archivo cargado no contiene registros válidos.');
      }
      setRawState({
        headers: parsed.headers,
        records: parsed.records,
        fileName: parsed.fileName,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al leer el archivo seleccionado. Verifica el formato (.xlsx o .csv).';
      setUploadError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const dataset = useMemo(() => {
    if (!rawState) return null;
    return processDataset(rawState.records, rawState.headers, rawState.fileName, prepConfig);
  }, [rawState, prepConfig]);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleTopFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleTopFileChange}
        className="hidden"
      />

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 leading-none">
                Naru Analytics
              </p>
              <p className="text-[11px] font-medium text-slate-500 mt-1 leading-none">
                CRISP-DM · U. Rosario
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation links */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Navegación Analítica
            </p>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const isVisited = visitedSections.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {!isActive && isVisited && item.phaseBadge && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Iterative CRISP-DM cycle status */}
          <div className="px-3 pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Ciclo Iterativo
              </p>
              <span className="text-[11px] font-medium text-emerald-700 tabular-nums">
                {Array.from(visitedSections).filter((s) => s.startsWith('fase')).length}/6 fases
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Puedes regresar a cualquier fase previa (por ejemplo, de Evaluación a Preparación o
              Negocio) para ajustar supuestos y recalcular los indicadores en vivo.
            </p>
            <div className="grid grid-cols-6 gap-1 pt-1">
              {(['fase1', 'fase2', 'fase3', 'fase4', 'fase5', 'fase6'] as AppSection[]).map(
                (phase, idx) => {
                  const active = activeSection === phase;
                  const visited = visitedSections.has(phase);
                  return (
                    <button
                      key={phase}
                      type="button"
                      onClick={() => handleNavigate(phase)}
                      title={`Ir a Fase ${idx + 1}`}
                      className={`h-7 rounded text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : visited
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* Bottom dataset status */}
        {dataset && (
          <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-1.5 shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Fuente Activa
            </p>
            <p className="text-xs font-semibold text-slate-900 truncate" title={dataset.fileName}>
              {dataset.fileName}
            </p>
            <p className="text-xs text-slate-600 tabular-nums">
              {dataset.quality.totalRows} registros · {dataset.quality.totalColumns} variables
            </p>
            <p className="text-xs text-slate-600">
              Atribución:{' '}
              <span className="font-medium text-slate-900">
                {prepConfig.attributionScenario === 'assumed'
                  ? 'Lanzamiento asumido'
                  : 'Solo UTM confirmada'}
              </span>
            </p>
          </div>
        )}
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          {/* Zone 1: Brand / Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden shrink-0"
              aria-label="Abrir navegación"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 whitespace-nowrap hidden sm:inline">
                Naru Business Analytics
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="text-slate-600 font-medium truncate">{activeNav.label}</span>
            </div>
          </div>

          {/* Zone 2: Concise Quick Links */}
          <nav className="hidden md:flex items-center gap-1">
            {QUICK_LINKS.map((link) => {
              const isCurrent = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavigate(link.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Cargar Base</span>
            </button>
          </div>
        </header>

        {/* Upload error banner if any */}
        {uploadError && (
          <div className="mx-4 sm:mx-8 mt-4 bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-sm text-rose-900">
                <p className="font-semibold">Error al procesar el archivo cargado</p>
                <p className="mt-0.5">{uploadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="text-rose-700 hover:text-rose-900 p-1"
              aria-label="Descartar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {isLoading && !dataset ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-emerald-600 animate-spin mx-auto" />
              <h2 className="text-lg font-semibold text-slate-900">
                Cargando base unificada de Naru...
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Leyendo registros reales de Hotmart, campañas de Meta Ads y estructura de costos
                operativos bajo metodología CRISP-DM.
              </p>
            </div>
          ) : loadError && !dataset ? (
            <div className="bg-white border border-rose-200 rounded-xl p-8 max-w-2xl mx-auto space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    No se pudo cargar la base inicial
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{loadError}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void loadDefaultData()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reintentar carga
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
                >
                  <Upload className="w-4 h-4" />
                  Cargar Excel o CSV manualmente
                </button>
              </div>
            </div>
          ) : dataset ? (
            <>
              {activeSection === 'dashboard' && (
                <ExecutiveDashboard dataset={dataset} onNavigate={handleNavigate} />
              )}
              {activeSection === 'fase1' && (
                <Phase1Business dataset={dataset} onNavigate={handleNavigate} />
              )}
              {activeSection === 'fase2' && (
                <Phase2DataUnderstanding
                  dataset={dataset}
                  onUploadFile={handleUploadFile}
                  onResetBundled={loadDefaultData}
                  isLoading={isLoading}
                  uploadError={uploadError}
                  onNavigate={handleNavigate}
                />
              )}
              {activeSection === 'fase3' && (
                <Phase3DataPreparation
                  dataset={dataset}
                  config={prepConfig}
                  onUpdateConfig={setPrepConfig}
                  onNavigate={handleNavigate}
                />
              )}
              {activeSection === 'fase4' && (
                <Phase4Modeling dataset={dataset} onNavigate={handleNavigate} />
              )}
              {activeSection === 'fase5' && (
                <Phase5Evaluation
                  dataset={dataset}
                  config={prepConfig}
                  onUpdateConfig={setPrepConfig}
                  onNavigate={handleNavigate}
                />
              )}
              {activeSection === 'fase6' && (
                <Phase6Deployment
                  dataset={dataset}
                  onUploadFile={handleUploadFile}
                  onNavigate={handleNavigate}
                />
              )}
              {activeSection === 'conclusiones' && (
                <ConclusionsView dataset={dataset} onNavigate={handleNavigate} />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
