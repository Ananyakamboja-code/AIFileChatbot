const MAP = {
  READY: { label: '✓ Ready', cls: 'badge-ready' },
  PROCESSING: { label: 'Processing...', cls: 'badge-processing' },
  PENDING: { label: 'Pending', cls: 'badge-pending' },
  FAILED: { label: '✕ Failed', cls: 'badge-failed' },
};

export default function StatusBadge({ status }) {
  const s = MAP[status] || MAP.PENDING;
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}
