import { useRef, useState } from 'react';
import { uploadFile } from '../services/fileApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { fileIcon } from '../utils/format.js';

const ACCEPT = '.pdf,.docx,.txt,.csv';
const ALLOWED_EXT = ['pdf', 'docx', 'txt', 'csv'];

/**
 * ChatGPT-style input: a paperclip button attaches files inline (uploaded on
 * the spot), attachments show as chips above the textbox, and the message is
 * sent together with the attached file ids.
 *
 * Props:
 *  - attachments: [{ id, name, type, status }]  (controlled by parent)
 *  - onAddAttachment(file)  called with the uploaded file record
 *  - onRemoveAttachment(id)
 *  - onSend(text)
 *  - disabled
 */
export default function ChatInput({
  attachments = [],
  onAddAttachment,
  onRemoveAttachment,
  onSend,
  disabled,
}) {
  const [value, setValue] = useState('');
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  const toast = useToast();

  const submit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit(e);
    }
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList);
    setUploading(true);
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_EXT.includes(ext)) {
        toast.error(`${file.name}: unsupported type (PDF, DOCX, TXT, CSV).`);
        continue;
      }
      if (file.size === 0) {
        toast.error(`${file.name} is empty.`);
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop
        const uploaded = await uploadFile(file);
        onAddAttachment?.(uploaded);
      } catch (err) {
        toast.error(`${file.name}: ${err.message || 'upload failed'}`);
      }
    }
    setUploading(false);
  };

  const onPick = (e) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = '';
  };

  return (
    <form className="chat-input-wrap" onSubmit={submit}>
      {(attachments.length > 0 || uploading) && (
        <div className="attach-chips">
          {attachments.map((a) => (
            <span key={a.id} className={`attach-chip status-${a.status?.toLowerCase()}`}>
              <span className="file-icon">{fileIcon(a.type)}</span>
              <span className="attach-name">{a.name}</span>
              {a.status === 'READY' ? (
                <span className="attach-ready">✓</span>
              ) : a.status === 'FAILED' ? (
                <span className="attach-failed">✕</span>
              ) : (
                <span className="attach-spinner" />
              )}
              <button
                type="button"
                className="attach-remove"
                onClick={() => onRemoveAttachment?.(a.id)}
                aria-label={`Remove ${a.name}`}
              >
                ×
              </button>
            </span>
          ))}
          {uploading && <span className="attach-chip"><span className="attach-spinner" /> uploading…</span>}
        </div>
      )}

      <div className="chat-input">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          onChange={onPick}
          hidden
        />
        <button
          type="button"
          className="attach-btn"
          onClick={() => inputRef.current?.click()}
          title="Attach files (PDF, DOCX, TXT, CSV)"
          aria-label="Attach files"
        >
          📎
        </button>
        <textarea
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            attachments.length === 0
              ? 'Attach files with 📎, then ask a question...'
              : 'Ask a question about your files...'
          }
          disabled={disabled}
        />
        <button className="btn btn-primary" disabled={disabled || !value.trim()}>
          Send
        </button>
      </div>
    </form>
  );
}
