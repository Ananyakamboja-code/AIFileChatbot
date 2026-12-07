import { extractPdfChunks } from './pdfService.js';
import { extractDocxChunks } from './docxService.js';
import { extractTxtChunks } from './txtService.js';
import { extractCsvChunks } from './csvService.js';
import ApiError from '../utils/ApiError.js';

/**
 * Map a normalized file type to its extractor and return page-aware chunks.
 * @param {string} fileType one of: pdf, docx, txt, csv
 * @param {string} filePath absolute path to the stored file
 */
export const extractChunks = async (fileType, filePath) => {
  switch (fileType) {
    case 'pdf':
      return extractPdfChunks(filePath);
    case 'docx':
      return extractDocxChunks(filePath);
    case 'txt':
      return extractTxtChunks(filePath);
    case 'csv':
      return extractCsvChunks(filePath);
    default:
      throw ApiError.badRequest(`Unsupported file type: ${fileType}`);
  }
};

export default extractChunks;
