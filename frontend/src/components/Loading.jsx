export default function Loading({ label = 'Loading FeedbackIQ data...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
        gap: 12,
        color: 'var(--color-text-secondary)',
      }}
    >
      <div className="spinner" />
      <span style={{ fontSize: 13.5 }}>{label}</span>
    </div>
  );
}
