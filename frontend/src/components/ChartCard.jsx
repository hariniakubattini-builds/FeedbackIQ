export default function ChartCard({ title, subtitle, rightAction, children, className = '' }) {
  return (
    <section className={`card ${className}`} style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
        </div>
        {rightAction ? <div>{rightAction}</div> : null}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>{children}</div>
    </section>
  );
}
