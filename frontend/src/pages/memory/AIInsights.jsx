import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Brain,
  Clock,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import { memoryService } from '../../services/memoryService';
import MemoryChat from './MemoryChat';

export default function AIInsights() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [recallQuery, setRecallQuery] = useState('');
  const [recallResults, setRecallResults] = useState([]);
  const [recalling, setRecalling] = useState(false);

  const [reflection, setReflection] = useState(null);
  const [reflecting, setReflecting] = useState(false);

  const [retainNote, setRetainNote] = useState('');
  const [retainStatus, setRetainStatus] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await memoryService.getInsightsOverview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load AI insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRecall = async (e) => {
    e.preventDefault();
    if (!recallQuery.trim()) return;
    setRecalling(true);
    setError('');
    try {
      const res = await memoryService.recallMemory(recallQuery.trim(), 8);
      setRecallResults(res?.memories || []);
    } catch (err) {
      setError(err.message || 'Recall failed.');
    } finally {
      setRecalling(false);
    }
  };

  const handleReflect = async () => {
    setReflecting(true);
    setError('');
    try {
      const res = await memoryService.reflectMemory(
        'recurring customer issues, sentiment shifts, and unresolved recommendations'
      );
      setReflection(res);
    } catch (err) {
      setError(err.message || 'Reflect failed.');
    } finally {
      setReflecting(false);
    }
  };

  const handleRetainNote = async (e) => {
    e.preventDefault();
    if (!retainNote.trim()) return;
    setRetainStatus('');
    setError('');
    try {
      const res = await memoryService.retainMemory({
        content: retainNote.trim(),
        category: 'business_context',
      });
      setRetainStatus(
        res?.stored_in_hindsight
          ? 'Context stored in Hindsight memory and logged locally.'
          : `Saved to local memory log. Hindsight status: ${res?.hindsight_status || 'unavailable'}`
      );
      setRetainNote('');
      await loadOverview();
    } catch (err) {
      setError(err.message || 'Retain failed.');
    }
  };

  if (loading) return <Loading label="Loading Hindsight memory & AI insights..." />;

  const hindsightHealthy = overview?.hindsight_status?.connected;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>AI Insights &amp; Persistent Memory</h1>
          <p>
            Hindsight Retain / Recall / Reflect memory operations paired with grounded SQLite historical analytics.
          </p>
        </div>

        <div className="header-actions">
          <span className={`badge ${hindsightHealthy ? 'badge-positive' : 'badge-neutral'}`}>
            <Brain size={13} />
            {hindsightHealthy
              ? 'Hindsight SDK Connected'
              : `Hindsight: ${overview?.hindsight_status?.message || 'Local fallback / Not configured'}`}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleReflect}
            disabled={reflecting}
          >
            <RefreshCw size={15} />
            <span>{reflecting ? 'Reflecting...' : 'Run Reflect'}</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {retainStatus ? (
        <div className="alert alert-info">
          <BookmarkPlus size={18} />
          <span>{retainStatus}</span>
        </div>
      ) : null}

      {reflection ? (
        <ChartCard title="Latest Memory Reflection" subtitle={`Source: ${reflection.source || 'Hindsight + SQLite'}`}>
          <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{reflection.reflection}</p>
        </ChartCard>
      ) : null}

      <section className="grid-12">
        <ChartCard
          className="col-span-7"
          title="Memory Chat"
          subtitle="Ask questions grounded in stored feedback records and Hindsight memories"
        >
          <MemoryChat />
        </ChartCard>

        <div className="col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <ChartCard title="Recall Relevant Memories" subtitle="Search historical issues, sentiments, and business context">
            <form onSubmit={handleRecall} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                className="form-input"
                value={recallQuery}
                onChange={(e) => setRecallQuery(e.target.value)}
                placeholder="e.g., delivery delays, payment failures"
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={recalling}>
                <Search size={15} />
                <span>{recalling ? '...' : 'Recall'}</span>
              </button>
            </form>
            {recallResults.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Enter a topic to recall related historical memories.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                {recallResults.map((mem, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                      fontSize: 13,
                    }}
                  >
                    <div className="mono" style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 3 }}>
                      {mem.source || 'memory'} • {mem.created_at || ''}
                    </div>
                    {mem.content}
                  </div>
                ))}
              </div>
            )}
          </ChartCard>

          <ChartCard title="Retain Business Context" subtitle="Store release notes, fixes, or operational context into memory">
            <form onSubmit={handleRetainNote} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <textarea
                className="form-textarea"
                rows={3}
                value={retainNote}
                onChange={(e) => setRetainNote(e.target.value)}
                placeholder="e.g., Deployed v2.4 checkout retry fix on Dec 15 to reduce Stripe timeouts."
              />
              <button type="submit" className="btn btn-secondary" disabled={!retainNote.trim()}>
                <BookmarkPlus size={15} />
                <span>Retain in Memory</span>
              </button>
            </form>
          </ChartCard>
        </div>
      </section>

      <section className="grid-2">
        <ChartCard title="Memory Timeline" subtitle="Chronological log of retained insights and analyses">
          {(overview?.timeline || []).length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)' }}>No retained memories yet. Run an analysis to populate the timeline.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
              {overview.timeline.map((item, idx) => (
                <div
                  key={item.id || idx}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span className="badge badge-primary">{item.category || 'insight'}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                      <Clock size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                      {item.created_at}
                    </span>
                  </div>
                  <p style={{ fontSize: 13 }}>{item.content}</p>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Historical Issues &amp; Past Recommendations" subtitle="Previously detected problems and suggested improvements">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
            {(overview?.recommendations || []).length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>No past recommendations recorded yet.</p>
            ) : (
              overview.recommendations.map((rec, idx) => (
                <div
                  key={rec.id || idx}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13.5 }}>
                    <Sparkles size={14} color="#4F46E5" />
                    <span>{rec.problem_identified}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                    {rec.suggested_improvement}
                  </p>
                </div>
              ))
            )}
          </div>
        </ChartCard>
      </section>
    </div>
  );
}
