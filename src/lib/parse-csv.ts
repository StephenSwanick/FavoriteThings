/** Minimal RFC-style CSV parse for bulk roster import (no dependency). */
export function parseCsv(text: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const nonEmpty = lines.filter((l) => l.trim().length > 0);
  if (nonEmpty.length === 0) {
    return { headers: [], rows: [] };
  }
  const headers = parseCsvLine(nonEmpty[0]!).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const cells = parseCsvLine(nonEmpty[i]!);
    const row: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      row[key] = (cells[c] ?? "").trim();
    }
    rows.push(row);
  }
  return { headers, rows };
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function rosterCsvTemplateHeaders(favoriteFieldKeys: string[]): string[] {
  return [
    "firstName",
    "lastName",
    "birthMonth",
    "birthDay",
    "birthYear",
    "recipientType",
    "schoolWide",
    "gradeCatalogKeys",
    "workEmail",
    "giftEmail",
    "locationLabel",
    ...favoriteFieldKeys,
  ];
}

export function rosterCsvTemplateContent(favoriteFieldKeys: string[]): string {
  const headers = rosterCsvTemplateHeaders(favoriteFieldKeys);
  const example = [
    "Alex",
    "Lee",
    "3",
    "15",
    "",
    "teacher",
    "false",
    "3",
    "alee@cannon.edu",
    "",
    "Room 204",
    ...favoriteFieldKeys.map(() => ""),
  ];
  return `${headers.join(",")}\n${example.map(escapeCsvCell).join(",")}\n`;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}