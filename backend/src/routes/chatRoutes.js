import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { chatSchema, messageSchema } from '../utils/validators.js';
import {
  chat,
  getConversations,
  getConversationById,
  deleteConversation,
  postMessage,
} from '../controllers/chatController.js';

const router = Router();

router.use(requireAuth);

// RAG chat (creates or continues a conversation).
router.post('/chat', validateBody(chatSchema), chat);

// Conversation management.
router.get('/conversations', getConversations);
router.get('/conversations/:id', getConversationById);
router.delete('/conversations/:id', deleteConversation);
router.post('/conversations/:id/messages', validateBody(messageSchema), postMessage);

export default router;
