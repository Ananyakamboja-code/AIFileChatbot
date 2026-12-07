import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import {
  uploadFile,
  getFiles,
  getFile,
  getFileStatus,
  deleteFile,
} from '../controllers/fileController.js';

const router = Router();

// All file routes require authentication and are scoped to the current user.
router.use(requireAuth);

// Wrap multer so its errors flow into the centralized error handler.
const handleUpload = (req, res, next) => {
  uploadSingle(req, res, (err) => {
    if (err) return next(err);
    next();
  });
};

router.post('/upload', handleUpload, uploadFile);
router.get('/', getFiles);
router.get('/:id', getFile);
router.get('/:id/status', getFileStatus);
router.delete('/:id', deleteFile);

export default router;
