import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useFiles } from '../hooks/useFiles.js';
import {
  sendChat,
  listConversations,
  getConversation,
  deleteConversation,
} from '../services/chatApi.js';
import { useToast } from '../context/ToastContext.jsx';
import ChatMessage from '../components/ChatMessage.jsx';
import ChatInput from '../components/ChatInput.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function Chat() {
  const { fileId } = useParams();
  const { files, refresh } = useFiles();
  const toast = useToast();

  // Files attached to THIS chat (ChatGPT-style). Just a list of file ids;
  // live status/name are derived from the polled `files` list below.
  const [attachedIds, setAttachedIds] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [loadingConvo, setLoadingConvo] = useState(false);
  const scrollRef = useRef(null);

  const filesById = useMemo(() => {
    const map = {};
    files.forEach((f) => {
      map[f.id] = f;
    });
    return map;
  }, [files]);

  // Attachment view models (name/type/status) for the input chips.
  const attachments = useMemo(
    () =>
      attachedIds.map((id) => {
        const f = filesById[id];
        return {
          id,
          name: f?.originalFilename || 'file',
          type: f?.fileType || 'txt',
          status: f?.uploadStatus || 'PROCESSING',
        };
      }),
    [attachedIds, filesById],
  );

  // Only READY files can actually be queried.
  const readyAttachedIds = useMemo(
    () => attachments.filter((a) => a.status === 'READY').map((a) => a.id),
    [attachments],
  );

  // Preselect the file from the URL (/chat/:fileId).
  useEffect(() => {
    if (fileId) setAttachedIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
  }, [fileId]);

  const refreshConversations = async () => {
    try {
      setConversations(await listConversations());
    } catch {
      /* non-fatal */
    }
  };
  useEffect(() => {
    refreshConversations();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  // Attach a freshly uploaded file (or any file) to this chat.
  const addAttachment = (uploaded) => {
    refresh(); // start polling for its processing status
    if (uploaded?.id) {
      setAttachedIds((prev) => (prev.includes(uploaded.id) ? prev : [...prev, uploaded.id]));
    }
  };
  const removeAttachment = (id) =>
    setAttachedIds((prev) => prev.filter((x) => x !== id));

  const startNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setAttachedIds([]);
  };

  const loadConversation = async (id) => {
    setLoadingConvo(true);
    try {
      const convo = await getConversation(id);
      setActiveConversationId(convo.id);
      setMessages(convo.messages.map((m) => ({ role: m.role, content: m.content })));
      if (Array.isArray(convo.fileIds) && convo.fileIds.length > 0) {
        setAttachedIds(convo.fileIds);
      } else if (convo.fileId) {
        setAttachedIds([convo.fileId]);
      } else {
        setAttachedIds([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load conversation');
    } finally {
      setLoadingConvo(false);
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) startNewChat();
      toast.success('Conversation deleted');
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const handleSend = async (text) => {
    if (attachedIds.length === 0) {
      toast.error('Attach at least one file with 📎 first.');
      return;
    }
    if (readyAttachedIds.length === 0) {
      toast.info('Your files are still processing. Please wait for the ✓ then ask.');
      return;
    }
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);
    try {
      const data = await sendChat({
        message: text,
        fileIds: readyAttachedIds,
        conversationId: activeConversationId || undefined,
      });
      setActiveConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.message.content, sources: data.sources },
      ]);
      refreshConversations();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ ${err.message || 'Failed to get a response.'}` },
      ]);
    } finally {
      setSending(false);
    }
  };

  const topbarLabel =
    attachments.length > 0
      ? attachments.map((a) => a.name).join(', ')
      : 'Attach files with 📎 to start chatting';

  return (
    <div className="chat-layout">
      {/* Left rail: new chat + history */}
      <div className="chat-rail">
        <button className="btn btn-primary btn-block" onClick={startNewChat}>
          + New Chat
        </button>

        <div className="rail-section">
          <h3>Chat History</h3>
          {conversations.length === 0 ? (
            <p className="muted small">No conversations yet.</p>
          ) : (
            <ul className="history-list">
              {conversations.map((c) => (
                <li
                  key={c.id}
                  className={`history-item ${activeConversationId === c.id ? 'active' : ''}`}
                  onClick={() => loadConversation(c.id)}
                >
                  <span className="history-title">📄 {c.title}</span>
                  <button
                    className="history-delete"
                    onClick={(e) => handleDeleteConversation(e, c.id)}
                    aria-label="Delete conversation"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main chat area */}
      <div className="chat-main">
        <div className="chat-topbar">{topbarLabel}</div>

        <div className="chat-messages" ref={scrollRef}>
          {loadingConvo ? (
            <div className="center-pad">
              <LoadingSpinner size={28} label="Loading conversation..." />
            </div>
          ) : messages.length === 0 ? (
            <div className="chat-empty">
              <div className="empty-icon">💬</div>
              <p>Attach one or more files with 📎 and ask a question.</p>
              <p className="muted small">
                You can attach several files and ask across all of them.
              </p>
            </div>
          ) : (
            messages.map((m, i) => (
              <ChatMessage key={i} role={m.role} content={m.content} sources={m.sources} />
            ))
          )}
          {sending && (
            <div className="chat-msg chat-msg-ai">
              <div className="chat-msg-role">AI</div>
              <div className="chat-bubble">
                <LoadingSpinner size={18} label="Thinking..." />
              </div>
            </div>
          )}
        </div>

        <ChatInput
          attachments={attachments}
          onAddAttachment={addAttachment}
          onRemoveAttachment={removeAttachment}
          onSend={handleSend}
          disabled={sending}
        />
      </div>
    </div>
  );
}
