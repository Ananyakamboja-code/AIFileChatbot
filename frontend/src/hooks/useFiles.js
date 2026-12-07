import { useCallback, useEffect, useRef, useState } from 'react';
import { listFiles } from '../services/fileApi.js';

/**
 * Loads the user's files and polls while any file is still processing so the
 * UI reflects PENDING → PROCESSING → READY/FAILED transitions automatically.
 */
export function useFiles() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const data = await listFiles();
      setFiles(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Poll every 3s while something is processing.
  useEffect(() => {
    const anyProcessing = files.some(
      (f) => f.uploadStatus === 'PENDING' || f.uploadStatus === 'PROCESSING',
    );
    if (anyProcessing && !pollRef.current) {
      pollRef.current = setInterval(refresh, 3000);
    } else if (!anyProcessing && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [files, refresh]);

  return { files, loading, error, refresh, setFiles };
}
