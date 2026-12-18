import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Database,
  MessageSquareText,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../context/AuthContext';
import { actionService } from '../../services/actionService';
import { analysisService } from '../../services/analysisService';
import { dashboardService } from '../../services/dashboardService';
import { feedbackService } from '../../services/feedbackService';

const SENTIMENT_COLORS = {
  positive: '#16A34A',
  neutral: '#F59E0B',
  negative: '#EF4444',
};

function badgeClassForPriority(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'high' || p === 'critical') return 'badge-negative';
  if (p === 'medium') return 'badge-neutral';
  return 'badge-muted';
}

function badgeClassForStatus(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') return 'badge-positive';
  if (s === 'in_progress' || s === 'in progress') return 'badge-neutral';
  return 'badge-muted';
}

function formatStatus(status) {
  if (status === 'in_progress') return 'In Progress';
  if (status === 'completed') return 'Completed';
  return 'Pending';
}

export default function Dashboard() {
  const { dateRange, searchQuery } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sampleLoading, setSampleLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionForm, setActionForm] = useState({
    title: '',
    description: '',
    priority: 'High',
    assignee: '',
    due_date: '',
  });
  const [savingAction, setSavingAction] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardService.getSummary({
        range: dateRange,
        search: searchQuery,
      });
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, [dateRange, searchQuery]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadSample = async () => {
    setSampleLoading(true);
    setError('');
    try {
      await feedbackService.loadSampleDataset();
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to load sample dataset.');
    } finally {
      setSampleLoading(false);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setError('');
    try {
      await analysisService.runAnalysis({});
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCycleStatus = async (action) => {
    const order = ['pending', 'in_progress', 'completed'];
    const currentIdx = order.indexOf(String(action.status || 'pending').toLowerCase());
    const nextStatus = order[(currentIdx + 1) % order.length];
    try {
      await actionService.updateAction(action.id, { status: nextStatus });
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to update action status.');
    }
  };

  const handleCreateAction = async (e) => {
    e.preventDefault();
    setSavingAction(true);
    try {
      await actionService.createAction({
        ...actionForm,
        status: 'pending',
      });
      setShowActionModal(false);
      setActionForm({ title: '', description: '', priority: 'High', assignee: '', due_date: '' });
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to create action.');
    } finally {
      setSavingAction(false);
    }
  };

  if (loading) {
    return <Loading label="Synthesizing FeedbackIQ dashboard..." />;
  }

  const totalFeedback = summary?.total_feedback ?? 0;
  const hasData = totalFeedback > 0;
  const sentiment = summary?.sentiment || {
    positive: 0,
    neutral: 0,
    negative: 0,
    positive_pct: 0,
    neutral_pct: 0,
    negative_pct: 0,
  };
  const donutData = [
    { name: 'Positive', value: sentiment.positive || 0, color: SENTIMENT_COLORS.positive },
    { name: 'Neutral', value: sentiment.neutral || 0, color: SENTIMENT_COLORS.neutral },
    { name: 'Negative', value: sentiment.negative || 0, color: SENTIMENT_COLORS.negative },
  ];

  const topIssues = summary?.top_issues || [];
  const volumeTrend = summary?.volume_trend || [];
  const historical = summary?.historical || {
    volume_change_pct: 0,
    positive_change_pct: 0,
    negative_change_pct: 0,
    series: [],
  };
  const actions = summary?.actions || [];
  const completedCount = actions.filter((a) => a.status === 'completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Page Title & Quick Actions */}
      <div className="page-header">
        <div>
          <h1>Customer Feedback Intelligence</h1>
          <p>
            Unified view of feedback volume, sentiment shifts, repeated issues, historical comparisons, trends, and tracked actions.
          </p>
        </div>

        <div className="header-actions">
          {summary?.data_origin ? (
            <span
              className={`badge ${
                summary.data_origin === 'sample' ? 'badge-neutral' : 'badge-positive'
              }`}
            >
              <Database size={12} />
              {summary.data_origin === 'sample'
                ? 'Sample Demo Data Active'
                : summary.data_origin === 'mixed'
                ? 'Uploaded + Sample Data'
                : 'User Uploaded Data'}
            </span>
          ) : null}

          <Link to="/upload" className="btn btn-secondary">
            <Upload size={16} />
            <span>Upload CSV</span>
          </Link>
          <Link to="/insights" className="btn btn-secondary">
            <Brain size={16} color="#4F46E5" />
            <span>Ask AI Memory</span>
          </Link>
          <button type="button" className="btn btn-primary" onClick={() => setShowActionModal(true)}>
            <Plus size={16} />
            <span>Create Action</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Dashboard notice:</strong> {error}
          </div>
        </div>
      ) : null}

      {hasData && (summary?.analyzed_feedback ?? 0) < totalFeedback ? (
        <div className="alert alert-info">
          <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>
              <strong>{totalFeedback - (summary?.analyzed_feedback ?? 0)}</strong> feedback record(s) awaiting Groq AI sentiment &amp; issue synthesis.
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleRunAnalysis}
              disabled={analyzing}
            >
              <Sparkles size={14} />
              <span>{analyzing ? 'Analyzing with Groq...' : 'Run Groq AI Analysis'}</span>
            </button>
          </div>
        </div>
      ) : null}

      {!hasData ? (
        <div className="empty-state">
          <MessageSquareText size={32} color="#4F46E5" />
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--color-text)' }}>
            No feedback records analyzed yet
          </h3>
          <p style={{ maxWidth: 520, fontSize: 13.5 }}>
            Upload your customer feedback CSV file (supports surveys, app reviews, support tickets) or load the built-in multi-month sample dataset to explore FeedbackIQ immediately.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            <Link to="/upload" className="btn btn-primary">
              <Upload size={16} />
              <span>Upload Feedback CSV</span>
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLoadSample}
              disabled={sampleLoading}
            >
              <Sparkles size={16} color="#4F46E5" />
              <span>{sampleLoading ? 'Loading Sample Data...' : 'Load Sample Dataset'}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* FEATURE 1: KPI Cards */}
          <section className="grid-4">
            <StatCard
              title="Total Feedback"
              value={totalFeedback.toLocaleString()}
              delta={`${historical.volume_change_pct >= 0 ? '+' : ''}${historical.volume_change_pct}% vs prev`}
              deltaPositive={historical.volume_change_pct >= 0}
              subtitle={`${summary?.dataset_count || 1} dataset(s) • ${summary?.sources?.length || 0} sources`}
              icon={MessageSquareText}
            />
            <StatCard
              title="Positive Sentiment"
              value={sentiment.positive.toLocaleString()}
              delta={`${sentiment.positive_pct}% share`}
              deltaPositive
              subtitle="Satisfied customer responses"
              icon={ThumbsUp}
              accentColor="#16A34A"
            />
            <StatCard
              title="Negative Sentiment"
              value={sentiment.negative.toLocaleString()}
              delta={`${sentiment.negative_pct}% share`}
              deltaPositive={false}
              subtitle="Complaints & friction points"
              icon={ThumbsDown}
              accentColor="#EF4444"
            />
            <StatCard
              title="Neutral Sentiment"
              value={sentiment.neutral.toLocaleString()}
              subtitle={`${sentiment.neutral_pct}% share • Questions & general notes`}
              icon={TrendingUp}
              accentColor="#F59E0B"
            />
          </section>

          {/* FEATURE 1 (Volume Trend) + FEATURE 2 (Sentiment Summary) */}
          <section className="grid-12">
            <ChartCard
              className="col-span-7"
              title="Feedback Volume Trend"
              subtitle="Daily/periodic incoming customer feedback volume across channels"
              rightAction={
                <Link to="/trends" className="btn btn-secondary btn-sm">
                  Explore Trends
                </Link>
              }
            >
              <div style={{ width: '100%', height: 245 }}>
                <ResponsiveContainer>
                  <AreaChart data={volumeTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Feedback Count"
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      fill="url(#volumeFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              {summary?.sources?.length ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                    gap: 12,
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: '1px solid var(--color-border)',
                  }}
                >
                  {summary.sources.slice(0, 4).map((src) => (
                    <div key={src.source}>
                      <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{src.source}</div>
                      <div
                        className="tabular-nums"
                        style={{ fontWeight: 700, fontSize: 16, marginTop: 2 }}
                      >
                        {src.count}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </ChartCard>

            <ChartCard
              className="col-span-5"
              title="Sentiment Summary"
              subtitle="Distribution across analyzed feedback records"
              rightAction={
                <Link to="/sentiment" className="btn btn-secondary btn-sm">
                  View Details
                </Link>
              }
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ width: 175, height: 175, position: 'relative', margin: '0 auto' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={76}
                        paddingAngle={2}
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <strong className="tabular-nums" style={{ fontSize: 20 }}>
                      {sentiment.positive_pct}%
                    </strong>
                    <span style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>Positive</span>
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 150, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { label: 'Positive', count: sentiment.positive, pct: sentiment.positive_pct, color: '#16A34A' },
                    { label: 'Neutral', count: sentiment.neutral, pct: sentiment.neutral_pct, color: '#F59E0B' },
                    { label: 'Negative', count: sentiment.negative, pct: sentiment.negative_pct, color: '#EF4444' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: item.color,
                          }}
                        />
                        {item.label}
                      </span>
                      <span className="mono tabular-nums" style={{ fontSize: 12.5 }}>
                        {item.pct}% ({item.count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {summary?.ai_sentiment_note ? (
                <div className="alert alert-info" style={{ marginTop: 14 }}>
                  <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: 13 }}>{summary.ai_sentiment_note}</span>
                </div>
              ) : null}
            </ChartCard>
          </section>

          {/* FEATURE 3 (Most Repeated Issues) + FEATURE 4 (Historical Comparison) */}
          <section className="grid-12">
            <ChartCard
              className="col-span-6"
              title="Most Repeated Issues (Top 5)"
              subtitle="Click any issue to inspect related customer feedback"
              rightAction={
                <Link to="/issues" className="btn btn-secondary btn-sm">
                  Full Ranking
                </Link>
              }
            >
              {topIssues.length === 0 ? (
                <div className="empty-state">
                  <p>Run AI analysis on your uploaded feedback to extract ranked issues.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {topIssues.slice(0, 5).map((issue, idx) => {
                    const maxFreq = topIssues[0]?.frequency || 1;
                    const widthPct = Math.max(10, Math.round((issue.frequency / maxFreq) * 100));
                    return (
                      <button
                        key={issue.id || issue.issue_name}
                        type="button"
                        onClick={() => setSelectedIssue(issue)}
                        style={{
                          textAlign: 'left',
                          background: 'var(--color-bg)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '12px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                            <span
                              className="mono"
                              style={{
                                width: 24,
                                height: 24,
                                borderRadius: 6,
                                background: idx < 2 ? 'var(--color-navy)' : 'var(--color-surface-subtle)',
                                color: idx < 2 ? '#FFFFFF' : 'var(--color-text)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              {idx + 1}
                            </span>
                            <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-text)' }}>
                              {issue.issue_name}
                            </span>
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <span className="mono tabular-nums" style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                              {issue.frequency} mentions
                            </span>
                            <span className={`badge ${badgeClassForPriority(issue.priority || issue.severity)}`}>
                              {issue.priority || issue.severity || 'Medium'}
                            </span>
                          </div>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${widthPct}%`,
                              background:
                                String(issue.severity || '').toLowerCase() === 'high'
                                  ? '#EF4444'
                                  : '#4F46E5',
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ChartCard>

            <ChartCard
              className="col-span-6"
              title="Historical Comparison"
              subtitle="Current period vs previous period shifts"
              rightAction={
                <Link to="/historical" className="btn btn-secondary btn-sm">
                  Compare Periods
                </Link>
              }
            >
              <div className="grid-3" style={{ marginBottom: 14 }}>
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Volume Shift</div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {historical.volume_change_pct >= 0 ? '+' : ''}
                    {historical.volume_change_pct}%
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Positive Shift</div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: '#16A34A' }}
                  >
                    {historical.positive_change_pct >= 0 ? '+' : ''}
                    {historical.positive_change_pct}%
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Negative Shift</div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: '#EF4444' }}
                  >
                    {historical.negative_change_pct >= 0 ? '+' : ''}
                    {historical.negative_change_pct}%
                  </div>
                </div>
              </div>

              <div style={{ width: '100%', height: 210 }}>
                <ResponsiveContainer>
                  <LineChart data={historical.series || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="current"
                      name="Current Period"
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="previous"
                      name="Previous Period"
                      stroke="#94A3B8"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </section>

          {/* FEATURE 5 (Trend Summary) + FEATURE 6 (Action Tracking) */}
          <section className="grid-12">
            <ChartCard
              className="col-span-5"
              title="Trend & Memory Signals"
              subtitle="Calculated shifts and persistent memory insights"
              rightAction={
                <Link to="/insights" className="btn btn-secondary btn-sm">
                  Open AI Insights
                </Link>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(summary?.trend_highlights || []).length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
                    Upload multiple dates of feedback to detect rising, falling, and emerging patterns.
                  </p>
                ) : (
                  summary.trend_highlights.map((item, idx) => (
                    <div
                      key={idx}
                      className={`alert ${
                        item.direction === 'up'
                          ? 'alert-warning'
                          : item.direction === 'down'
                          ? 'alert-success'
                          : 'alert-info'
                      }`}
                    >
                      <TrendingUp size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <strong style={{ fontSize: 13 }}>{item.label}: </strong>
                        <span style={{ fontSize: 13 }}>{item.detail}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ChartCard>

            <ChartCard
              className="col-span-7"
              title="Action Tracking"
              subtitle={`${completedCount} of ${actions.length} improvement actions completed`}
              rightAction={
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to="/actions" className="btn btn-secondary btn-sm">
                    Manage All
                  </Link>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowActionModal(true)}
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              }
            >
              {actions.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={24} color="#4F46E5" />
                  <p>No action items yet. Create one or convert an AI recommendation into a task.</p>
                </div>
              ) : (
                <div className="grid-2">
                  {actions.slice(0, 4).map((act) => (
                    <div
                      key={act.id}
                      style={{
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 14,
                        background: 'var(--color-bg)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{act.title}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                            {act.description}
                          </div>
                        </div>
                        <span className={`badge ${badgeClassForPriority(act.priority)}`}>{act.priority}</span>
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                        Owner: {act.assignee || 'Unassigned'} {act.due_date ? `• Due ${act.due_date}` : ''}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingTop: 8,
                          borderTop: '1px solid var(--color-border)',
                        }}
                      >
                        <span className={`badge ${badgeClassForStatus(act.status)}`}>
                          {formatStatus(act.status)}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCycleStatus(act)}
                        >
                          Cycle Status
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ChartCard>
          </section>
        </>
      )}

      {/* Issue Evidence Modal */}
      {selectedIssue ? (
        <div className="modal-backdrop" onClick={() => setSelectedIssue(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
                  {selectedIssue.issue_name}
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
                  {selectedIssue.frequency} mentions • Severity: {selectedIssue.severity}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedIssue(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
              {(selectedIssue.examples || []).length === 0 ? (
                <p style={{ color: 'var(--color-text-secondary)' }}>No sample comments attached.</p>
              ) : (
                selectedIssue.examples.map((ex, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-bg)',
                    }}
                  >
                    <div className="mono" style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginBottom: 4 }}>
                      {ex.feedback_id || `FB-${i + 1}`} • {ex.source || 'Feedback'} • {ex.date || ''}
                    </div>
                    <p style={{ fontSize: 13.5 }}>{ex.feedback_text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Action Modal */}
      {showActionModal ? (
        <div className="modal-backdrop" onClick={() => setShowActionModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>Create Improvement Action</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowActionModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateAction} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Action Title</label>
                <input
                  className="form-input"
                  required
                  value={actionForm.title}
                  onChange={(e) => setActionForm({ ...actionForm, title: e.target.value })}
                  placeholder="e.g., Fix checkout timeout on mobile Safari"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  required
                  value={actionForm.description}
                  onChange={(e) => setActionForm({ ...actionForm, description: e.target.value })}
                  placeholder="Specific steps and expected outcome..."
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={actionForm.priority}
                    onChange={(e) => setActionForm({ ...actionForm, priority: e.target.value })}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    className="form-input"
                    value={actionForm.assignee}
                    onChange={(e) => setActionForm({ ...actionForm, assignee: e.target.value })}
                    placeholder="e.g., Elena Rostova"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={actionForm.due_date}
                  onChange={(e) => setActionForm({ ...actionForm, due_date: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowActionModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingAction}>
                  {savingAction ? 'Saving...' : 'Save Action'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
