import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFiles } from '../hooks/useFiles.js';
import FileUploader from '../components/FileUploader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { formatShortDate, fileIcon } from '../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const { files, loading, refresh } = useFiles();
  const [showUploader, setShowUploader] = useState(false);
  const navigate = useNavigate();

  const handleUploaded = () => {
    setShowUploader(false);
    refresh();
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className="muted">Upload documents and chat with their contents.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowUploader((v) => !v)}
        >
          + Upload File
        </button>
      </div>

      {showUploader && (
        <div className="card">
          <FileUploader onUploaded={handleUploaded} />
        </div>
      )}

      <h2 className="section-title">Your Files</h2>

      {loading ? (
        <div className="card center-pad">
          <LoadingSpinner size={32} label="Loading files..." />
        </div>
      ) : files.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📂</div>
          <p>You haven&apos;t uploaded any files yet.</p>
          <button className="btn btn-primary" onClick={() => setShowUploader(true)}>
            Upload Your First File
          </button>
        </div>
      ) : (
        <div className="card table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Type</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.id}>
                  <td className="file-cell">
                    <span className="file-icon">{fileIcon(f.fileType)}</span>
                    <span className="file-name">{f.originalFilename}</span>
                  </td>
                  <td>{f.fileType.toUpperCase()}</td>
                  <td><StatusBadge status={f.uploadStatus} /></td>
                  <td>{formatShortDate(f.createdAt)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={f.uploadStatus !== 'READY'}
                      onClick={() => navigate(`/chat/${f.id}`)}
                    >
                      Open Chat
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
