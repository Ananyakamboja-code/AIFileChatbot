import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFiles } from '../hooks/useFiles.js';
import { deleteFile } from '../services/fileApi.js';
import { useToast } from '../context/ToastContext.jsx';
import FileUploader from '../components/FileUploader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { formatShortDate, formatBytes, fileIcon } from '../utils/format.js';

export default function Files() {
  const { files, loading, refresh, setFiles } = useFiles();
  const toast = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const visible = useMemo(() => {
    let list = [...files];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((f) => f.originalFilename.toLowerCase().includes(q));
    }
    if (typeFilter !== 'all') {
      list = list.filter((f) => f.fileType === typeFilter);
    }
    list.sort((a, b) => {
      const da = new Date(a.createdAt).getTime();
      const db = new Date(b.createdAt).getTime();
      return sortDesc ? db - da : da - db;
    });
    return list;
  }, [files, search, typeFilter, sortDesc]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await deleteFile(id);
      setFiles((prev) => prev.filter((f) => f.id !== id));
      toast.success('File deleted');
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>My Data</h1>
          <p className="muted">All files you have uploaded.</p>
        </div>
      </div>

      <div className="card">
        <FileUploader onUploaded={refresh} />
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search files..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All types</option>
          <option value="pdf">PDF</option>
          <option value="docx">DOCX</option>
          <option value="txt">TXT</option>
          <option value="csv">CSV</option>
        </select>
        <button className="btn btn-ghost" onClick={() => setSortDesc((v) => !v)}>
          Date {sortDesc ? '↓' : '↑'}
        </button>
      </div>

      {loading ? (
        <div className="card center-pad">
          <LoadingSpinner size={32} label="Loading files..." />
        </div>
      ) : visible.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📂</div>
          <p>No files match your search.</p>
        </div>
      ) : (
        <div className="card table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Type</th>
                <th>Size</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => (
                <tr key={f.id}>
                  <td className="file-cell">
                    <span className="file-icon">{fileIcon(f.fileType)}</span>
                    <span className="file-name">{f.originalFilename}</span>
                  </td>
                  <td>{f.fileType.toUpperCase()}</td>
                  <td>{formatBytes(f.fileSize)}</td>
                  <td>
                    <StatusBadge status={f.uploadStatus} />
                    {f.uploadStatus === 'FAILED' && f.errorMessage && (
                      <div className="error-hint" title={f.errorMessage}>
                        {f.errorMessage}
                      </div>
                    )}
                  </td>
                  <td>{formatShortDate(f.createdAt)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={f.uploadStatus !== 'READY'}
                      onClick={() => navigate(`/chat/${f.id}`)}
                    >
                      Chat
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={deletingId === f.id}
                      onClick={() => handleDelete(f.id, f.originalFilename)}
                    >
                      {deletingId === f.id ? '...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
