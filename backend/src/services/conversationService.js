import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

/** List a user's conversations with a lightweight preview. */
export const listConversations = async (userId) => {
  const conversations = await prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      file: { select: { originalFilename: true, fileType: true } },
      _count: { select: { messages: true } },
    },
  });
  return conversations.map((c) => ({
    id: c.id,
    title: c.title,
    fileId: c.fileId,
    fileIds: c.fileIds || [],
    fileName: c.file?.originalFilename || null,
    messageCount: c._count.messages,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));
};

/** Fetch a conversation with messages, enforcing ownership. */
export const getConversation = async (userId, conversationId) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      file: { select: { id: true, originalFilename: true } },
    },
  });
  if (!conversation || conversation.userId !== userId) {
    throw ApiError.notFound('Conversation not found');
  }
  return conversation;
};

/** Delete a conversation (and its messages via cascade), enforcing ownership. */
export const deleteConversation = async (userId, conversationId) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });
  if (!conversation || conversation.userId !== userId) {
    throw ApiError.notFound('Conversation not found');
  }
  await prisma.conversation.delete({ where: { id: conversationId } });
  return { id: conversationId };
};

/** Create a conversation for a set of files (any number). */
export const createConversation = async (userId, { fileIds = [], title }) => {
  return prisma.conversation.create({
    data: {
      userId,
      // Keep a single fileId only for a friendly display name when there's one file.
      fileId: fileIds.length === 1 ? fileIds[0] : null,
      fileIds,
      title: title || 'New conversation',
    },
  });
};

/** Append a message to a conversation and bump its updatedAt. */
export const addMessage = async (conversationId, role, content) => {
  const message = await prisma.message.create({
    data: { conversationId, role, content },
  });
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
  return message;
};
