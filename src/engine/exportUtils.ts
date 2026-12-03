import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FULL_EQUIVALENT_R_SCRIPT } from './rCodeTemplates';
import type { ProcessedDataset } from '../types/analytics';

export function downloadCSVReport(dataset: ProcessedDataset): void {
  const lines: string[] = [];
  lines.push('NIVEL 2: COMPARATIVO ESTRATEGICO (PRODUCTO x ESTRATEGIA)');
  lines.push('Combinación;Estrategia;Escenario;Ventas Completas;Ingreso Recibido USD;Inversión Publicitaria USD;Retorno Pauta;Ticket Promedio USD;Costo por Venta USD;Excedente USD');
  for (const row of dataset.nivel2Estrategias) {
    lines.push(
      [
        row.combinacion,
        row.estrategia,
        row.escenarioEtiqueta,
        row.ventasCompletas,
        row.ingresoRecibidoUSD.toFixed(2),
        row.inversionPublicitariaUSD.toFixed(2),
        row.retornoPauta !== null ? row.retornoPauta.toFixed(2) : 'N/D',
        row.ticketPromedioUSD !== null ? row.ticketPromedioUSD.toFixed(2) : 'N/D',
        row.costoPorVentaUSD !== null ? row.costoPorVentaUSD.toFixed(2) : 'N/D',
        row.excedenteDespuesPautaUSD.toFixed(2),
      ].join(';')
    );
  }
  lines.push('');
  lines.push('NIVEL 1: PRODUCTO INDIVIDUAL');
  lines.push('Producto;Rol;Estrategia;Ventas Completas;Ventas Aprobadas;Ingreso Recibido USD;Ticket Promedio USD;Participación %');
  for (const row of dataset.nivel1Productos) {
    lines.push(
      [
        row.producto,
        row.rol,
        row.estrategia,
        row.ventasCompletas,
        row.ventasAprobadas,
        row.ingresoRecibidoUSD.toFixed(2),
        row.ticketPromedioUSD.toFixed(2),
        row.participacionIngresosPct.toFixed(2),
      ].join(';')
    );
  }
  lines.push('');
  lines.push('NIVEL 3: CAMPANAS META ADS');
  lines.push('ID;Campaña;Producto;Tipo;Temperatura;Inversión USD;Compras Meta;Leads Meta;Retorno Estimado');
  for (const row of dataset.nivel3Campanas) {
    lines.push(
      [
        row.idUnico,
        row.campana,
        row.producto,
        row.tipoCampana,
        row.audienciaTemperatura,
        row.inversionUSD.toFixed(2),
        row.comprasMeta ?? '',
        row.leadsMeta ?? '',
        row.retornoEstimado !== null ? row.retornoEstimado.toFixed(2) : 'N/A (Leads)',
      ].join(';')
    );
  }

  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, 'Naru_Analytics_CRISPDM_Resultados.csv');
}

export function downloadExcelReport(dataset: ProcessedDataset): void {
  const wb = XLSX.utils.book_new();

  const wsNivel2 = XLSX.utils.json_to_sheet(
    dataset.nivel2Estrategias.map((r) => ({
      Combinación: r.combinacion,
      Estrategia: r.estrategia,
      Escenario: r.escenarioEtiqueta,
      'Ventas Completas': r.ventasCompletas,
      'Ingreso Recibido USD': Number(r.ingresoRecibidoUSD.toFixed(2)),
      'Inversión Publicitaria USD': Number(r.inversionPublicitariaUSD.toFixed(2)),
      'Retorno de la Pauta (x)': r.retornoPauta !== null ? Number(r.retornoPauta.toFixed(2)) : null,
      'Ticket Promedio USD': r.ticketPromedioUSD !== null ? Number(r.ticketPromedioUSD.toFixed(2)) : null,
      'Costo por Venta USD': r.costoPorVentaUSD !== null ? Number(r.costoPorVentaUSD.toFixed(2)) : null,
      'Excedente después de Pauta USD': Number(r.excedenteDespuesPautaUSD.toFixed(2)),
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsNivel2, 'Nivel2_Estrategias');

  const wsNivel1 = XLSX.utils.json_to_sheet(
    dataset.nivel1Productos.map((r) => ({
      Producto: r.producto,
      Rol: r.rol,
      Estrategia: r.estrategia,
      'Ventas Completas': r.ventasCompletas,
      'Ventas Aprobadas': r.ventasAprobadas,
      'Ingreso Recibido USD': Number(r.ingresoRecibidoUSD.toFixed(2)),
      'Ticket Promedio USD': Number(r.ticketPromedioUSD.toFixed(2)),
      'Participación (%)': Number(r.participacionIngresosPct.toFixed(2)),
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsNivel1, 'Nivel1_Productos');

  const wsNivel3 = XLSX.utils.json_to_sheet(
    dataset.nivel3Campanas.map((r) => ({
      ID: r.idUnico,
      Campaña: r.campana,
      Producto: r.producto,
      Tipo: r.tipoCampana,
      Temperatura: r.audienciaTemperatura,
      'Inversión USD': Number(r.inversionUSD.toFixed(2)),
      'Compras Meta': r.comprasMeta,
      'Leads Meta': r.leadsMeta,
      'Retorno Estimado (x)': r.retornoEstimado !== null ? Number(r.retornoEstimado.toFixed(2)) : null,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsNivel3, 'Nivel3_Campanas');

  const wsDesc = XLSX.utils.json_to_sheet(
    dataset.numericSummaries.map((s) => ({
      Variable: s.variable,
      Ámbito: s.scope,
      n: s.n,
      Media: Number(s.mean.toFixed(2)),
      Mediana: Number(s.median.toFixed(2)),
      'Desv. Estándar': Number(s.sd.toFixed(2)),
      Mínimo: Number(s.min.toFixed(2)),
      Máximo: Number(s.max.toFixed(2)),
      'CV (%)': s.cv !== null ? Number(s.cv.toFixed(2)) : null,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsDesc, 'Descriptivas');

  XLSX.writeFile(wb, 'Naru_Analytics_CRISPDM_Resultados.xlsx');
}

export function downloadRScript(): void {
  const blob = new Blob([FULL_EQUIVALENT_R_SCRIPT], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, 'Naru_Analytics_CRISPDM_Equivalente.R');
}

export function downloadExecutivePDF(dataset: ProcessedDataset): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const kpi = dataset.kpisGlobales;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Naru Analytics — Informe Ejecutivo CRISP-DM', 14, 15);
  doc.setFontSize(9);
  doc.text(`Universidad del Rosario · Maestría en Analítica · Fuente: ${dataset.fileName}`, 14, 23);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Pregunta de Negocio', 14, 42);
  doc.setFontSize(10);
  doc.text('¿Qué combinación de producto y estrategia de venta es más rentable para mi negocio?', 14, 48);

  autoTable(doc, {
    startY: 54,
    head: [['Indicador Global', 'Valor Observado']],
    body: [
      ['Ventas completas analizadas', String(kpi.totalVentasCompletas)],
      ['Ingreso recibido total (USD)', `$${kpi.ingresoRecibidoUSD.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ['Inversión publicitaria Meta (USD)', `$${kpi.inversionPublicitariaUSD.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ['Retorno de la pauta global', kpi.retornoPautaGlobal ? `${kpi.retornoPautaGlobal.toFixed(2)}x` : 'N/D'],
      ['Ticket promedio global (USD)', kpi.ticketPromedioGlobalUSD ? `$${kpi.ticketPromedioGlobalUSD.toFixed(2)}` : 'N/D'],
      ['Costo por venta global (USD)', kpi.costoPorVentaGlobalUSD ? `$${kpi.costoPorVentaGlobalUSD.toFixed(2)}` : 'N/D'],
      ['Combinación con mayor retorno', kpi.mejorCombinacion],
      ['Modelo analítico recomendado (base actual)', 'Modelo 1: Análisis Descriptivo Multinivel'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 9 },
  });

  const afterKpiY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  autoTable(doc, {
    startY: afterKpiY,
    head: [['Combinación Comercial', 'Ventas', 'Ingreso USD', 'Inversión USD', 'Retorno', 'Ticket USD', 'CPV USD']],
    body: dataset.nivel2Estrategias.map((r) => [
      r.combinacion,
      String(r.ventasCompletas),
      `$${r.ingresoRecibidoUSD.toFixed(2)}`,
      `$${r.inversionPublicitariaUSD.toFixed(2)}`,
      r.retornoPauta !== null ? `${r.retornoPauta.toFixed(2)}x` : 'N/D',
      r.ticketPromedioUSD !== null ? `$${r.ticketPromedioUSD.toFixed(2)}` : 'N/D',
      r.costoPorVentaUSD !== null ? `$${r.costoPorVentaUSD.toFixed(2)}` : 'N/D',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 8 },
  });

  const afterLvl2Y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.text('Conclusión Gerencial y Metodológica', 14, afterLvl2Y);
  doc.setFontSize(9);
  const conclusionText =
    `Con los datos observados en ${dataset.fileName}, la combinación ${kpi.mejorCombinacion} ` +
    `alcanza el mayor retorno publicitario (${kpi.mejorRetorno ? kpi.mejorRetorno.toFixed(2) + 'x' : 'N/D'}). ` +
    `El Modelo 1 (Análisis Descriptivo) es el método recomendado para la decisión actual debido a la ausencia de atribución UTM individual ` +
    `y al tamaño muestral limitado de campañas (n = ${dataset.quality.metaPurchaseCount} campañas de compra). ` +
    `Los modelos lm() y rpart() se reportan como herramientas exploratorias hasta capturar más ciclos y métricas granulares.`;
  const wrapped = doc.splitTextToSize(conclusionText, 180);
  doc.text(wrapped, 14, afterLvl2Y + 6);

  doc.save('Naru_Analytics_Informe_Ejecutivo_CRISPDM.pdf');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
