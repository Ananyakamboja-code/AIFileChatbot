import client from './aiClient.js';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { embedTextsLocal } from './localEmbeddings.js';

/**
 * Generate embeddings for one or more input strings.
 * Routes to a local in-process model or an OpenAI-compatible API based on
 * config.ai.embeddingProvider.
 *
 * @param {string|string[]} input
 * @returns {Promise<number[][]>} array of embedding vectors
 */
export const embedTexts = async (input) => {
  const inputs = Array.isArray(input) ? input : [input];
  if (inputs.length === 0) return [];

  // Local provider: no API key needed.
  if (config.ai.embeddingProvider === 'local') {
    try {
      return await embedTextsLocal(inputs);
    } catch (err) {
      throw ApiError.internal(`Local embedding failed: ${err.message}`);
    }
  }

  // API provider: requires a key.
  if (!config.ai.apiKey) {
    throw ApiError.internal(
      'Embeddings via API require AI_API_KEY, or set EMBEDDING_PROVIDER=local.',
    );
  }

  try {
    // Fast path: batched request (OpenAI + newer Ollama support arrays).
    const { data } = await client.post('/embeddings', {
      model: config.ai.embeddingModel,
      input: inputs,
    });
    return data.data
      .sort((a, b) => a.index - b.index)
      .map((d) => d.embedding);
  } catch (err) {
    // Fallback: some providers (older Ollama) only accept a single string.
    // Retry one input at a time before giving up.
    try {
      const vectors = [];
      for (const single of inputs) {
        const { data } = await client.post('/embeddings', {
          model: config.ai.embeddingModel,
          input: single,
        });
        vectors.push(data.data[0].embedding);
      }
      return vectors;
    } catch (err2) {
      const detail =
        err2.response?.data?.error?.message ||
        err.response?.data?.error?.message ||
        err2.message;
      throw ApiError.internal(`Embedding request failed: ${detail}`);
    }
  }
};

/** Convenience helper for a single string. */
export const embedText = async (text) => {
  const [vec] = await embedTexts([text]);
  return vec;
};

/** Format a JS number array as a pgvector literal: '[0.1,0.2,...]' */
export const toVectorLiteral = (vec) => `[${vec.join(',')}]`;

export default embedTexts;
