export default function LoadingSpinner({ size = 24, label }) {
  return (
    <div className="spinner-wrap">
      <span
        className="spinner"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
}
