/**
 * Normalize extracted text: collapse excessive whitespace, strip control
 * characters, and normalize line endings while preserving paragraph breaks.
 */
export const cleanText = (raw) => {
  if (!raw) return '';
  return raw
    .replace(/\r\n?/g, '\n') // normalize line endings
    .replace(/\u0000/g, '') // strip null bytes
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '') // strip other control chars
    .replace(/[ \t]+/g, ' ') // collapse horizontal whitespace
    .replace(/\n{3,}/g, '\n\n') // collapse 3+ blank lines to a paragraph break
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
};

export default cleanText;
