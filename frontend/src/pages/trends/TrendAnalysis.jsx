import { useCallback, useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowDownRight, ArrowUpRight, Repeat, Sparkles } from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';
import { historyService } from '../../services/historyService';

export default function TrendAnalysis() {
  const { dateRange } = useAuth();
  const [filter, setFilter] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTrends = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await historyService.getTrends({ range: dateRange, filter });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load trend analysis.');
    } finally {
      setLoading(false);
    }
  }, [dateRange, filter]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  if (loading) return <Loading label="Calculating timestamped trends..." />;

  const calculated = data?.calculated_trends || {
    increasing: [],
    decreasing: [],
    emerging: [],
    recurring: [],
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Trend Analysis</h1>
          <p>
            Time-series feedback &amp; sentiment trends with clear separation between calculated database metrics and AI interpretations.
          </p>
        </div>

        <div className="header-actions">
          <select
            className="form-select"
            style={{ width: 210 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter trends"
          >
            <option value="all">All Trend Signals</option>
            <option value="increasing">Increasing Problems</option>
            <option value="decreasing">Decreasing Problems</option>
            <option value="emerging">Emerging Issues</option>
            <option value="recurring">Recurring Issues</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="grid-12">
        <ChartCard
          className="col-span-6"
          title="Feedback Volume & Negative Share Over Time"
          subtitle="Calculated directly from record timestamps in SQLite"
        >
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={data?.volume_series || []} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" name="Total Volume" stroke="#4F46E5" strokeWidth={2.5} />
                <Line type="monotone" dataKey="negative" name="Negative Count" stroke="#EF4444" strokeWidth={2} />
                <Line type="monotone" dataKey="positive" name="Positive Count" stroke="#16A34A" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="col-span-6"
          title="AI Trend Interpretation"
          subtitle="Synthesized narrative separated from raw calculated numbers"
        >
          <div className="alert alert-info" style={{ marginBottom: 14 }}>
            <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>AI Summary ({data?.ai_status || 'Calculated + Groq'}):</strong>
              <p style={{ marginTop: 4 }}>
                {data?.ai_summary ||
                  'Run analysis on timestamped feedback to generate an AI interpretation of emerging and recurring shifts.'}
              </p>
            </div>
          </div>

          <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
            Note: The cards below show deterministic SQLite timestamp calculations (first half vs second half of the active window).
          </div>
        </ChartCard>
      </section>

      <section className="grid-2">
        <ChartCard title="Increasing &amp; Emerging Problems (Calculated)" subtitle="Issues rising in recent timestamps">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {calculated.increasing.map((item, i) => (
              <div key={`inc-${i}`} className="alert alert-error">
                <ArrowUpRight size={17} style={{ flexShrink: 0 }} />
                <div>
                  <strong>{item.issue_name}</strong> — Increased from {item.early_count} to {item.recent_count} mentions
                </div>
              </div>
            ))}
            {calculated.emerging.map((item, i) => (
              <div key={`em-${i}`} className="alert alert-warning">
                <Sparkles size={17} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Emerging: {item.issue_name}</strong> — {item.recent_count} recent mentions (0 earlier)
                </div>
              </div>
            ))}
            {calculated.increasing.length === 0 && calculated.emerging.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>No rising or newly emerging issues detected.</p>
            ) : null}
          </div>
        </ChartCard>

        <ChartCard title="Decreasing &amp; Recurring Problems (Calculated)" subtitle="Issues cooling down or persisting across periods">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {calculated.decreasing.map((item, i) => (
              <div key={`dec-${i}`} className="alert alert-success">
                <ArrowDownRight size={17} style={{ flexShrink: 0 }} />
                <div>
                  <strong>{item.issue_name}</strong> — Decreased from {item.early_count} to {item.recent_count} mentions
                </div>
              </div>
            ))}
            {calculated.recurring.map((item, i) => (
              <div key={`rec-${i}`} className="alert alert-info">
                <Repeat size={17} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Recurring: {item.issue_name}</strong> — Appeared in {item.periods_present} time buckets ({item.total_count} total)
                </div>
              </div>
            ))}
            {calculated.decreasing.length === 0 && calculated.recurring.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>No decreasing or recurring multi-period issues detected yet.</p>
            ) : null}
          </div>
        </ChartCard>
      </section>
    </div>
  );
}
