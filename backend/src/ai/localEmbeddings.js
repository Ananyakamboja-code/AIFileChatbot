import { config } from '../config/env.js';

/**
 * Local, in-process text embeddings using @xenova/transformers.
 * No API key or external service required. The model (~90 MB for
 * all-MiniLM-L6-v2, 384-dim) is downloaded once and cached on disk.
 *
 * The library is imported lazily so the app starts fast and only pays the
 * load cost when embeddings are actually needed.
 */

let extractorPromise = null;

const getExtractor = async () => {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline, env } = await import('@xenova/transformers');
      // Allow downloading models from the HF hub (cached afterwards).
      env.allowLocalModels = true;
      return pipeline('feature-extraction', config.ai.localEmbeddingModel);
    })();
  }
  return extractorPromise;
};

/**
 * Embed an array of strings locally.
 * @param {string[]} texts
 * @returns {Promise<number[][]>}
 */
export const embedTextsLocal = async (texts) => {
  const extractor = await getExtractor();
  const vectors = [];
  for (const text of texts) {
    // mean pooling + normalization gives a single sentence vector.
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    vectors.push(Array.from(output.data));
  }
  return vectors;
};

export default embedTextsLocal;
