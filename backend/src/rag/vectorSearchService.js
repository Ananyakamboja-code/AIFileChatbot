import prisma from '../config/prisma.js';
import { embedText } from '../ai/embeddingService.js';

/**
 * Vector storage & search WITHOUT the pgvector extension.
 *
 * Embeddings are stored as JSON-encoded float arrays in `document_chunks.embedding`.
 * At query time we load the candidate chunks for the selected files and rank them
 * by cosine similarity in Node. This keeps the app fully functional on a plain
 * PostgreSQL install. For very large corpora, switching to pgvector is recommended.
 */

/** Cosine similarity between two equal-length numeric vectors. */
const cosineSimilarity = (a, b) => {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * Persist chunks with their embeddings for a file.
 *
 * @param {string} fileId
 * @param {{chunkText:string, chunkIndex:number, pageNumber:number|null}[]} chunks
 * @param {number[][]} embeddings aligned by index with chunks
 */
export const storeChunksWithEmbeddings = async (fileId, chunks, embeddings) => {
  const data = chunks.map((c, i) => ({
    fileId,
    chunkText: c.chunkText,
    chunkIndex: c.chunkIndex,
    pageNumber: c.pageNumber ?? null,
    embedding: JSON.stringify(embeddings[i]),
  }));
  // createMany is efficient and safe (parameterized by Prisma).
  await prisma.documentChunk.createMany({ data });
};

/**
 * Retrieve the most relevant chunks across the given files for a query,
 * ranked by cosine similarity computed in Node.
 *
 * @param {string[]} fileIds files owned by the requesting user (verified upstream)
 * @param {string} query user question
 * @param {number} topK number of chunks to return
 */
export const retrieveRelevantChunks = async (fileIds, query, topK = 6) => {
  if (!fileIds || fileIds.length === 0) return [];

  const queryVec = await embedText(query);

  const chunks = await prisma.documentChunk.findMany({
    where: { fileId: { in: fileIds }, embedding: { not: null } },
    include: { file: { select: { originalFilename: true } } },
  });

  const scored = [];
  for (const dc of chunks) {
    let vec;
    try {
      vec = JSON.parse(dc.embedding);
    } catch {
      continue; // skip malformed embeddings
    }
    const score = cosineSimilarity(queryVec, vec);
    scored.push({
      id: dc.id,
      fileId: dc.fileId,
      chunkText: dc.chunkText,
      chunkIndex: dc.chunkIndex,
      pageNumber: dc.pageNumber,
      fileName: dc.file?.originalFilename || 'document',
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
};

export default retrieveRelevantChunks;
