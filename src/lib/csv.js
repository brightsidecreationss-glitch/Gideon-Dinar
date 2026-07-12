function toCsvValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function toCsv(rows) {
  return rows.map((row) => row.map(toCsvValue).join(',')).join('\r\n');
}

// Parses a CSV File in-browser (no server round trip). Uses Papa Parse.
export async function parseCsvFile(file) {
  const Papa = (await import('papaparse')).default;
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_'),
      complete: (results) => resolve(results.data),
      error: reject,
    });
  });
}
