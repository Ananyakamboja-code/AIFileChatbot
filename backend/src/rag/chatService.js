import client, { assertChatConfigured } from '../ai/aiClient.js';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { retrieveRelevantChunks } from './vectorSearchService.js';

/**
 * Build the system + user prompt.
 * The assistant prefers the document, but may fall back to general knowledge
 * (clearly labeled) when the document doesn't cover the question.
 */
const buildMessages = (question, contextChunks, history = []) => {
  const context = contextChunks
    .map((c, i) => {
      const page = c.pageNumber ? ` (page ${c.pageNumber})` : '';
      return `[Source ${i + 1} — ${c.fileName}${page}]\n${c.chunkText}`;
    })
    .join('\n\n---\n\n');

  const system = `You are a helpful assistant for questions about an uploaded document.

How to answer:
- FIRST, use the CONTEXT (excerpts from the user's document) whenever it is relevant.
  When you use it, cite the source or page, e.g. "According to page 5...".
- If the CONTEXT does not contain the answer, still help the user by giving a clear,
  accurate general answer from your own knowledge. In that case begin with a brief note
  like "This isn't covered in the document, but in general:" so the user knows the
  difference between document facts and general information.
- Be concise, clear, and helpful. Never refuse to answer.

CONTEXT:
${context || '(no relevant excerpts were found in the document)'}`;

  // Include a short window of prior turns for conversational continuity.
  const historyMessages = history.slice(-6).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }));

  return [
    { role: 'system', content: system },
    ...historyMessages,
    { role: 'user', content: question },
  ];
};

/**
 * Run the full RAG pipeline: retrieve relevant chunks, then ask the LLM to
 * answer grounded strictly in those chunks.
 *
 * @param {{ fileIds: string[], question: string, history?: any[] }} args
 * @returns {Promise<{ answer: string, sources: any[] }>}
 */
export const generateAnswer = async ({ fileIds, question, history = [] }) => {
  assertChatConfigured();

  // Retrieve relevant excerpts. May be empty — the model can still answer generally.
  const chunks = (await retrieveRelevantChunks(fileIds, question, 6)) || [];

  const messages = buildMessages(question, chunks, history);

  let response;
  try {
    response = await client.post('/chat/completions', {
      model: config.ai.model,
      messages,
      temperature: 0.3,
    });
  } catch (err) {
    const detail = err.response?.data?.error?.message || err.message;
    throw ApiError.internal(`Chat completion failed: ${detail}`);
  }

  const answer =
    response.data?.choices?.[0]?.message?.content?.trim() ||
    'Sorry, I could not generate an answer. Please try again.';

  // Only show source chips when the document was actually available to draw from.
  const sources = chunks.map((c) => ({
    fileId: c.fileId,
    fileName: c.fileName,
    pageNumber: c.pageNumber ?? null,
    chunkIndex: c.chunkIndex,
  }));

  return { answer, sources };
};

export default generateAnswer;
