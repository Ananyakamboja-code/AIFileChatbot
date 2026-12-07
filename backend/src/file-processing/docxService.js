import mammoth from 'mammoth';
import { cleanText } from './textCleaner.js';
import { chunkText } from './chunker.js';

/**
 * Extract meaningful paragraph text from a DOCX file (not binary).
 * mammoth.extractRawText preserves paragraph breaks as newlines.
 */
export const extractDocxChunks = async (filePath) => {
  const { value } = await mammoth.extractRawText({ path: filePath });
  const cleaned = cleanText(value);
  if (!cleaned) return [];
  return chunkText(cleaned, { pageNumber: null }).map((c, i) => ({
    ...c,
    chunkIndex: i,
  }));
};

export default extractDocxChunks;
