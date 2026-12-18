import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ThumbsDown, ThumbsUp, Minus } from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../context/AuthContext';
import { historyService } from '../../services/historyService';

const SENTIMENT_COLORS = {
  Positive: '#16A34A',
  Neutral: '#F59E0B',
  Negative: '#EF4444',
};

export default function SentimentAnalysis() {
  const { dateRange, searchQuery } = useAuth();
  const [data, setData] = useState(null);
  const [sourceFilter, setSourceFilter] = useState('');
  const [sentimentTab, setSentimentTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await historyService.getSentimentSummary({
        range: dateRange,
        source: sourceFilter,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load sentiment analysis.');
    } finally {
      setLoading(false);
    }
  }, [dateRange, sourceFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <Loading label="Loading sentiment breakdown..." />;

  const summary = data?.summary || {
    total: 0,
    positive: 0,
    neutral: 0,
    negative: 0,
    positive_pct: 0,
    neutral_pct: 0,
    negative_pct: 0,
  };
  const donutData = [
    { name: 'Positive', value: summary.positive },
    { name: 'Neutral', value: summary.neutral },
    { name: 'Negative', value: summary.negative },
  ];

  const examples = (data?.examples || []).filter((ex) => {
    const matchesTab =
      sentimentTab === 'all' || String(ex.sentiment || '').toLowerCase() === sentimentTab;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(ex.feedback_text || '').toLowerCase().includes(q) ||
      String(ex.topic || '').toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Sentiment Analysis</h1>
          <p>
            Customer opinion distribution, sentiment trajectory over time, emotion breakdown, and verbatim examples.
          </p>
        </div>

        <div className="header-actions">
          <select
            className="form-select"
            style={{ width: 180 }}
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter by source"
          >
            <option value="">All Sources</option>
            {(data?.sources || []).map((s) => (
              <option key={s.source} value={s.source}>
                {s.source}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="grid-3">
        <StatCard
          title="Positive Sentiment"
          value={`${summary.positive_pct}%`}
          subtitle={`${summary.positive.toLocaleString()} positive records`}
          icon={ThumbsUp}
          accentColor="#16A34A"
        />
        <StatCard
          title="Neutral Sentiment"
          value={`${summary.neutral_pct}%`}
          subtitle={`${summary.neutral.toLocaleString()} neutral records`}
          icon={Minus}
          accentColor="#F59E0B"
        />
        <StatCard
          title="Negative Sentiment"
          value={`${summary.negative_pct}%`}
          subtitle={`${summary.negative.toLocaleString()} negative records`}
          icon={ThumbsDown}
          accentColor="#EF4444"
        />
      </section>

      {summary.total === 0 ? (
        <div className="empty-state">
          <p>No analyzed sentiment data available yet. Upload feedback or load the sample dataset on the Dashboard.</p>
        </div>
      ) : (
        <>
          <section className="grid-12">
            <ChartCard
              className="col-span-5"
              title="Sentiment Distribution"
              subtitle={`Across ${summary.total.toLocaleString()} analyzed entries`}
            >
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 8 }}>
                {donutData.map((d) => (
                  <span key={d.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: SENTIMENT_COLORS[d.name],
                      }}
                    />
                    {d.name}: <strong>{d.value}</strong>
                  </span>
                ))}
              </div>
            </ChartCard>

            <ChartCard
              className="col-span-7"
              title="Sentiment Over Time"
              subtitle="Positive, neutral, and negative counts by date period"
            >
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <AreaChart data={data?.over_time || []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="positive" stackId="1" stroke="#16A34A" fill="#DCFCE7" />
                    <Area type="monotone" dataKey="neutral" stackId="1" stroke="#F59E0B" fill="#FEF3C7" />
                    <Area type="monotone" dataKey="negative" stackId="1" stroke="#EF4444" fill="#FEE2E2" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </section>

          <ChartCard
            title="Sentiment by Source"
            subtitle="Compare customer satisfaction across intake channels"
          >
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={data?.sources || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="source" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="positive" name="Positive" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="neutral" name="Neutral" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="negative" name="Negative" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title="Customer Feedback Examples"
            subtitle="Filter analyzed feedback items by sentiment polarity"
            rightAction={
              <div className="tab-group">
                {['all', 'positive', 'neutral', 'negative'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`tab-btn ${sentimentTab === tab ? 'active' : ''}`}
                    onClick={() => setSentimentTab(tab)}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
            }
          >
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sentiment</th>
                    <th>Topic / Emotion</th>
                    <th>Feedback</th>
                    <th>Source</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {examples.slice(0, 25).map((item) => {
                    const s = String(item.sentiment || 'neutral').toLowerCase();
                    const cls =
                      s === 'positive'
                        ? 'badge-positive'
                        : s === 'negative'
                        ? 'badge-negative'
                        : 'badge-neutral';
                    return (
                      <tr key={item.id}>
                        <td>
                          <span className={`badge ${cls}`}>{item.sentiment}</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{item.topic || 'General'}</div>
                          <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                            {item.emotion || '—'}
                          </div>
                        </td>
                        <td style={{ maxWidth: 460 }}>{item.feedback_text}</td>
                        <td>{item.source || 'Unknown'}</td>
                        <td className="mono">{item.date || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
