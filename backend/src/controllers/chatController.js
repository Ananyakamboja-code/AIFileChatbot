import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { assertOwnsFiles } from '../services/fileService.js';
import { generateAnswer } from '../rag/chatService.js';
import {
  listConversations,
  getConversation,
  deleteConversation as deleteConversationSvc,
  createConversation,
  addMessage,
} from '../services/conversationService.js';

/**
 * Main RAG chat endpoint.
 * Body: { message, fileIds: string[], conversationId? }
 * - Verifies the user owns all selected files.
 * - Creates a conversation if none supplied.
 * - Persists the user message, runs RAG, persists the assistant reply.
 */
export const chat = asyncHandler(async (req, res) => {
  const { message, fileIds, conversationId } = req.body;

  // Ownership + readiness check for every selected file.
  const files = await assertOwnsFiles(req.user.id, fileIds);

  // Resolve or create the conversation (ownership enforced).
  let conversation;
  if (conversationId) {
    conversation = await getConversation(req.user.id, conversationId);
  } else {
    // Title the conversation after the attached file(s), ChatGPT-style,
    // rather than the user's question text.
    const first = files[0]?.originalFilename || 'New chat';
    const title =
      files.length > 1 ? `${first} +${files.length - 1} more` : first;
    conversation = await createConversation(req.user.id, {
      fileIds: files.map((f) => f.id),
      title,
    });
  }

  // Load recent history for context (before adding the new message).
  const existing = await getConversation(req.user.id, conversation.id);
  const history = existing.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  // Persist the user's message.
  await addMessage(conversation.id, 'user', message);

  // Run the RAG pipeline.
  const { answer, sources } = await generateAnswer({
    fileIds,
    question: message,
    history,
  });

  // Persist the assistant reply.
  const assistantMessage = await addMessage(conversation.id, 'assistant', answer);

  res.json({
    success: true,
    data: {
      conversationId: conversation.id,
      message: {
        id: assistantMessage.id,
        role: 'assistant',
        content: answer,
        createdAt: assistantMessage.createdAt,
      },
      sources,
    },
  });
});

export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await listConversations(req.user.id);
  res.json({ success: true, data: { conversations } });
});

export const getConversationById = asyncHandler(async (req, res) => {
  const conversation = await getConversation(req.user.id, req.params.id);
  res.json({
    success: true,
    data: {
      conversation: {
        id: conversation.id,
        title: conversation.title,
        fileId: conversation.fileId,
        fileIds: conversation.fileIds || [],
        fileName: conversation.file?.originalFilename || null,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messages: conversation.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      },
    },
  });
});

export const deleteConversation = asyncHandler(async (req, res) => {
  const result = await deleteConversationSvc(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

/**
 * Append a message to an existing conversation and get an answer.
 * Uses the conversation's linked file if present; otherwise requires fileIds in body.
 */
export const postMessage = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const conversation = await getConversation(req.user.id, req.params.id);

  // Prefer the files stored on the conversation; allow the request to override/add.
  const fileIds =
    conversation.fileIds && conversation.fileIds.length > 0
      ? conversation.fileIds
      : conversation.fileId
        ? [conversation.fileId]
        : Array.isArray(req.body.fileIds)
          ? req.body.fileIds
          : [];

  if (fileIds.length === 0) {
    throw ApiError.badRequest('No file is associated with this conversation');
  }

  await assertOwnsFiles(req.user.id, fileIds);

  const history = conversation.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  await addMessage(conversation.id, 'user', message);
  const { answer, sources } = await generateAnswer({
    fileIds,
    question: message,
    history,
  });
  const assistantMessage = await addMessage(conversation.id, 'assistant', answer);

  res.json({
    success: true,
    data: {
      conversationId: conversation.id,
      message: {
        id: assistantMessage.id,
        role: 'assistant',
        content: answer,
        createdAt: assistantMessage.createdAt,
      },
      sources,
    },
  });
});
