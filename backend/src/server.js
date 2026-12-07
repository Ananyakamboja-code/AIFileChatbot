import app from './app.js';
import { config } from './config/env.js';
import prisma from './config/prisma.js';

const start = async () => {
  try {
    // Verify DB connectivity up front for a clear startup error.
    await prisma.$connect();
    // eslint-disable-next-line no-console
    console.log('[db] connected');

    const server = app.listen(config.port, () => {
      // eslint-disable-next-line no-console
      console.log(`[server] listening on http://localhost:${config.port}`);
      // eslint-disable-next-line no-console
      console.log(
        `[ai] chat=${config.ai.chatEnabled ? config.ai.model : 'disabled'} | embeddings=${
          config.ai.embeddingProvider === 'local'
            ? `local:${config.ai.localEmbeddingModel}`
            : config.ai.embeddingModel
        }`,
      );
      if (!config.ai.chatEnabled) {
        // eslint-disable-next-line no-console
        console.warn(
          '[warn] Chat provider not configured — set AI_API_KEY to enable chat.',
        );
      }
      if (!config.google.enabled) {
        // eslint-disable-next-line no-console
        console.warn(
          '[warn] Google OAuth not configured — set GOOGLE_CLIENT_ID/SECRET to enable it.',
        );
      }
    });

    const shutdown = async () => {
      // eslint-disable-next-line no-console
      console.log('\n[server] shutting down...');
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[server] failed to start:', err);
    process.exit(1);
  }
};

start();
