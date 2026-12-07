/** A single chat bubble. Assistant messages can show source citations. */
export default function ChatMessage({ role, content, sources }) {
  const isUser = role === 'user';
  return (
    <div className={`chat-msg ${isUser ? 'chat-msg-user' : 'chat-msg-ai'}`}>
      <div className="chat-msg-role">{isUser ? 'You' : 'AI'}</div>
      <div className="chat-bubble">
        <p className="chat-content">{content}</p>
        {!isUser && sources && sources.length > 0 && (
          <div className="chat-sources">
            <span className="chat-sources-label">Sources:</span>
            {sources.map((s, i) => (
              <span key={i} className="chat-source-chip">
                {s.fileName}
                {s.pageNumber ? ` · p.${s.pageNumber}` : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
