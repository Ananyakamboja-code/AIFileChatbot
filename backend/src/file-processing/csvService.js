import fs from 'fs/promises';
import { parse } from 'csv-parse/sync';
import { chunkText } from './chunker.js';

/**
 * Convert CSV rows into human-readable searchable text.
 * Each row becomes a block like:
 *   Name: John
 *   Age: 25
 *   Department: Electronics
 * Multiple rows are grouped per chunk for efficiency.
 */
export const extractCsvChunks = async (filePath) => {
  const raw = await fs.readFile(filePath, 'utf-8');

  const records = parse(raw, {
    columns: true, // first row as headers
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  if (!records || records.length === 0) return [];

  // Turn each record into a readable "key: value" block.
  const rowTexts = records.map((row, idx) => {
    const lines = Object.entries(row)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(([k, v]) => `${k}: ${v}`);
    return `Row ${idx + 1}\n${lines.join('\n')}`;
  });

  // Group several rows per chunk so retrieval has enough context but chunks
  // don't get too big. ~15 rows per chunk is a reasonable default.
  const ROWS_PER_CHUNK = 15;
  const chunks = [];
  for (let i = 0; i < rowTexts.length; i += ROWS_PER_CHUNK) {
    const block = rowTexts.slice(i, i + ROWS_PER_CHUNK).join('\n\n');
    // A very large block still gets sub-chunked by the generic chunker.
    const sub = chunkText(block, { pageNumber: null });
    chunks.push(...sub);
  }

  return chunks.map((c, i) => ({ ...c, chunkIndex: i }));
};

export default extractCsvChunks;
