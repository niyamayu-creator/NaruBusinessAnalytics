import * as XLSX from 'xlsx';
import type { RawRecord } from '../types/analytics';

export const EXPECTED_COLUMNS = [
  'Tipo registro',
  'ID único',
  'Producto normalizado',
  'Campaña',
  'Evidencia',
  'Fecha venta / inicio',
  'Fin informe',
  'Estado original',
  'Ventas Hotmart',
  'Unidades',
  'Resultados compra Meta',
  'Compras Meta (campo)',
  'Leads Meta',
  'Venta al cliente USD',
  'Facturación bruta USD',
  'Inversión Meta USD',
  'Costo mensual empresa USD',
  'Costo mensual/proyecto USD',
  'Archivo origen',
  'Fila origen',
  'Hoja origen',
  'Código producto',
  'Moneda compra',
  'Precio total original',
  'Moneda valor recibido',
  'Valor recibido original',
  'Tasa valor recibido',
  'Observación / concepto',
] as const;

export function decodeBufferSmart(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  // Check UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.slice(3));
  }
  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const replacementCount = (utf8Text.match(/\uFFFD/g) || []).length;
  if (replacementCount > 0) {
    return new TextDecoder('windows-1252').decode(bytes);
  }
  return utf8Text;
}

export function parseLocalizedNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const raw = String(val).trim();
  if (!raw) return null;

  let cleaned = raw.replace(/\$/g, '').replace(/\s+/g, '');
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'na' || cleaned.toLowerCase() === 'n/a') {
    return null;
  }

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      // European / LatAm format: 20.300,00 -> 20300.00
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 20,300.00 -> 20300.00
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    // Only comma: e.g. 70,69 or 455,350952
    cleaned = cleaned.replace(',', '.');
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseDateSafe(val: unknown): { date: Date | null; dateKey: string; monthKey: string; rawStr: string } {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    const hh = String(val.getHours()).padStart(2, '0');
    const mm = String(val.getMinutes()).padStart(2, '0');
    const ss = String(val.getSeconds()).padStart(2, '0');
    return {
      date: val,
      dateKey: `${y}-${m}-${d}`,
      monthKey: `${y}-${m}`,
      rawStr: `${y}-${m}-${d} ${hh}:${mm}:${ss}`,
    };
  }
  const str = String(val ?? '').trim();
  if (!str) {
    return { date: null, dateKey: '', monthKey: '', rawStr: '' };
  }
  // Match YYYY-MM-DD or YYYY-MM-DD HH:mm:ss
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    const hh = Number(isoMatch[4] ?? 0);
    const mm = Number(isoMatch[5] ?? 0);
    const ss = Number(isoMatch[6] ?? 0);
    const dt = new Date(y, m - 1, d, hh, mm, ss);
    if (!Number.isNaN(dt.getTime())) {
      const mStr = String(m).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      return { date: dt, dateKey: `${y}-${mStr}-${dStr}`, monthKey: `${y}-${mStr}`, rawStr: str };
    }
  }
  // Match DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    const dt = new Date(y, m - 1, d);
    if (!Number.isNaN(dt.getTime())) {
      const mStr = String(m).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      return { date: dt, dateKey: `${y}-${mStr}-${dStr}`, monthKey: `${y}-${mStr}`, rawStr: str };
    }
  }
  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    const y = fallback.getFullYear();
    const m = String(fallback.getMonth() + 1).padStart(2, '0');
    const d = String(fallback.getDate()).padStart(2, '0');
    return { date: fallback, dateKey: `${y}-${m}-${d}`, monthKey: `${y}-${m}`, rawStr: str };
  }
  return { date: null, dateKey: '', monthKey: '', rawStr: str };
}

function detectDelimiter(headerLine: string): string {
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  return semiCount >= commaCount ? ';' : ',';
}

function parseCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function normalizeProductName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Sin producto';
  const lower = trimmed.toLowerCase();
  if (lower.includes('mujer metabolica') || lower.includes('mujer metabólica')) {
    return 'Mujer Metabólica';
  }
  if (lower.includes('restauracion intestinal') || lower.includes('restauración intestinal')) {
    return 'Restauración Intestinal';
  }
  if (lower.includes('cenas antiinflamatorias')) {
    return 'Cenas Antiinflamatorias';
  }
  if (lower.includes('infusiones liberadoras')) {
    return 'Infusiones Liberadoras';
  }
  if (lower.includes('airfryer') || lower.includes('50 recetas')) {
    return '50 Recetas Fáciles y Saludables en Airfryer';
  }
  return trimmed;
}

function buildRecordFromMap(rowMap: Record<string, unknown>, rowIndex: number): RawRecord {
  const getStr = (keys: string[]): string => {
    for (const k of keys) {
      if (rowMap[k] !== undefined && rowMap[k] !== null) {
        return String(rowMap[k]).trim();
      }
    }
    return '';
  };

  const getNum = (keys: string[]): number | null => {
    for (const k of keys) {
      if (rowMap[k] !== undefined && rowMap[k] !== null && String(rowMap[k]).trim() !== '') {
        return parseLocalizedNumber(rowMap[k]);
      }
    }
    return null;
  };

  const fechaRaw = rowMap['Fecha venta / inicio'] ?? rowMap['Fecha'] ?? '';
  const parsedFecha = parseDateSafe(fechaRaw);
  const finInfo = parseDateSafe(rowMap['Fin informe'] ?? '');

  return {
    rowIndex,
    tipoRegistro: getStr(['Tipo registro', 'Tipo de registro']),
    idUnico: getStr(['ID único', 'ID unico', 'ID']),
    productoNormalizado: normalizeProductName(getStr(['Producto normalizado', 'Producto'])),
    campana: getStr(['Campaña', 'Campana']),
    evidencia: getStr(['Evidencia']),
    fechaVentaInicio: parsedFecha.rawStr,
    finInforme: finInfo.rawStr,
    estadoOriginal: getStr(['Estado original', 'Estado']),
    ventasHotmart: getNum(['Ventas Hotmart']),
    unidades: getNum(['Unidades']),
    resultadosCompraMeta: getNum(['Resultados compra Meta']),
    comprasMetaCampo: getNum(['Compras Meta (campo)']),
    leadsMeta: getNum(['Leads Meta']),
    ventaAlClienteUSD: getNum(['Venta al cliente USD']),
    facturacionBrutaUSD: getNum(['Facturación bruta USD', 'Facturacion bruta USD']),
    inversionMetaUSD: getNum(['Inversión Meta USD', 'Inversion Meta USD']),
    costoMensualEmpresaUSD: getNum(['Costo mensual empresa USD']),
    costoMensualProyectoUSD: getNum(['Costo mensual/proyecto USD']),
    archivoOrigen: getStr(['Archivo origen']),
    filaOrigen: getNum(['Fila origen']),
    hojaOrigen: getStr(['Hoja origen']),
    codigoProducto: getStr(['Código producto', 'Codigo producto']),
    monedaCompra: getStr(['Moneda compra']),
    precioTotalOriginal: getNum(['Precio total original']),
    monedaValorRecibido: getStr(['Moneda valor recibido']),
    valorRecibidoOriginal: getNum(['Valor recibido original']),
    tasaValorRecibido: getNum(['Tasa valor recibido']),
    observacionConcepto: getStr(['Observación / concepto', 'Observacion / concepto']),
    cpcEnlace: getNum(['CPC de enlace', 'CPC enlace', 'CPC']),
    ctr: getNum(['CTR', 'CTR (%)']),
    cpm: getNum(['CPM']),
    frecuencia: getNum(['Frecuencia']),
    parsedDate: parsedFecha.date,
    dateKey: parsedFecha.dateKey,
    monthKey: parsedFecha.monthKey,
  };
}

export function parseCSVBuffer(buffer: ArrayBuffer): { headers: string[]; records: RawRecord[] } {
  const text = decodeBufferSmart(buffer);
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('El archivo CSV no contiene registros suficientes.');
  }
  const delimiter = detectDelimiter(lines[0]);
  const headers = parseCSVLine(lines[0], delimiter).map((h) => h.trim());

  if (!headers.includes('Tipo registro') && !headers.includes('Producto normalizado')) {
    throw new Error(
      'Estructura no reconocida. Se esperan columnas de la base unificada Naru (por ejemplo: Tipo registro, ID único, Producto normalizado).'
    );
  }

  const records: RawRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseCSVLine(lines[i], delimiter);
    const map: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      map[h] = vals[idx] ?? '';
    });
    records.push(buildRecordFromMap(map, i));
  }
  return { headers, records };
}

export function parseExcelBuffer(buffer: ArrayBuffer): { headers: string[]; records: RawRecord[] } {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  if (!workbook.SheetNames.length) {
    throw new Error('El archivo Excel no contiene hojas.');
  }

  // Pick sheet containing "Tipo registro" or fallback to first sheet
  let targetSheetName = workbook.SheetNames[0];
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const preview = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
    if (preview.length > 0 && Array.isArray(preview[0])) {
      const firstRow = preview[0].map((v) => String(v ?? '').trim());
      if (firstRow.includes('Tipo registro') || firstRow.includes('Producto normalizado')) {
        targetSheetName = name;
        break;
      }
    }
  }

  const sheet = workbook.Sheets[targetSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (matrix.length < 2) {
    throw new Error('La hoja seleccionada en Excel no tiene filas de datos.');
  }

  const headers = (matrix[0] as unknown[]).map((h) => String(h ?? '').trim());
  if (!headers.includes('Tipo registro') && !headers.includes('Producto normalizado')) {
    throw new Error(
      'Columnas incompatibles en el Excel. Asegúrate de cargar la hoja principal de BD Unificada (con Tipo registro, ID único, Producto normalizado).'
    );
  }

  const records: RawRecord[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i] as unknown[];
    const hasContent = row.some((cell) => String(cell ?? '').trim() !== '');
    if (!hasContent) continue;
    const map: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      map[h] = row[idx] ?? '';
    });
    records.push(buildRecordFromMap(map, i));
  }

  return { headers, records };
}

export async function parseUploadedFile(file: File): Promise<{ headers: string[]; records: RawRecord[]; fileName: string }> {
  const buffer = await file.arrayBuffer();
  const ext = file.name.toLowerCase();
  if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
    const parsed = parseExcelBuffer(buffer);
    return { ...parsed, fileName: file.name };
  }
  if (ext.endsWith('.csv') || ext.endsWith('.txt')) {
    const parsed = parseCSVBuffer(buffer);
    return { ...parsed, fileName: file.name };
  }
  throw new Error('Formato no soportado. Por favor carga un archivo .xlsx, .xls o .csv.');
}

export async function loadBundledDataset(): Promise<{ headers: string[]; records: RawRecord[]; fileName: string }> {
  const response = await fetch('/assets/aistudio/BD_Unificada_ec5bd564.csv');
  if (!response.ok) {
    throw new Error(`No se pudo leer la base unificada local (${response.status}).`);
  }
  const buffer = await response.arrayBuffer();
  const parsed = parseCSVBuffer(buffer);
  return { ...parsed, fileName: 'BD Unificada (BD_Unificada.csv)' };
}
