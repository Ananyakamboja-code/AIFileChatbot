import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Behind a reverse proxy (Render), trust the first hop so req.ip and the
// rate limiter see the real client address.
if (config.env === 'production') {
  app.set('trust proxy', 1);
}

// CORS: allow the configured SPA origins and send credentials (cookies).
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow non-browser tools (no origin) and configured client URLs.
      if (!origin || config.clientUrls.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', aiConfigured: config.ai.enabled });
});

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api', chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
