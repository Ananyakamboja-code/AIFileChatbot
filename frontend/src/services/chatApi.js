import api from './api.js';

export const sendChat = ({ message, fileIds, conversationId }) =>
  api
    .post('/chat', { message, fileIds, conversationId })
    .then((r) => r.data.data);

export const listConversations = () =>
  api.get('/conversations').then((r) => r.data.data.conversations);

export const getConversation = (id) =>
  api.get(`/conversations/${id}`).then((r) => r.data.data.conversation);

export const deleteConversation = (id) =>
  api.delete(`/conversations/${id}`).then((r) => r.data.data);
