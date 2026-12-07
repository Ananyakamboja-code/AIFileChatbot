import fs from 'fs/promises';
import { cleanText } from './textCleaner.js';
import { chunkText } from './chunker.js';

/** Read a plain-text file and split it into chunks. */
export const extractTxtChunks = async (filePath) => {
  const raw = await fs.readFile(filePath, 'utf-8');
  const cleaned = cleanText(raw);
  if (!cleaned) return [];
  return chunkText(cleaned, { pageNumber: null }).map((c, i) => ({
    ...c,
    chunkIndex: i,
  }));
};

export default extractTxtChunks;
