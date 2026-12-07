import { useRef, useState } from 'react';
import { uploadFile } from '../services/fileApi.js';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';

const ACCEPT = '.pdf,.docx,.txt,.csv';
const ALLOWED_EXT = ['pdf', 'docx', 'txt', 'csv'];

/**
 * Drag-and-drop / click file uploader with progress.
 * Supports selecting or dropping MULTIPLE files at once; they upload one
 * after another and onUploaded is called for each successful upload.
 */
export default function FileUploader({ onUploaded, compact = false }) {
  const inputRef = useRef(null);
  const toast = useToast();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batch, setBatch] = useState({ current: 0, total: 0 });

  const validate = (file) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      toast.error(`${file.name}: unsupported type. Allowed: PDF, DOCX, TXT, CSV.`);
      return false;
    }
    if (file.size === 0) {
      toast.error(`${file.name} is empty.`);
      return false;
    }
    return true;
  };

  // Upload a list of files sequentially so the server + UI stay stable.
  const doUploadMany = async (fileList) => {
    const files = Array.from(fileList).filter(validate);
    if (files.length === 0) return;

    setUploading(true);
    setBatch({ current: 0, total: files.length });

    let success = 0;
    for (let i = 0; i < files.length; i += 1) {
      setBatch({ current: i + 1, total: files.length });
      setProgress(0);
      try {
        // eslint-disable-next-line no-await-in-loop
        const uploaded = await uploadFile(files[i], setProgress);
        success += 1;
        onUploaded?.(uploaded);
      } catch (err) {
        toast.error(`${files[i].name}: ${err.message || 'upload failed'}`);
      }
    }

    if (success > 0) {
      toast.success(
        success === 1
          ? 'File uploaded. Processing...'
          : `${success} files uploaded. Processing...`,
      );
    }
    setUploading(false);
    setProgress(0);
    setBatch({ current: 0, total: 0 });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) doUploadMany(e.dataTransfer.files);
  };

  const handleSelect = (e) => {
    if (e.target.files?.length) doUploadMany(e.target.files);
    e.target.value = '';
  };

  return (
    <div
      className={`uploader ${dragging ? 'dragging' : ''} ${compact ? 'uploader-compact' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !uploading && inputRef.current?.click()}
      role="button"
      tabIndex={0}
    >
      {/* `multiple` lets the OS picker select several files at once. */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        onChange={handleSelect}
        hidden
      />
      {uploading ? (
        <div className="uploader-progress">
          <LoadingSpinner size={28} />
          {batch.total > 1 && (
            <span className="uploader-batch">
              Uploading {batch.current} of {batch.total}
            </span>
          )}
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span>{progress}%</span>
        </div>
      ) : compact ? (
        <>
          <div className="uploader-icon">⬆️</div>
          <p className="uploader-title">Upload files</p>
          <p className="uploader-hint">Drop or click — PDF, DOCX, TXT, CSV</p>
        </>
      ) : (
        <>
          <div className="uploader-icon">⬆️</div>
          <p className="uploader-title">Drag &amp; Drop Files Here</p>
          <p className="uploader-or">OR</p>
          <button type="button" className="btn btn-primary">
            Choose Files
          </button>
          <p className="uploader-hint">
            Select one or more — PDF, DOCX, TXT, CSV, up to 10 MB each
          </p>
        </>
      )}
    </div>
  );
}
