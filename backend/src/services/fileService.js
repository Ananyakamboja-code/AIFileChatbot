import fs from 'fs/promises';
import prisma from '../config/prisma.js';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { extractChunks } from '../file-processing/index.js';
import { embedTexts } from '../ai/embeddingService.js';
import { storeChunksWithEmbeddings } from '../rag/vectorSearchService.js';

/** Serializable view of a file row for API responses. */
export const toPublicFile = (f) => ({
  id: f.id,
  originalFilename: f.originalFilename,
  fileType: f.fileType,
  fileSize: f.fileSize,
  uploadStatus: f.uploadStatus,
  errorMessage: f.errorMessage || null,
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

/**
 * Process an uploaded file end-to-end (runs asynchronously after upload):
 * extract text → chunk → embed → store embeddings → mark READY (or FAILED).
 */
export const processFile = async (fileId) => {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) return;

  try {
    await prisma.file.update({
      where: { id: fileId },
      data: { uploadStatus: 'PROCESSING', errorMessage: null },
    });

    const chunks = await extractChunks(file.fileType, file.filePath);

    if (!chunks || chunks.length === 0) {
      throw new Error('No readable text could be extracted from this file');
    }

    // Embed in batches to respect provider limits.
    const BATCH = 64;
    for (let i = 0; i < chunks.length; i += BATCH) {
      const batch = chunks.slice(i, i + BATCH);
      const embeddings = await embedTexts(batch.map((c) => c.chunkText));
      await storeChunksWithEmbeddings(file.id, batch, embeddings);
    }

    await prisma.file.update({
      where: { id: fileId },
      data: { uploadStatus: 'READY', errorMessage: null },
    });
  } catch (err) {
    // Clean up any partial chunks so a retry starts fresh.
    await prisma.documentChunk.deleteMany({ where: { fileId } }).catch(() => {});
    await prisma.file.update({
      where: { id: fileId },
      data: {
        uploadStatus: 'FAILED',
        errorMessage: err.message?.slice(0, 500) || 'Processing failed',
      },
    });
  }
};

/** List all files owned by a user, newest first. */
export const listUserFiles = async (userId) => {
  const files = await prisma.file.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
  return files.map(toPublicFile);
};

/** Fetch a single file, enforcing ownership. */
export const getUserFile = async (userId, fileId) => {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file || file.userId !== userId) {
    throw ApiError.notFound('File not found');
  }
  return file;
};

/**
 * Delete a file and all associated data (chunks/embeddings cascade via FK),
 * remove the physical file, and detach conversations.
 */
export const deleteUserFile = async (userId, fileId) => {
  const file = await getUserFile(userId, fileId);

  // Remove physical file from storage (ignore if already gone).
  await fs.unlink(file.filePath).catch(() => {});

  // document_chunks cascade-delete via FK; conversations.file_id is SET NULL.
  await prisma.file.delete({ where: { id: file.id } });

  return { id: file.id };
};

/** Verify the user owns every file id in the list; returns the file rows. */
export const assertOwnsFiles = async (userId, fileIds) => {
  const files = await prisma.file.findMany({
    where: { id: { in: fileIds }, userId },
  });
  if (files.length !== fileIds.length) {
    throw ApiError.forbidden('One or more files do not belong to you');
  }
  const notReady = files.filter((f) => f.uploadStatus !== 'READY');
  if (notReady.length > 0) {
    throw ApiError.badRequest(
      'One or more selected files are not ready yet. Please wait for processing to finish.',
    );
  }
  return files;
};

export { config };
