export type AppSection =
  | 'dashboard'
  | 'fase1'
  | 'fase2'
  | 'fase3'
  | 'fase4'
  | 'fase5'
  | 'fase6'
  | 'conclusiones';

export type TipoRegistro = 'Venta Hotmart' | 'Campaña Meta' | 'Costo operativo' | string;

export type AttributionScenario = 'assumed' | 'confirmed';
export type HotmartStatusFilter = 'Completo' | 'Completo+Aprobado';

export interface RawRecord {
  rowIndex: number;
  tipoRegistro: TipoRegistro;
  idUnico: string;
  productoNormalizado: string;
  campana: string;
  evidencia: string;
  fechaVentaInicio: string;
  finInforme: string;
  estadoOriginal: string;
  ventasHotmart: number | null;
  unidades: number | null;
  resultadosCompraMeta: number | null;
  comprasMetaCampo: number | null;
  leadsMeta: number | null;
  ventaAlClienteUSD: number | null;
  facturacionBrutaUSD: number | null;
  inversionMetaUSD: number | null;
  costoMensualEmpresaUSD: number | null;
  costoMensualProyectoUSD: number | null;
  archivoOrigen: string;
  filaOrigen: number | null;
  hojaOrigen: string;
  codigoProducto: string;
  monedaCompra: string;
  precioTotalOriginal: number | null;
  monedaValorRecibido: string;
  valorRecibidoOriginal: number | null;
  tasaValorRecibido: number | null;
  observacionConcepto: string;
  // Optional enriched Meta columns if an external file provides them
  cpcEnlace?: number | null;
  ctr?: number | null;
  cpm?: number | null;
  frecuencia?: number | null;
  // Parsed helpers
  parsedDate: Date | null;
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

export interface VariableMetadata {
  name: string;
  rType: 'numeric' | 'factor' | 'character' | 'Date';
  role: string;
  description: string;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  sampleValues: string[];
}

export interface NumericSummary {
  variable: string;
  scope: string;
  n: number;
  missing: number;
  mean: number;
  sd: number;
  median: number;
  min: number;
  max: number;
  range: number;
  q05: number;
  q25: number;
  q50: number;
  q75: number;
  q95: number;
  iqr: number;
  cv: number | null;
  skew: number | null;
  lowerFence: number;
  upperFence: number;
  outliersCount: number;
}

export interface FrequencyEntry {
  value: string;
  count: number;
  proportion: number;
  percentage: number;
}

export interface DataQualityReport {
  fileName: string;
  totalRows: number;
  totalColumns: number;
  hotmartCount: number;
  hotmartCompletoCount: number;
  hotmartAprobadoCount: number;
  hotmartOtherCount: number;
  metaCount: number;
  metaPurchaseCount: number;
  metaLeadCount: number;
  costosCount: number;
  duplicateIdsCount: number;
  duplicateIds: string[];
  exactDuplicateRowsCount: number;
  unattributedSalesCount: number;
  unconfirmedMetaSpendUSD: number;
  alerts: DataAlert[];
}

export interface DataAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  phaseRef: AppSection;
}

export interface PreparationConfig {
  removeDuplicates: boolean;
  statusFilter: HotmartStatusFilter;
  attributionScenario: AttributionScenario;
  trimOutliers: boolean;
  trimLowerQuantile: number;
  trimUpperQuantile: number;
}

export interface TransformationStep {
  stepNumber: number;
  title: string;
  rEquivalent: string;
  beforeCount: number;
  afterCount: number;
  detail: string;
  status: 'applied' | 'preserved' | 'optional';
}

export interface ProductMetricRow {
  producto: string;
  rol: 'Principal' | 'Order Bump / Complementario';
  estrategia: 'Lanzamiento' | 'Evergreen';
  ventasCompletas: number;
  ventasAprobadas: number;
  ingresoRecibidoUSD: number;
  ventaAlClienteUSD: number;
  ticketPromedioUSD: number;
  participacionIngresosPct: number;
}

export interface StrategyGroupMetricRow {
  combinacion: string;
  productoPrincipal: string;
  estrategia: 'Lanzamiento' | 'Evergreen';
  incluyeOrderBumps: boolean;
  escenarioEtiqueta: string;
  ventasCompletas: number;
  ingresoRecibidoUSD: number;
  inversionPublicitariaUSD: number;
  retornoPauta: number | null;
  ticketPromedioUSD: number | null;
  costoPorVentaUSD: number | null;
  excedenteDespuesPautaUSD: number;
  leadsObtenidos: number;
  costoPorLeadUSD: number | null;
  observacion: string;
}

export interface CampaignMetricRow {
  idUnico: string;
  campana: string;
  producto: string;
  estrategia: 'Lanzamiento' | 'Evergreen';
  tipoCampana: 'Compra' | 'Captación de Leads';
  audienciaTemperatura: 'Fría' | 'Tibia/Templada' | 'Caliente' | 'No especificada';
  audienciaScore: number; // 1=Fría, 2=Tibia/Templada, 3=Caliente
  evidencia: string;
  estado: string;
  periodo: string;
  inversionUSD: number;
  comprasMeta: number | null;
  comprasMetaCampo: number | null;
  leadsMeta: number | null;
  costoPorCompraMetaUSD: number | null;
  costoPorLeadUSD: number | null;
  ticketReferenciaUSD: number | null;
  ingresoEstimadoUSD: number | null; // Compras Meta * Ticket promedio producto
  retornoEstimado: number | null; // Estimación, no ingreso real atribuido
  cpcEnlace: number | null;
  ctr: number | null;
  cpm: number | null;
  frecuencia: number | null;
  alertaBajoRetorno: boolean;
}

export interface OperatingCostRow {
  idUnico: string;
  concepto: string;
  costoMensualEmpresaUSD: number;
  costoMensualProyectoUSD: number;
  archivoOrigen: string;
}

export interface TimeSeriesPoint {
  date: string;
  label: string;
  mujerMetabolicaVentas: number;
  mujerMetabolicaIngreso: number;
  orderBumpsVentas: number;
  orderBumpsIngreso: number;
  airfryerVentas: number;
  airfryerIngreso: number;
  totalVentas: number;
  totalIngreso: number;
}

export interface CorrelationResult {
  varX: string;
  varY: string;
  n: number;
  r: number | null;
  r2: number | null;
  pValue: number | null;
  note: string;
}

export interface LinearRegressionResult {
  predictorName: string;
  predictorLabel: string;
  available: boolean;
  reasonIfUnavailable?: string;
  n: number;
  intercept: number;
  slope: number;
  seIntercept: number | null;
  seSlope: number | null;
  tSlope: number | null;
  pValueSlope: number | null;
  r2: number;
  adjustedR2: number | null;
  residualStdError: number | null;
  fStatistic: number | null;
  equation: string;
  points: Array<{
    id: string;
    label: string;
    x: number;
    xLabel: string;
    y: number;
    yHat: number;
    residual: number;
  }>;
  interpretation: string;
}

export interface TreeNode {
  id: string;
  isLeaf: boolean;
  label: string;
  splitCondition?: string;
  n: number;
  pctSample: number;
  meanReturn: number;
  sdReturn: number;
  minReturn: number;
  maxReturn: number;
  sse: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface RegressionTreeResult {
  available: boolean;
  n: number;
  maxDepth: number;
  splitVariable: string | null;
  sseRoot: number;
  sseSplit: number;
  varianceExplainedR2: number;
  variableImportance: Array<{ variable: string; sseReduction: number; importancePct: number }>;
  root: TreeNode;
  rules: Array<{
    rule: string;
    n: number;
    meanReturn: number;
    interpretation: string;
  }>;
  disclaimer: string;
}

export interface ProcessedDataset {
  rawRecords: RawRecord[];
  headers: string[];
  fileName: string;
  loadedAt: string;
  quality: DataQualityReport;
  variables: VariableMetadata[];
  numericSummaries: NumericSummary[];
  categoricalTables: Record<string, FrequencyEntry[]>;
  transformations: TransformationStep[];
  hotmartFiltered: RawRecord[];
  hotmartAll: RawRecord[];
  metaAll: RawRecord[];
  costosAll: RawRecord[];
  nivel1Productos: ProductMetricRow[];
  nivel2Estrategias: StrategyGroupMetricRow[];
  nivel3Campanas: CampaignMetricRow[];
  costosOperativos: OperatingCostRow[];
  totalCostoEmpresaUSD: number;
  totalCostoProyectoUSD: number;
  dailySeries: TimeSeriesPoint[];
  monthlySeries: TimeSeriesPoint[];
  correlations: CorrelationResult[];
  regressionModels: LinearRegressionResult[];
  regressionTree: RegressionTreeResult;
  kpisGlobales: {
    totalVentasCompletas: number;
    totalVentasAprobadasExcluidas: number;
    ingresoRecibidoUSD: number;
    inversionPublicitariaUSD: number;
    retornoPautaGlobal: number | null;
    ticketPromedioGlobalUSD: number | null;
    costoPorVentaGlobalUSD: number | null;
    excedenteDespuesPautaUSD: number;
    mejorCombinacion: string;
    mejorRetorno: number | null;
  };
}
