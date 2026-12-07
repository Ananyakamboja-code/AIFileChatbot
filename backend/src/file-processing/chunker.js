import { cleanText } from './textCleaner.js';

const DEFAULT_CHUNK_SIZE = 1000; // approx characters per chunk
const DEFAULT_OVERLAP = 150; // characters of overlap to preserve context

/**
 * Split a long text into overlapping chunks, trying to break on sentence or
 * paragraph boundaries so chunks stay semantically coherent.
 *
 * @param {string} text
 * @param {{chunkSize?: number, overlap?: number, pageNumber?: number|null}} opts
 * @returns {{ chunkText: string, pageNumber: number|null }[]}
 */
export const chunkText = (text, opts = {}) => {
  const chunkSize = opts.chunkSize || DEFAULT_CHUNK_SIZE;
  const overlap = opts.overlap ?? DEFAULT_OVERLAP;
  const pageNumber = opts.pageNumber ?? null;

  const clean = cleanText(text);
  if (!clean) return [];

  // Split into sentences/paragraph units first.
  const units = clean
    .split(/(?<=[.!?])\s+|\n{2,}/)
    .map((u) => u.trim())
    .filter(Boolean);

  const chunks = [];
  let current = '';

  const pushCurrent = () => {
    const t = current.trim();
    if (t) chunks.push({ chunkText: t, pageNumber });
  };

  for (const unit of units) {
    // If a single unit is larger than chunkSize, hard-split it.
    if (unit.length > chunkSize) {
      pushCurrent();
      current = '';
      for (let i = 0; i < unit.length; i += chunkSize - overlap) {
        chunks.push({ chunkText: unit.slice(i, i + chunkSize).trim(), pageNumber });
      }
      continue;
    }

    if ((current + ' ' + unit).trim().length > chunkSize) {
      pushCurrent();
      // Start next chunk with a tail overlap of the previous chunk.
      const tail = current.slice(-overlap);
      current = (tail + ' ' + unit).trim();
    } else {
      current = (current + ' ' + unit).trim();
    }
  }
  pushCurrent();

  return chunks.filter((c) => c.chunkText.length > 0);
};

export default chunkText;
