import { TrendingDown, TrendingUp } from 'lucide-react';

export default function StatCard({
  title,
  value,
  delta,
  deltaPositive,
  subtitle,
  icon: Icon,
  accentColor = 'var(--color-primary)',
}) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'var(--color-text-muted)',
          }}
        >
          {title}
        </span>
        {Icon ? (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-primary-soft)',
              color: accentColor,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={17} />
          </div>
        ) : null}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <span
          className="tabular-nums"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 28,
            fontWeight: 700,
            color: 'var(--color-text)',
          }}
        >
          {value}
        </span>
        {delta !== undefined && delta !== null ? (
          <span className={`badge ${deltaPositive ? 'badge-positive' : 'badge-negative'} tabular-nums`}>
            {deltaPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {delta}
          </span>
        ) : null}
      </div>

      {subtitle ? (
        <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>{subtitle}</div>
      ) : null}
    </div>
  );
}
