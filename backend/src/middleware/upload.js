import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

// Ensure the upload directory exists.
const uploadDir = path.resolve(process.cwd(), config.upload.dir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Allowed extensions → normalized type + expected MIME types.
const ALLOWED = {
  '.pdf': { type: 'pdf', mimes: ['application/pdf'] },
  '.docx': {
    type: 'docx',
    mimes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  '.txt': { type: 'txt', mimes: ['text/plain'] },
  '.csv': { type: 'csv', mimes: ['text/csv', 'application/vnd.ms-excel', 'text/plain'] },
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    // Secure, unpredictable stored filename; never trust the original name.
    const ext = path.extname(file.originalname).toLowerCase();
    const random = crypto.randomBytes(16).toString('hex');
    cb(null, `${Date.now()}-${random}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const rule = ALLOWED[ext];
  if (!rule) {
    return cb(
      ApiError.badRequest(
        'Unsupported file type. Allowed types: PDF, DOCX, TXT, CSV.',
      ),
    );
  }
  // MIME check as a secondary guard (browsers vary, so we allow the known set).
  if (rule.mimes.length && !rule.mimes.includes(file.mimetype)) {
    // Some browsers send octet-stream; allow it but rely on extension + parsing.
    if (file.mimetype !== 'application/octet-stream') {
      return cb(
        ApiError.badRequest(
          `File MIME type "${file.mimetype}" does not match extension "${ext}".`,
        ),
      );
    }
  }
  file.normalizedType = rule.type;
  cb(null, true);
};

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('file');

export { uploadDir };
