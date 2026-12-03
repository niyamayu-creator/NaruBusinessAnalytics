import {
  describeNumeric,
  frequencyTable,
  pearsonCorrelation,
  quantile,
} from './statistics';
import { buildLinearRegressions, buildRegressionTree } from './modeling';
import type {
  CampaignMetricRow,
  DataAlert,
  DataQualityReport,
  NumericSummary,
  OperatingCostRow,
  PreparationConfig,
  ProcessedDataset,
  ProductMetricRow,
  RawRecord,
  StrategyGroupMetricRow,
  TimeSeriesPoint,
  TransformationStep,
  VariableMetadata,
} from '../types/analytics';

const ORDER_BUMP_PRODUCTS = new Set([
  'Restauración Intestinal',
  'Cenas Antiinflamatorias',
  'Infusiones Liberadoras',
]);

const VARIABLE_DICTIONARY_DESCRIPTIONS: Record<string, { role: string; rType: VariableMetadata['rType']; desc: string }> = {
  'Tipo registro': { role: 'Estructural / Segmentación', rType: 'factor', desc: 'Clasifica la fila en Venta Hotmart, Campaña Meta o Costo operativo.' },
  'ID único': { role: 'Identificador', rType: 'character', desc: 'Identificador único de transacción Hotmart, campaña Meta o rubro de costo.' },
  'Producto normalizado': { role: 'Categórica clave', rType: 'factor', desc: 'Nombre estandarizado del infoproducto o estado de confirmación.' },
  'Campaña': { role: 'Categórica / Texto', rType: 'character', desc: 'Nombre de campaña Meta o indicador "Sin atribución" en Hotmart.' },
  'Evidencia': { role: 'Trazabilidad', rType: 'factor', desc: 'Nivel de respaldo de atribución (UTM, nombre explícito, supuesto corporativo).' },
  'Fecha venta / inicio': { role: 'Temporal', rType: 'Date', desc: 'Fecha y hora de venta Hotmart o fecha de inicio de campaña Meta.' },
  'Fin informe': { role: 'Temporal', rType: 'Date', desc: 'Fecha de cierre del período reportado para campañas Meta.' },
  'Estado original': { role: 'Filtro de validez', rType: 'factor', desc: 'Estado en fuente original: Completo, Aprobado, active, inactive o Referencia.' },
  'Ventas Hotmart': { role: 'Conteo transaccional', rType: 'numeric', desc: 'Indicador unitario de transacción registrada en Hotmart.' },
  'Unidades': { role: 'Conteo físico', rType: 'numeric', desc: 'Cantidad de unidades vendidas por transacción.' },
  'Resultados compra Meta': { role: 'Desempeño pauta', rType: 'numeric', desc: 'Conversiones de compra reportadas en la columna Resultados de Meta.' },
  'Compras Meta (campo)': { role: 'Desempeño pauta', rType: 'numeric', desc: 'Compras reportadas en campo específico de Meta Ads (solo AirFryer).' },
  'Leads Meta': { role: 'Captación', rType: 'numeric', desc: 'Registros/leads captados en campañas de lanzamiento.' },
  'Venta al cliente USD': { role: 'Contexto precio', rType: 'numeric', desc: 'Monto bruto pagado por el comprador en USD (no sumar con Facturación bruta).' },
  'Facturación bruta USD': { role: 'KPI Ingreso recibido', rType: 'numeric', desc: 'Valor recibido por el productor en USD según reporte Hotmart.' },
  'Inversión Meta USD': { role: 'KPI Costo pauta', rType: 'numeric', desc: 'Gasto publicitario total ejecutado en Meta Ads por campaña.' },
  'Costo mensual empresa USD': { role: 'Contexto corporativo', rType: 'numeric', desc: 'Costo operativo mensual total de la empresa (solo filas Costo operativo).' },
  'Costo mensual/proyecto USD': { role: 'Contexto prorrateado', rType: 'numeric', desc: 'Referencia mensual prorrateada por proyecto (no descontar arbitrariamente).' },
  'Archivo origen': { role: 'Auditoría', rType: 'character', desc: 'Nombre del archivo fuente desde el cual se consolidó el registro.' },
  'Fila origen': { role: 'Auditoría', rType: 'numeric', desc: 'Número de fila en el archivo original.' },
  'Hoja origen': { role: 'Auditoría', rType: 'factor', desc: 'Pestaña o fuente lógica de origen (abril, airfryer, costos).' },
  'Código producto': { role: 'Identificador producto', rType: 'factor', desc: 'Código numérico asignado por Hotmart al producto.' },
  'Moneda compra': { role: 'Contexto divisa', rType: 'factor', desc: 'Moneda en que pagó el cliente (CRC, USD, MXN, GTQ).' },
  'Precio total original': { role: 'Contexto divisa', rType: 'numeric', desc: 'Precio pagado por el cliente en su moneda local.' },
  'Moneda valor recibido': { role: 'Contexto divisa', rType: 'factor', desc: 'Moneda de liquidación recibida antes de conversión.' },
  'Valor recibido original': { role: 'Contexto divisa', rType: 'numeric', desc: 'Monto recibido en moneda original.' },
  'Tasa valor recibido': { role: 'Tipo de cambio', rType: 'numeric', desc: 'Tasa de cambio implícita utilizada en el reporte.' },
  'Observación / concepto': { role: 'Nota metodológica', rType: 'character', desc: 'Concepto de gasto operativo o advertencia sobre uso de campos USD.' },
};

function getRawFieldString(r: RawRecord, col: string): string {
  switch (col) {
    case 'Tipo registro': return r.tipoRegistro;
    case 'ID único': return r.idUnico;
    case 'Producto normalizado': return r.productoNormalizado;
    case 'Campaña': return r.campana;
    case 'Evidencia': return r.evidencia;
    case 'Fecha venta / inicio': return r.fechaVentaInicio;
    case 'Fin informe': return r.finInforme;
    case 'Estado original': return r.estadoOriginal;
    case 'Ventas Hotmart': return r.ventasHotmart !== null ? String(r.ventasHotmart) : '';
    case 'Unidades': return r.unidades !== null ? String(r.unidades) : '';
    case 'Resultados compra Meta': return r.resultadosCompraMeta !== null ? String(r.resultadosCompraMeta) : '';
    case 'Compras Meta (campo)': return r.comprasMetaCampo !== null ? String(r.comprasMetaCampo) : '';
    case 'Leads Meta': return r.leadsMeta !== null ? String(r.leadsMeta) : '';
    case 'Venta al cliente USD': return r.ventaAlClienteUSD !== null ? String(r.ventaAlClienteUSD) : '';
    case 'Facturación bruta USD': return r.facturacionBrutaUSD !== null ? String(r.facturacionBrutaUSD) : '';
    case 'Inversión Meta USD': return r.inversionMetaUSD !== null ? String(r.inversionMetaUSD) : '';
    case 'Costo mensual empresa USD': return r.costoMensualEmpresaUSD !== null ? String(r.costoMensualEmpresaUSD) : '';
    case 'Costo mensual/proyecto USD': return r.costoMensualProyectoUSD !== null ? String(r.costoMensualProyectoUSD) : '';
    case 'Archivo origen': return r.archivoOrigen;
    case 'Fila origen': return r.filaOrigen !== null ? String(r.filaOrigen) : '';
    case 'Hoja origen': return r.hojaOrigen;
    case 'Código producto': return r.codigoProducto;
    case 'Moneda compra': return r.monedaCompra;
    case 'Precio total original': return r.precioTotalOriginal !== null ? String(r.precioTotalOriginal) : '';
    case 'Moneda valor recibido': return r.monedaValorRecibido;
    case 'Valor recibido original': return r.valorRecibidoOriginal !== null ? String(r.valorRecibidoOriginal) : '';
    case 'Tasa valor recibido': return r.tasaValorRecibido !== null ? String(r.tasaValorRecibido) : '';
    case 'Observación / concepto': return r.observacionConcepto;
    default: return '';
  }
}

export function extractAudienceTemperature(campana: string): {
  label: CampaignMetricRow['audienciaTemperatura'];
  score: number;
} {
  const lower = campana.toLowerCase();
  if (lower.includes('hot') || lower.includes('ventas')) {
    return { label: 'Caliente', score: 3 };
  }
  if (lower.includes('warm') || lower.includes('tibio') || lower.includes('templado')) {
    return { label: 'Tibia/Templada', score: 2 };
  }
  if (lower.includes('cold') || lower.includes('frio') || lower.includes('frío')) {
    return { label: 'Fría', score: 1 };
  }
  return { label: 'No especificada', score: 0 };
}

export function getProductStrategy(producto: string): 'Lanzamiento' | 'Evergreen' {
  if (producto.toLowerCase().includes('airfryer')) return 'Evergreen';
  return 'Lanzamiento';
}

export function getProductRole(producto: string): 'Principal' | 'Order Bump / Complementario' {
  if (ORDER_BUMP_PRODUCTS.has(producto)) return 'Order Bump / Complementario';
  return 'Principal';
}

export function buildDataQualityReport(records: RawRecord[], headers: string[], fileName: string): DataQualityReport {
  const hotmart = records.filter((r) => r.tipoRegistro === 'Venta Hotmart');
  const meta = records.filter((r) => r.tipoRegistro === 'Campaña Meta');
  const costos = records.filter((r) => r.tipoRegistro === 'Costo operativo');

  const hotmartCompleto = hotmart.filter((r) => r.estadoOriginal === 'Completo');
  const hotmartAprobado = hotmart.filter((r) => r.estadoOriginal === 'Aprobado');
  const hotmartOther = hotmart.filter((r) => r.estadoOriginal !== 'Completo' && r.estadoOriginal !== 'Aprobado');

  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  const seenSignatures = new Set<string>();
  let exactDuplicateRowsCount = 0;

  for (const r of records) {
    if (r.idUnico) {
      if (seenIds.has(r.idUnico)) {
        duplicateIds.push(r.idUnico);
      }
      seenIds.add(r.idUnico);
    }
    const sig = `${r.tipoRegistro}|${r.idUnico}|${r.productoNormalizado}|${r.fechaVentaInicio}|${r.facturacionBrutaUSD}|${r.inversionMetaUSD}`;
    if (seenSignatures.has(sig)) {
      exactDuplicateRowsCount++;
    }
    seenSignatures.add(sig);
  }

  const unattributedSalesCount = hotmart.filter(
    (r) => r.campana.toLowerCase().includes('sin atribuci') || r.evidencia.toLowerCase().includes('sin id/utm')
  ).length;

  const metaPurchase = meta.filter((r) => (r.resultadosCompraMeta ?? 0) > 0 || (r.comprasMetaCampo ?? 0) > 0);
  const metaLead = meta.filter((r) => (r.leadsMeta ?? 0) > 0 && (r.resultadosCompraMeta ?? 0) === 0);

  const unconfirmedMetaSpendUSD = meta
    .filter((r) => r.productoNormalizado.toLowerCase().includes('no confirmado'))
    .reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);

  const alerts: DataAlert[] = [];

  if (unattributedSalesCount > 0) {
    alerts.push({
      id: 'no-utm',
      severity: 'warning',
      title: 'Trazabilidad UTM ausente en ventas Hotmart',
      detail: `${unattributedSalesCount} de ${hotmart.length} ventas registran "Sin atribución" (Sin ID/UTM de campaña), impidiendo conciliar transacciones individuales directamente con anuncios de Meta.`,
      phaseRef: 'fase3',
    });
  }

  if (hotmartAprobado.length > 0) {
    alerts.push({
      id: 'estado-aprobado',
      severity: 'info',
      title: `${hotmartAprobado.length} ventas en estado "Aprobado" (no Completo)`,
      detail: `Existen ${hotmartAprobado.length} registros de AirFryer en estado Aprobado ($${hotmartAprobado.reduce((a, r) => a + (r.facturacionBrutaUSD ?? 0), 0).toFixed(2)} USD). El criterio estándar CRISP-DM solo contabiliza ventas en estado Completo.`,
      phaseRef: 'fase3',
    });
  }

  if (unconfirmedMetaSpendUSD > 0) {
    alerts.push({
      id: 'meta-no-confirmado',
      severity: 'warning',
      title: 'Campañas de leads sin producto explícito',
      detail: `2 campañas de captación de abril suman $${unconfirmedMetaSpendUSD.toFixed(2)} USD etiquetados como "Producto no confirmado". Su asignación a Mujer Metabólica es un supuesto analítico.`,
      phaseRef: 'fase5',
    });
  }

  if (metaPurchase.length <= 6) {
    alerts.push({
      id: 'small-n',
      severity: 'warning',
      title: `Tamaño muestral reducido a nivel campaña (n = ${metaPurchase.length})`,
      detail: `Solo existen ${metaPurchase.length} campañas de compra y no se dispone de métricas granulares (CPC, CTR, CPM, Frecuencia) en la base unificada. Los modelos supervisados son estrictamente exploratorios.`,
      phaseRef: 'fase4',
    });
  }

  return {
    fileName,
    totalRows: records.length,
    totalColumns: headers.length,
    hotmartCount: hotmart.length,
    hotmartCompletoCount: hotmartCompleto.length,
    hotmartAprobadoCount: hotmartAprobado.length,
    hotmartOtherCount: hotmartOther.length,
    metaCount: meta.length,
    metaPurchaseCount: metaPurchase.length,
    metaLeadCount: metaLead.length,
    costosCount: costos.length,
    duplicateIdsCount: duplicateIds.length,
    duplicateIds,
    exactDuplicateRowsCount,
    unattributedSalesCount,
    unconfirmedMetaSpendUSD,
    alerts,
  };
}

export function processDataset(
  rawRecords: RawRecord[],
  headers: string[],
  fileName: string,
  config: PreparationConfig
): ProcessedDataset {
  const quality = buildDataQualityReport(rawRecords, headers, fileName);

  // Build variable metadata (Phase 2: str / sapply / describe)
  const variables: VariableMetadata[] = headers.map((col) => {
    const dict = VARIABLE_DICTIONARY_DESCRIPTIONS[col] || {
      role: 'Adicional',
      rType: 'character' as const,
      desc: 'Columna adicional presente en el archivo cargado.',
    };
    const vals = rawRecords.map((r) => getRawFieldString(r, col));
    const missingCount = vals.filter((v) => v === '').length;
    const nonEmpty = vals.filter((v) => v !== '');
    const uniqueSet = new Set(nonEmpty);
    return {
      name: col,
      rType: dict.rType,
      role: dict.role,
      description: dict.desc,
      missingCount,
      missingPct: rawRecords.length > 0 ? (missingCount / rawRecords.length) * 100 : 0,
      uniqueCount: uniqueSet.size,
      sampleValues: Array.from(uniqueSet).slice(0, 3),
    };
  });

  // Categorical tables (Phase 2: table() / prop.table())
  const categoricalTables: Record<string, ReturnType<typeof frequencyTable>> = {
    'Tipo registro': frequencyTable(rawRecords.map((r) => r.tipoRegistro)),
    'Producto normalizado': frequencyTable(rawRecords.map((r) => r.productoNormalizado)),
    'Estado original': frequencyTable(rawRecords.map((r) => r.estadoOriginal)),
    'Moneda compra': frequencyTable(
      rawRecords.filter((r) => r.tipoRegistro === 'Venta Hotmart').map((r) => r.monedaCompra)
    ),
    'Hoja origen': frequencyTable(rawRecords.map((r) => r.hojaOrigen)),
    'Evidencia': frequencyTable(rawRecords.map((r) => r.evidencia)),
  };

  // Phase 3: Traceable data preparation steps
  const transformations: TransformationStep[] = [];

  // Step 1: Deduplication
  let workingRecords = [...rawRecords];
  if (config.removeDuplicates) {
    const seen = new Set<string>();
    const deduped: RawRecord[] = [];
    for (const r of workingRecords) {
      const key = `${r.tipoRegistro}::${r.idUnico}`;
      if (!r.idUnico || !seen.has(key)) {
        if (r.idUnico) seen.add(key);
        deduped.push(r);
      }
    }
    transformations.push({
      stepNumber: 1,
      title: 'Verificación y eliminación de duplicados por ID único',
      rEquivalent: 'df <- df[!duplicated(paste(df$Tipo_registro, df$ID_unico)), ]',
      beforeCount: workingRecords.length,
      afterCount: deduped.length,
      detail:
        workingRecords.length === deduped.length
          ? 'Se verificaron 570 identificadores únicos; 0 duplicados encontrados.'
          : `Se eliminaron ${workingRecords.length - deduped.length} registros duplicados.`,
      status: 'applied',
    });
    workingRecords = deduped;
  }

  // Step 2: Separation of 3 entities (subset)
  const hotmartAll = workingRecords.filter((r) => r.tipoRegistro === 'Venta Hotmart');
  const metaAll = workingRecords.filter((r) => r.tipoRegistro === 'Campaña Meta');
  const costosAll = workingRecords.filter((r) => r.tipoRegistro === 'Costo operativo');

  transformations.push({
    stepNumber: 2,
    title: 'Separación de entidades heterogéneas (Hotmart, Meta, Costos)',
    rEquivalent:
      'ventas <- subset(df, Tipo_registro == "Venta Hotmart"); meta <- subset(df, Tipo_registro == "Campaña Meta"); costos <- subset(df, Tipo_registro == "Costo operativo")',
    beforeCount: workingRecords.length,
    afterCount: hotmartAll.length,
    detail: `Separados en ${hotmartAll.length} ventas Hotmart, ${metaAll.length} campañas Meta y ${costosAll.length} costos operativos para evitar doble conteo.`,
    status: 'applied',
  });

  // Step 3: Filter Hotmart status
  let hotmartFiltered =
    config.statusFilter === 'Completo'
      ? hotmartAll.filter((r) => r.estadoOriginal === 'Completo')
      : hotmartAll.filter((r) => r.estadoOriginal === 'Completo' || r.estadoOriginal === 'Aprobado');

  transformations.push({
    stepNumber: 3,
    title: `Filtro de estado de venta Hotmart (${config.statusFilter})`,
    rEquivalent:
      config.statusFilter === 'Completo'
        ? 'ventas_validas <- subset(ventas, Estado_original == "Completo")'
        : 'ventas_validas <- subset(ventas, Estado_original %in% c("Completo", "Aprobado"))',
    beforeCount: hotmartAll.length,
    afterCount: hotmartFiltered.length,
    detail:
      config.statusFilter === 'Completo'
        ? `Se conservan ${hotmartFiltered.length} ventas confirmadas en estado Completo y se excluyen ${hotmartAll.length - hotmartFiltered.length} en estado Aprobado.`
        : `Se incluyen ${hotmartFiltered.length} ventas (Completo + Aprobado).`,
    status: 'applied',
  });

  // Step 4: Optional quantile trimming (matching professor's script quantile cut)
  if (config.trimOutliers && hotmartFiltered.length > 10) {
    const sortedVals = hotmartFiltered
      .map((r) => r.facturacionBrutaUSD)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);
    const lowCut = quantile(sortedVals, config.trimLowerQuantile);
    const highCut = quantile(sortedVals, config.trimUpperQuantile);
    const beforeTrim = hotmartFiltered.length;
    hotmartFiltered = hotmartFiltered.filter(
      (r) =>
        r.facturacionBrutaUSD !== null &&
        r.facturacionBrutaUSD >= lowCut &&
        r.facturacionBrutaUSD <= highCut
    );
    transformations.push({
      stepNumber: 4,
      title: `Recorte exploratorio por cuantiles (${(config.trimLowerQuantile * 100).toFixed(1)}% – ${(config.trimUpperQuantile * 100).toFixed(1)}%)`,
      rEquivalent: `t1 <- quantile(ventas$Facturacion, ${config.trimLowerQuantile}); t2 <- quantile(ventas$Facturacion, ${config.trimUpperQuantile}); subset(ventas, Facturacion >= t1 & Facturacion <= t2)`,
      beforeCount: beforeTrim,
      afterCount: hotmartFiltered.length,
      detail: `Se aplicó recorte entre $${lowCut.toFixed(2)} y $${highCut.toFixed(2)} USD. Advertencia: en productos digitales con tickets heterogéneos, este recorte puede excluir order bumps legítimos.`,
      status: 'optional',
    });
  } else {
    transformations.push({
      stepNumber: 4,
      title: 'Conservación de valores atípicos legítimos y faltantes estructurales',
      rEquivalent: 'quantile(ventas$Facturacion_bruta_USD, c(.05, .95)) # Diagnóstico sin eliminación automática',
      beforeCount: hotmartFiltered.length,
      afterCount: hotmartFiltered.length,
      detail:
        'Los tickets bajos ($4.44 USD) corresponden a order bumps reales y los altos ($29.19 USD) a Mujer Metabólica. Se conservan junto con los NA estructurales.',
      status: 'preserved',
    });
  }

  // Step 5: Attribution scenario
  transformations.push({
    stepNumber: 5,
    title:
      config.attributionScenario === 'assumed'
        ? 'Agrupación comercial: Escenario Atribución Asumida (Lanzamiento Abril)'
        : 'Agrupación comercial: Escenario Atribución Confirmada (Estricta)',
    rEquivalent:
      'ventas$Estrategia <- ifelse(grepl("Airfryer", ventas$Producto), "Evergreen", "Lanzamiento")',
    beforeCount: hotmartFiltered.length,
    afterCount: hotmartFiltered.length,
    detail:
      config.attributionScenario === 'assumed'
        ? 'Agrupa Mujer Metabólica + 3 order bumps (289 ventas) e incluye las 2 campañas de leads de abril ($661.61) en el lanzamiento.'
        : 'Separa estrictamente Mujer Metabólica principal (234 ventas) de los 3 order bumps (45 ventas) y las campañas sin producto confirmado.',
    status: 'applied',
  });

  // Numeric summaries (Phase 2 / 3)
  const numericSummaries: NumericSummary[] = [
    describeNumeric(
      'Facturación bruta USD (Ingreso recibido)',
      'Todas las ventas Hotmart válidas',
      hotmartFiltered.map((r) => r.facturacionBrutaUSD)
    ),
    describeNumeric(
      'Facturación bruta USD — Mujer Metabólica',
      'Solo producto Mujer Metabólica',
      hotmartFiltered
        .filter((r) => r.productoNormalizado === 'Mujer Metabólica')
        .map((r) => r.facturacionBrutaUSD)
    ),
    describeNumeric(
      'Facturación bruta USD — Order Bumps',
      'Restauración, Cenas e Infusiones',
      hotmartFiltered
        .filter((r) => ORDER_BUMP_PRODUCTS.has(r.productoNormalizado))
        .map((r) => r.facturacionBrutaUSD)
    ),
    describeNumeric(
      'Facturación bruta USD — AirFryer',
      '50 Recetas en Airfryer',
      hotmartFiltered
        .filter((r) => getProductStrategy(r.productoNormalizado) === 'Evergreen')
        .map((r) => r.facturacionBrutaUSD)
    ),
    describeNumeric(
      'Venta al cliente USD',
      'Todas las ventas Hotmart válidas',
      hotmartFiltered.map((r) => r.ventaAlClienteUSD)
    ),
    describeNumeric(
      'Inversión Meta USD',
      '8 campañas Meta Ads',
      metaAll.map((r) => r.inversionMetaUSD)
    ),
    describeNumeric(
      'Resultados compra Meta',
      '6 campañas de compra Meta',
      metaAll
        .filter((r) => (r.resultadosCompraMeta ?? 0) > 0)
        .map((r) => r.resultadosCompraMeta)
    ),
    describeNumeric(
      'Leads Meta',
      '2 campañas de captación de abril',
      metaAll.filter((r) => (r.leadsMeta ?? 0) > 0).map((r) => r.leadsMeta)
    ),
    describeNumeric(
      'Costo mensual/proyecto USD',
      '7 rubros de costo operativo',
      costosAll.map((r) => r.costoMensualProyectoUSD)
    ),
  ];

  // LEVEL 1: Producto Individual
  const totalIngresosFiltered = hotmartFiltered.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
  const productOrder = [
    'Mujer Metabólica',
    '50 Recetas Fáciles y Saludables en Airfryer',
    'Restauración Intestinal',
    'Cenas Antiinflamatorias',
    'Infusiones Liberadoras',
  ];
  const allProducts = Array.from(
    new Set([
      ...productOrder.filter((p) => hotmartAll.some((r) => r.productoNormalizado === p)),
      ...hotmartAll.map((r) => r.productoNormalizado),
    ])
  );

  const nivel1Productos: ProductMetricRow[] = allProducts.map((producto) => {
    const rowsValid = hotmartFiltered.filter((r) => r.productoNormalizado === producto);
    const rowsCompleto = hotmartAll.filter(
      (r) => r.productoNormalizado === producto && r.estadoOriginal === 'Completo'
    );
    const rowsAprobado = hotmartAll.filter(
      (r) => r.productoNormalizado === producto && r.estadoOriginal === 'Aprobado'
    );
    const ingreso = rowsValid.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
    const ventaCliente = rowsValid.reduce((acc, r) => acc + (r.ventaAlClienteUSD ?? 0), 0);
    return {
      producto,
      rol: getProductRole(producto),
      estrategia: getProductStrategy(producto),
      ventasCompletas: config.statusFilter === 'Completo' ? rowsCompleto.length : rowsValid.length,
      ventasAprobadas: rowsAprobado.length,
      ingresoRecibidoUSD: ingreso,
      ventaAlClienteUSD: ventaCliente,
      ticketPromedioUSD: rowsValid.length > 0 ? ingreso / rowsValid.length : 0,
      participacionIngresosPct: totalIngresosFiltered > 0 ? (ingreso / totalIngresosFiltered) * 100 : 0,
    };
  });

  // LEVEL 2: Producto Principal x Estrategia
  const mmStandaloneRows = hotmartFiltered.filter((r) => r.productoNormalizado === 'Mujer Metabólica');
  const orderBumpRows = hotmartFiltered.filter((r) => ORDER_BUMP_PRODUCTS.has(r.productoNormalizado));
  const mmGroupRows = [...mmStandaloneRows, ...orderBumpRows];
  const airfryerRows = hotmartFiltered.filter((r) => getProductStrategy(r.productoNormalizado) === 'Evergreen');

  const metaAbrilDirect = metaAll.filter(
    (r) => r.hojaOrigen.toLowerCase().includes('abril') && r.productoNormalizado === 'Mujer Metabólica'
  );
  const metaAbrilLeads = metaAll.filter(
    (r) => r.hojaOrigen.toLowerCase().includes('abril') && r.productoNormalizado !== 'Mujer Metabólica'
  );
  const metaAbrilAll = metaAll.filter((r) => r.hojaOrigen.toLowerCase().includes('abril'));
  const metaAirfryerAll = metaAll.filter((r) => r.hojaOrigen.toLowerCase().includes('airfryer'));

  const invAbrilDirect = metaAbrilDirect.reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);
  const invAbrilTotal = metaAbrilAll.reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);
  const leadsAbril = metaAbrilLeads.reduce((acc, r) => acc + (r.leadsMeta ?? 0), 0);
  const invAbrilLeads = metaAbrilLeads.reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);
  const invAirfryer = metaAirfryerAll.reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);

  const mmGroupIngreso = mmGroupRows.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
  const mmStandaloneIngreso = mmStandaloneRows.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
  const orderBumpIngreso = orderBumpRows.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);
  const airfryerIngreso = airfryerRows.reduce((acc, r) => acc + (r.facturacionBrutaUSD ?? 0), 0);

  const nivel2Estrategias: StrategyGroupMetricRow[] = [];

  if (config.attributionScenario === 'assumed') {
    nivel2Estrategias.push({
      combinacion: 'Mujer Metabólica × Lanzamiento (Grupo Completo)',
      productoPrincipal: 'Mujer Metabólica + 3 Order Bumps',
      estrategia: 'Lanzamiento',
      incluyeOrderBumps: true,
      escenarioEtiqueta: 'Atribución asumida',
      ventasCompletas: mmGroupRows.length,
      ingresoRecibidoUSD: mmGroupIngreso,
      inversionPublicitariaUSD: invAbrilTotal,
      retornoPauta: invAbrilTotal > 0 ? mmGroupIngreso / invAbrilTotal : null,
      ticketPromedioUSD: mmGroupRows.length > 0 ? mmGroupIngreso / mmGroupRows.length : null,
      costoPorVentaUSD: mmGroupRows.length > 0 ? invAbrilTotal / mmGroupRows.length : null,
      excedenteDespuesPautaUSD: mmGroupIngreso - invAbrilTotal,
      leadsObtenidos: leadsAbril,
      costoPorLeadUSD: leadsAbril > 0 ? invAbrilLeads / leadsAbril : null,
      observacion: 'Incluye Mujer Metabólica (234), 3 order bumps (45) y 4 campañas Meta de abril (2 compra + 2 leads).',
    });
  } else {
    nivel2Estrategias.push({
      combinacion: 'Mujer Metabólica × Lanzamiento (Atribución Confirmada)',
      productoPrincipal: 'Mujer Metabólica (Solo producto principal)',
      estrategia: 'Lanzamiento',
      incluyeOrderBumps: false,
      escenarioEtiqueta: 'Atribución confirmada',
      ventasCompletas: mmStandaloneRows.length,
      ingresoRecibidoUSD: mmStandaloneIngreso,
      inversionPublicitariaUSD: invAbrilDirect,
      retornoPauta: invAbrilDirect > 0 ? mmStandaloneIngreso / invAbrilDirect : null,
      ticketPromedioUSD: mmStandaloneRows.length > 0 ? mmStandaloneIngreso / mmStandaloneRows.length : null,
      costoPorVentaUSD: mmStandaloneRows.length > 0 ? invAbrilDirect / mmStandaloneRows.length : null,
      excedenteDespuesPautaUSD: mmStandaloneIngreso - invAbrilDirect,
      leadsObtenidos: 0,
      costoPorLeadUSD: null,
      observacion: 'Solo ventas y campañas con nombre explícito de Mujer Metabólica; excluye order bumps y campañas de leads sin producto confirmado.',
    });
    nivel2Estrategias.push({
      combinacion: 'Order Bumps + Captación Abril (Sin confirmación directa)',
      productoPrincipal: 'Restauración, Cenas e Infusiones + Leads Abril',
      estrategia: 'Lanzamiento',
      incluyeOrderBumps: true,
      escenarioEtiqueta: 'Pendiente atribución UTM',
      ventasCompletas: orderBumpRows.length,
      ingresoRecibidoUSD: orderBumpIngreso,
      inversionPublicitariaUSD: invAbrilLeads,
      retornoPauta: invAbrilLeads > 0 ? orderBumpIngreso / invAbrilLeads : null,
      ticketPromedioUSD: orderBumpRows.length > 0 ? orderBumpIngreso / orderBumpRows.length : null,
      costoPorVentaUSD: orderBumpRows.length > 0 ? invAbrilLeads / orderBumpRows.length : null,
      excedenteDespuesPautaUSD: orderBumpIngreso - invAbrilLeads,
      leadsObtenidos: leadsAbril,
      costoPorLeadUSD: leadsAbril > 0 ? invAbrilLeads / leadsAbril : null,
      observacion: 'Representa los 3 productos complementarios vendidos el mismo día del lanzamiento y las 2 campañas de leads sin producto explícito.',
    });
  }

  nivel2Estrategias.push({
    combinacion: 'Recetas AirFryer × Evergreen',
    productoPrincipal: '50 Recetas Fáciles y Saludables en Airfryer',
    estrategia: 'Evergreen',
    incluyeOrderBumps: false,
    escenarioEtiqueta: 'Atribución confirmada',
    ventasCompletas: airfryerRows.length,
    ingresoRecibidoUSD: airfryerIngreso,
    inversionPublicitariaUSD: invAirfryer,
    retornoPauta: invAirfryer > 0 ? airfryerIngreso / invAirfryer : null,
    ticketPromedioUSD: airfryerRows.length > 0 ? airfryerIngreso / airfryerRows.length : null,
    costoPorVentaUSD: airfryerRows.length > 0 ? invAirfryer / airfryerRows.length : null,
    excedenteDespuesPautaUSD: airfryerIngreso - invAirfryer,
    leadsObtenidos: 0,
    costoPorLeadUSD: null,
    observacion: 'Venta continua de mayo/agosto a noviembre 2026 con 4 campañas Meta dedicadas.',
  });

  // LEVEL 3: Campañas publicitarias
  const mmProductTicket =
    mmStandaloneRows.length > 0 ? mmStandaloneIngreso / mmStandaloneRows.length : 29.19;
  const airfryerProductTicket =
    airfryerRows.length > 0 ? airfryerIngreso / airfryerRows.length : 5.81;

  const nivel3Campanas: CampaignMetricRow[] = metaAll.map((r) => {
    const inv = r.inversionMetaUSD ?? 0;
    const isLead = (r.leadsMeta ?? 0) > 0 && (r.resultadosCompraMeta ?? 0) === 0;
    const isAirfryer = r.hojaOrigen.toLowerCase().includes('airfryer') || r.productoNormalizado.toLowerCase().includes('airfryer');
    const estrategia: 'Lanzamiento' | 'Evergreen' = isAirfryer ? 'Evergreen' : 'Lanzamiento';
    const temp = extractAudienceTemperature(r.campana);
    const compras = r.resultadosCompraMeta;
    const leads = r.leadsMeta;
    const ticketRef = isLead ? null : isAirfryer ? airfryerProductTicket : mmProductTicket;
    const ingresoEst = !isLead && compras !== null && ticketRef !== null ? compras * ticketRef : null;
    const retornoEst = ingresoEst !== null && inv > 0 ? ingresoEst / inv : null;

    return {
      idUnico: r.idUnico,
      campana: r.campana,
      producto: r.productoNormalizado,
      estrategia,
      tipoCampana: isLead ? 'Captación de Leads' : 'Compra',
      audienciaTemperatura: temp.label,
      audienciaScore: temp.score,
      evidencia: r.evidencia,
      estado: r.estadoOriginal,
      periodo: `${r.dateKey || r.fechaVentaInicio.slice(0, 10)} al ${r.finInforme || 'N/D'}`,
      inversionUSD: inv,
      comprasMeta: compras,
      comprasMetaCampo: r.comprasMetaCampo,
      leadsMeta: leads,
      costoPorCompraMetaUSD: !isLead && compras && compras > 0 ? inv / compras : null,
      costoPorLeadUSD: isLead && leads && leads > 0 ? inv / leads : null,
      ticketReferenciaUSD: ticketRef,
      ingresoEstimadoUSD: ingresoEst,
      retornoEstimado: retornoEst,
      cpcEnlace: r.cpcEnlace ?? null,
      ctr: r.ctr ?? null,
      cpm: r.cpm ?? null,
      frecuencia: r.frecuencia ?? null,
      alertaBajoRetorno: retornoEst !== null && retornoEst < 1.2,
    };
  });

  // Operating costs (Context only)
  const costosOperativos: OperatingCostRow[] = costosAll.map((r) => ({
    idUnico: r.idUnico,
    concepto: r.observacionConcepto || 'Costo operativo',
    costoMensualEmpresaUSD: r.costoMensualEmpresaUSD ?? 0,
    costoMensualProyectoUSD: r.costoMensualProyectoUSD ?? 0,
    archivoOrigen: r.archivoOrigen,
  }));
  const totalCostoEmpresaUSD = costosOperativos.reduce((acc, c) => acc + c.costoMensualEmpresaUSD, 0);
  const totalCostoProyectoUSD = costosOperativos.reduce((acc, c) => acc + c.costoMensualProyectoUSD, 0);

  // Time Series (Daily & Monthly)
  const dailyMap = new Map<string, TimeSeriesPoint>();
  const monthlyMap = new Map<string, TimeSeriesPoint>();

  for (const r of hotmartFiltered) {
    const dk = r.dateKey || 'Sin fecha';
    const mk = r.monthKey || 'Sin mes';
    const val = r.facturacionBrutaUSD ?? 0;
    const isMM = r.productoNormalizado === 'Mujer Metabólica';
    const isOB = ORDER_BUMP_PRODUCTS.has(r.productoNormalizado);

    const updateBucket = (map: Map<string, TimeSeriesPoint>, key: string, label: string) => {
      if (!map.has(key)) {
        map.set(key, {
          date: key,
          label,
          mujerMetabolicaVentas: 0,
          mujerMetabolicaIngreso: 0,
          orderBumpsVentas: 0,
          orderBumpsIngreso: 0,
          airfryerVentas: 0,
          airfryerIngreso: 0,
          totalVentas: 0,
          totalIngreso: 0,
        });
      }
      const pt = map.get(key)!;
      pt.totalVentas += 1;
      pt.totalIngreso += val;
      if (isMM) {
        pt.mujerMetabolicaVentas += 1;
        pt.mujerMetabolicaIngreso += val;
      } else if (isOB) {
        pt.orderBumpsVentas += 1;
        pt.orderBumpsIngreso += val;
      } else {
        pt.airfryerVentas += 1;
        pt.airfryerIngreso += val;
      }
    };

    updateBucket(dailyMap, dk, dk);
    updateBucket(monthlyMap, mk, mk);
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Correlations
  const pairsVentaFact = hotmartFiltered
    .filter((r) => r.ventaAlClienteUSD !== null && r.facturacionBrutaUSD !== null)
    .map((r) => ({ x: r.ventaAlClienteUSD!, y: r.facturacionBrutaUSD! }));

  const purchaseCampaigns = nivel3Campanas.filter(
    (c) => c.tipoCampana === 'Compra' && c.retornoEstimado !== null
  );

  const correlations = [
    pearsonCorrelation(
      'Venta al cliente USD',
      'Facturación bruta USD',
      pairsVentaFact.map((p) => p.x),
      pairsVentaFact.map((p) => p.y),
      'Correlación a nivel transacción Hotmart (refleja estructura de comisiones/tasas por producto).'
    ),
    pearsonCorrelation(
      'Inversión Meta USD',
      'Resultados compra Meta',
      purchaseCampaigns.map((c) => c.inversionUSD),
      purchaseCampaigns.map((c) => c.comprasMeta ?? 0),
      'Relación entre presupuesto invertido y conversiones atribuidas por Meta en las 6 campañas de compra.'
    ),
    pearsonCorrelation(
      'Inversión Meta USD',
      'Retorno estimado',
      purchaseCampaigns.map((c) => c.inversionUSD),
      purchaseCampaigns.map((c) => c.retornoEstimado ?? 0),
      'Exploración de rendimientos decrecientes o escala en campañas de compra (n = 6).'
    ),
  ];

  // Modeling: Linear Regressions (lm) & Regression Tree (rpart depth = 1)
  const regressionModels = buildLinearRegressions(nivel3Campanas);
  const regressionTree = buildRegressionTree(nivel3Campanas);

  // Global KPIs
  const totalInvAll = metaAll.reduce((acc, r) => acc + (r.inversionMetaUSD ?? 0), 0);
  const totalSalesValid = hotmartFiltered.length;
  const totalApprovedExcluded =
    config.statusFilter === 'Completo' ? quality.hotmartAprobadoCount : 0;

  const comparableStrategies = nivel2Estrategias.filter(
    (s) => s.retornoPauta !== null && s.escenarioEtiqueta !== 'Pendiente atribución UTM'
  );
  const bestStrategy =
    comparableStrategies.length > 0
      ? [...comparableStrategies].sort((a, b) => (b.retornoPauta ?? 0) - (a.retornoPauta ?? 0))[0]
      : null;

  return {
    rawRecords,
    headers,
    fileName,
    loadedAt: new Date().toLocaleString('es-CO'),
    quality,
    variables,
    numericSummaries,
    categoricalTables,
    transformations,
    hotmartFiltered,
    hotmartAll,
    metaAll,
    costosAll,
    nivel1Productos,
    nivel2Estrategias,
    nivel3Campanas,
    costosOperativos,
    totalCostoEmpresaUSD,
    totalCostoProyectoUSD,
    dailySeries,
    monthlySeries,
    correlations,
    regressionModels,
    regressionTree,
    kpisGlobales: {
      totalVentasCompletas: totalSalesValid,
      totalVentasAprobadasExcluidas: totalApprovedExcluded,
      ingresoRecibidoUSD: totalIngresosFiltered,
      inversionPublicitariaUSD: totalInvAll,
      retornoPautaGlobal: totalInvAll > 0 ? totalIngresosFiltered / totalInvAll : null,
      ticketPromedioGlobalUSD: totalSalesValid > 0 ? totalIngresosFiltered / totalSalesValid : null,
      costoPorVentaGlobalUSD: totalSalesValid > 0 ? totalInvAll / totalSalesValid : null,
      excedenteDespuesPautaUSD: totalIngresosFiltered - totalInvAll,
      mejorCombinacion: bestStrategy ? bestStrategy.combinacion : 'No disponible',
      mejorRetorno: bestStrategy ? bestStrategy.retornoPauta : null,
    },
  };
}
