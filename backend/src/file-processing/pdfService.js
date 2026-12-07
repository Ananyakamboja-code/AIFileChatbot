import fs from 'fs/promises';
import { createRequire } from 'module';
import { cleanText } from './textCleaner.js';
import { chunkText } from './chunker.js';

// pdf-parse is CommonJS; import its implementation directly to avoid the
// package's index.js debug-mode file read on import.
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

/**
 * Extract text from a PDF page-by-page and produce page-aware chunks.
 * Falls back gracefully if page splitting is not available.
 *
 * @returns {Promise<{ chunkText: string, chunkIndex: number, pageNumber: number|null }[]>}
 */
export const extractPdfChunks = async (filePath) => {
  const buffer = await fs.readFile(filePath);

  const pages = [];
  // pdf-parse invokes pagerender per page; we capture each page's text.
  const options = {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();
      const strings = textContent.items.map((item) => item.str);
      const pageText = strings.join(' ');
      pages.push(pageText);
      return pageText;
    },
  };

  const data = await pdfParse(buffer, options);

  let allChunks = [];
  if (pages.length > 0) {
    pages.forEach((pageText, idx) => {
      const cleaned = cleanText(pageText);
      if (!cleaned) return;
      const pageChunks = chunkText(cleaned, { pageNumber: idx + 1 });
      allChunks = allChunks.concat(pageChunks);
    });
  }

  // Fallback: if pagerender produced nothing, use the flat text output.
  if (allChunks.length === 0 && data.text) {
    allChunks = chunkText(data.text, { pageNumber: null });
  }

  return allChunks.map((c, i) => ({ ...c, chunkIndex: i }));
};

export default extractPdfChunks;
