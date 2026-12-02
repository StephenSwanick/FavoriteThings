import { read, utils } from "xlsx";

const EXCEL_EXTENSIONS = /\.(xlsx|xlsm|xls)$/i;

export function isExcelRosterFileName(fileName: string): boolean {
  return EXCEL_EXTENSIONS.test(fileName.trim());
}

/** First worksheet → CSV text (same columns as our roster template). */
export function excelWorkbookToCsv(buffer: ArrayBuffer): string {
  const wb = read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error("No worksheet found in this file.");
  }
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    throw new Error("Could not read the first worksheet.");
  }
  return utils.sheet_to_csv(sheet);
}

/** First worksheet → row objects (avoids CSV multiline / comma issues). */
export function excelWorkbookToRows(
  buffer: ArrayBuffer,
): Record<string, unknown>[] {
  const wb = read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error("No worksheet found in this file.");
  }
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    throw new Error("Could not read the first worksheet.");
  }
  return utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
}