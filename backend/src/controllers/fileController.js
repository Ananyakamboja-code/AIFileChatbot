import fs from 'fs/promises';
import prisma from '../config/prisma.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import {
  processFile,
  listUserFiles,
  getUserFile,
  deleteUserFile,
  toPublicFile,
} from '../services/fileService.js';

/**
 * Handle an uploaded file: persist metadata, then kick off async processing.
 * Processing (extract/chunk/embed) runs in the background so the request
 * returns quickly with status PENDING/PROCESSING.
 */
export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }

  // Reject empty files.
  if (!req.file.size || req.file.size === 0) {
    await fs.unlink(req.file.path).catch(() => {});
    throw ApiError.badRequest('The uploaded file is empty');
  }

  const record = await prisma.file.create({
    data: {
      userId: req.user.id,
      originalFilename: req.file.originalname,
      storedFilename: req.file.filename,
      filePath: req.file.path,
      fileType: req.file.normalizedType,
      fileSize: req.file.size,
      uploadStatus: 'PENDING',
    },
  });

  // Fire-and-forget processing. Status is tracked in the DB.
  processFile(record.id).catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[processFile]', record.id, err);
  });

  res.status(201).json({ success: true, data: { file: toPublicFile(record) } });
});

export const getFiles = asyncHandler(async (req, res) => {
  const files = await listUserFiles(req.user.id);
  res.json({ success: true, data: { files } });
});

export const getFile = asyncHandler(async (req, res) => {
  const file = await getUserFile(req.user.id, req.params.id);
  res.json({ success: true, data: { file: toPublicFile(file) } });
});

export const getFileStatus = asyncHandler(async (req, res) => {
  const file = await getUserFile(req.user.id, req.params.id);
  res.json({
    success: true,
    data: {
      id: file.id,
      uploadStatus: file.uploadStatus,
      errorMessage: file.errorMessage || null,
    },
  });
});

export const deleteFile = asyncHandler(async (req, res) => {
  const result = await deleteUserFile(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});
