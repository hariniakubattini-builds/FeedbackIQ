import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Plus, Sparkles } from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';
import { actionService } from '../../services/actionService';
import { historyService } from '../../services/historyService';

function priorityBadge(val) {
  const v = String(val || '').toLowerCase();
  if (v === 'high' || v === 'critical') return 'badge-negative';
  if (v === 'medium') return 'badge-neutral';
  return 'badge-muted';
}

export default function IssueRanking() {
  const { dateRange, searchQuery } = useAuth();
  const [rankingData, setRankingData] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await historyService.getIssueRanking({ range: dateRange });
      setRankingData(res);
      if (res?.issues?.length && !selectedIssue) {
        setSelectedIssue(res.issues[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load issue ranking.');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleConvertRecommendation = async (rec) => {
    setActionNotice('');
    try {
      await actionService.createAction({
        title: rec.problem_identified,
        description: `${rec.suggested_improvement} (Expected impact: ${rec.expected_impact || 'Improved customer satisfaction'})`,
        priority: rec.priority || 'High',
        status: 'pending',
        related_issue: rec.related_issue || rec.problem_identified,
      });
      setActionNotice(`Converted "${rec.problem_identified}" into an Action Tracking task.`);
    } catch (err) {
      setError(err.message || 'Unable to create action from recommendation.');
    }
  };

  if (loading) return <Loading label="Ranking recurring customer issues..." />;

  const q = searchQuery.trim().toLowerCase();
  const issues = (rankingData?.issues || []).filter(
    (item) => !q || String(item.issue_name || '').toLowerCase().includes(q)
  );
  const recommendations = rankingData?.recommendations || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Issue Ranking &amp; Recommendations</h1>
          <p>
            Most repeated customer complaints ranked by frequency, severity, and business priority, paired with grounded AI recommendations.
          </p>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {actionNotice ? (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{actionNotice}</span>
        </div>
      ) : null}

      {issues.length === 0 ? (
        <div className="empty-state">
          <p>No ranked customer issues found yet. Upload feedback and run AI analysis to surface recurring issues.</p>
        </div>
      ) : (
        <>
          <section className="grid-12">
            <ChartCard
              className="col-span-6"
              title="Issue Frequency Distribution"
              subtitle="Top detected problems across customer feedback"
            >
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={issues.slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis
                      type="category"
                      dataKey="issue_name"
                      width={140}
                      tick={{ fontSize: 12, fill: '#0F172A' }}
                    />
                    <Tooltip />
                    <Bar dataKey="frequency" name="Mentions" fill="#4F46E5" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              className="col-span-6"
              title={selectedIssue ? `Evidence: ${selectedIssue.issue_name}` : 'Related Customer Feedback'}
              subtitle="Select a row in the ranking table to inspect verbatim customer quotes"
            >
              {selectedIssue ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto' }}>
                  {(selectedIssue.examples || []).length === 0 ? (
                    <p style={{ color: 'var(--color-text-secondary)' }}>No sample quotes attached.</p>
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
                        <div style={{ fontSize: 13.5 }}>{ex.feedback_text}</div>
                      </div>
                    ))
                  )}
                </div>
              ) : null}
            </ChartCard>
          </section>

          <ChartCard title="Issue Ranking Table" subtitle="Click any row to inspect supporting customer evidence">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Customer Issue</th>
                    <th>Mentions</th>
                    <th>Share</th>
                    <th>Severity</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue, idx) => (
                    <tr
                      key={issue.id || issue.issue_name}
                      onClick={() => setSelectedIssue(issue)}
                      style={{
                        cursor: 'pointer',
                        background:
                          selectedIssue?.issue_name === issue.issue_name ? 'var(--color-primary-soft)' : undefined,
                      }}
                    >
                      <td className="mono">#{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{issue.issue_name}</td>
                      <td className="mono tabular-nums">{issue.frequency}</td>
                      <td className="mono tabular-nums">{issue.share_pct ?? 0}%</td>
                      <td>
                        <span className={`badge ${priorityBadge(issue.severity)}`}>{issue.severity}</span>
                      </td>
                      <td>
                        <span className={`badge ${priorityBadge(issue.priority)}`}>{issue.priority}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>

          <ChartCard
            title="AI-Generated Business Recommendations"
            subtitle="Grounded in analyzed feedback evidence — convert directly into tracked tasks"
          >
            {recommendations.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>
                Run AI analysis to generate grounded business recommendations.
              </p>
            ) : (
              <div className="grid-2">
                {recommendations.map((rec, idx) => (
                  <div
                    key={rec.id || idx}
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 16,
                      background: 'var(--color-bg)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 15 }}>
                          <Sparkles size={15} color="#4F46E5" />
                          {rec.problem_identified}
                        </span>
                        <span className={`badge ${priorityBadge(rec.priority)}`}>{rec.priority}</span>
                      </div>
                      <p style={{ fontSize: 13.5, color: 'var(--color-text)' }}>
                        <strong>Recommendation:</strong> {rec.suggested_improvement}
                      </p>
                      {rec.supporting_evidence ? (
                        <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                          <strong>Evidence:</strong> {rec.supporting_evidence}
                        </p>
                      ) : null}
                      {rec.expected_impact ? (
                        <p style={{ fontSize: 12.5, color: 'var(--color-positive-text)' }}>
                          <strong>Expected impact:</strong> {rec.expected_impact}
                        </p>
                      ) : null}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                      <span className="badge badge-muted">{rec.related_issue || 'General'}</span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleConvertRecommendation(rec)}
                      >
                        <Plus size={14} />
                        <span>Convert to Action</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
        </>
      )}
    </div>
  );
}
