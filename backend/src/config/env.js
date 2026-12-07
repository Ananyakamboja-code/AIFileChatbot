import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized, validated environment configuration.
 * Reading env vars in one place makes misconfiguration easy to spot.
 */
const required = (key, value) => {
  if (!value) {
    // Don't crash for optional integrations (Google/AI) — only warn.
    // Crashing only happens for truly required values below.
  }
  return value;
};

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  jwt: {
    secret: process.env.JWT_SECRET || 'insecure_dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL ||
      'http://localhost:5000/api/auth/google/callback',
    get enabled() {
      return Boolean(this.clientId && this.clientSecret);
    },
  },

  ai: {
    baseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    // Embedding provider: 'local' runs a model in-process (no key/service needed);
    // 'api' uses the OpenAI-compatible embeddings endpoint above.
    embeddingProvider: (process.env.EMBEDDING_PROVIDER || 'api').toLowerCase(),
    embeddingModel: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
    localEmbeddingModel:
      process.env.LOCAL_EMBEDDING_MODEL || 'Xenova/all-MiniLM-L6-v2',
    embeddingDim: parseInt(process.env.EMBEDDING_DIM || '1536', 10),
    // Chat is enabled when an API key is present. Embeddings can work without a
    // key when using the local provider.
    get chatEnabled() {
      return Boolean(this.apiKey);
    },
    get embeddingsEnabled() {
      return this.embeddingProvider === 'local' || Boolean(this.apiKey);
    },
    get enabled() {
      return this.chatEnabled && this.embeddingsEnabled;
    },
  },

  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
  },
};

// Fail fast only on genuinely required secrets in production.
if (config.env === 'production') {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required in production');
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required in production');
  }
}

export default config;
