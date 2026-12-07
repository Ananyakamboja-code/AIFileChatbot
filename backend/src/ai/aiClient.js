import axios from 'axios';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/**
 * Thin axios client for an OpenAI-compatible API.
 * Works with OpenAI, OpenRouter, Together, local Ollama (OpenAI mode), etc.
 * The provider is fully configured via environment variables.
 */
const client = axios.create({
  baseURL: config.ai.baseUrl,
  headers: {
    'Content-Type': 'application/json',
    ...(config.ai.apiKey ? { Authorization: `Bearer ${config.ai.apiKey}` } : {}),
  },
  timeout: 60000,
});

/** Assert the chat provider is configured (needs an API key). */
export const assertChatConfigured = () => {
  if (!config.ai.chatEnabled) {
    throw ApiError.internal(
      'Chat provider is not configured. Set AI_API_KEY (and AI_BASE_URL/AI_MODEL) in the backend .env.',
    );
  }
};

// Backwards-compatible alias.
export const assertAiConfigured = assertChatConfigured;

export default client;
