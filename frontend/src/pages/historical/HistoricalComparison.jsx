import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import { historyService } from '../../services/historyService';

export default function HistoricalComparison() {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadComparison = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await historyService.getHistoricalComparison(period, customStart, customEnd);
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load historical comparison.');
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    loadComparison();
  }, [loadComparison]);

  if (loading) return <Loading label="Comparing historical reporting periods..." />;

  const metrics = data?.metrics || {
    current_volume: 0,
    previous_volume: 0,
    volume_change_pct: 0,
    positive_change_pct: 0,
    negative_change_pct: 0,
    current_positive_pct: 0,
    previous_positive_pct: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Historical Comparison</h1>
          <p>
            Compare current vs previous reporting periods across feedback volume, sentiment shifts, and issue frequency.
          </p>
        </div>

        <div className="header-actions">
          <div className="tab-group">
            <button
              type="button"
              className={`tab-btn ${period === 'month' ? 'active' : ''}`}
              onClick={() => setPeriod('month')}
            >
              Month vs Prev Month
            </button>
            <button
              type="button"
              className={`tab-btn ${period === 'week' ? 'active' : ''}`}
              onClick={() => setPeriod('week')}
            >
              Week vs Prev Week
            </button>
            <button
              type="button"
              className={`tab-btn ${period === 'custom' ? 'active' : ''}`}
              onClick={() => setPeriod('custom')}
            >
              Custom Split
            </button>
          </div>
        </div>
      </div>

      {period === 'custom' ? (
        <div className="card" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ minWidth: 180 }}>
            <label className="form-label">Current Window Start</label>
            <input
              type="date"
              className="form-input"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ minWidth: 180 }}>
            <label className="form-label">Current Window End</label>
            <input
              type="date"
              className="form-input"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={loadComparison}>
            Apply Dates
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="grid-4">
        <StatCard
          title="Current Period Volume"
          value={metrics.current_volume}
          delta={`${metrics.volume_change_pct >= 0 ? '+' : ''}${metrics.volume_change_pct}%`}
          deltaPositive={metrics.volume_change_pct >= 0}
          subtitle={`Previous period: ${metrics.previous_volume}`}
        />
        <StatCard
          title="Positive Sentiment"
          value={`${metrics.current_positive_pct}%`}
          delta={`${metrics.positive_change_pct >= 0 ? '+' : ''}${metrics.positive_change_pct}% pts`}
          deltaPositive={metrics.positive_change_pct >= 0}
          subtitle={`Previous: ${metrics.previous_positive_pct}%`}
        />
        <StatCard
          title="Negative Sentiment Shift"
          value={`${metrics.negative_change_pct >= 0 ? '+' : ''}${metrics.negative_change_pct}%`}
          delta={metrics.negative_change_pct <= 0 ? 'Improved' : 'Increased'}
          deltaPositive={metrics.negative_change_pct <= 0}
          subtitle="Change in negative feedback share"
        />
        <StatCard
          title="Comparison Window"
          value={data?.current_label || 'Current'}
          subtitle={`Compared to ${data?.previous_label || 'Previous'}`}
        />
      </section>

      <section className="grid-12">
        <ChartCard
          className="col-span-7"
          title="Volume Comparison Over Time"
          subtitle="Current period trajectory vs previous baseline"
        >
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={data?.series || []} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="current" name="Current Period" stroke="#4F46E5" strokeWidth={2.5} />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name="Previous Period"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="col-span-5"
          title="Issue Frequency Comparison"
          subtitle="Top issues compared across the two periods"
        >
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={data?.issue_comparison || []} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="issue_name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="current_count" name="Current" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="previous_count" name="Previous" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      <section className="grid-2">
        <ChartCard title="Improvements" subtitle="Issues that decreased compared to the previous period">
          {(data?.improvements || []).length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)' }}>No measurable decreases detected between periods yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.improvements.map((item, i) => (
                <div key={i} className="alert alert-success">
                  <ArrowDownRight size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>{item.issue_name}</strong>: {item.previous_count} → {item.current_count} ({item.change_pct}%)
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Deteriorations" subtitle="Issues that increased compared to the previous period">
          {(data?.deteriorations || []).length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)' }}>No issue spikes detected between periods.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.deteriorations.map((item, i) => (
                <div key={i} className="alert alert-error">
                  <ArrowUpRight size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>{item.issue_name}</strong>: {item.previous_count} → {item.current_count} (+{item.change_pct}%)
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
      </section>
    </div>
  );
}
