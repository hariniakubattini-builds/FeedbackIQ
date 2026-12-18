import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  ListTodo,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../context/AuthContext';
import { actionService } from '../../services/actionService';

function priorityBadge(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'high' || p === 'critical') return 'badge-negative';
  if (p === 'medium') return 'badge-neutral';
  return 'badge-muted';
}

function statusBadge(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') return 'badge-positive';
  if (s === 'in_progress') return 'badge-neutral';
  return 'badge-muted';
}

function statusLabel(status) {
  if (status === 'in_progress') return 'In Progress';
  if (status === 'completed') return 'Completed';
  return 'Pending';
}

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'High',
  status: 'pending',
  assignee: '',
  due_date: '',
  related_issue: '',
};

export default function ActionTracking() {
  const { searchQuery } = useAuth();
  const [actions, setActions] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadActions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await actionService.listActions({
        priority: priorityFilter,
        status: statusFilter,
        search: searchQuery,
      });
      setActions(res?.actions || []);
    } catch (err) {
      setError(err.message || 'Failed to load action items.');
    } finally {
      setLoading(false);
    }
  }, [priorityFilter, statusFilter, searchQuery]);

  useEffect(() => {
    loadActions();
  }, [loadActions]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (action) => {
    setEditingId(action.id);
    setForm({
      title: action.title || '',
      description: action.description || '',
      priority: action.priority || 'Medium',
      status: action.status || 'pending',
      assignee: action.assignee || '',
      due_date: action.due_date || '',
      related_issue: action.related_issue || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await actionService.updateAction(editingId, form);
      } else {
        await actionService.createAction(form);
      }
      setModalOpen(false);
      await loadActions();
    } catch (err) {
      setError(err.message || 'Unable to save action.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (actionId, newStatus) => {
    try {
      await actionService.updateAction(actionId, { status: newStatus });
      await loadActions();
    } catch (err) {
      setError(err.message || 'Unable to update task status.');
    }
  };

  const handleDelete = async (actionId) => {
    try {
      await actionService.deleteAction(actionId);
      await loadActions();
    } catch (err) {
      setError(err.message || 'Unable to delete task.');
    }
  };

  const pendingCount = actions.filter((a) => a.status === 'pending').length;
  const inProgressCount = actions.filter((a) => a.status === 'in_progress').length;
  const completedCount = actions.filter((a) => a.status === 'completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Action Tracking</h1>
          <p>
            Manage recommended improvements, assign owners and due dates, and track progress in SQLite.
          </p>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            <span>Create Action</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="grid-4">
        <StatCard title="Total Actions" value={actions.length} icon={ListTodo} />
        <StatCard title="Pending" value={pendingCount} icon={Clock} accentColor="#64748B" />
        <StatCard title="In Progress" value={inProgressCount} icon={Clock} accentColor="#F59E0B" />
        <StatCard title="Completed" value={completedCount} icon={CheckCircle2} accentColor="#16A34A" />
      </section>

      <ChartCard
        title="Improvement Tasks"
        subtitle="Filter by priority or workflow status"
        rightAction={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="form-select"
              style={{ width: 145 }}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select
              className="form-select"
              style={{ width: 155 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        }
      >
        {loading ? (
          <Loading label="Loading action items..." />
        ) : actions.length === 0 ? (
          <div className="empty-state">
            <CheckCircle2 size={28} color="#4F46E5" />
            <p>No action tasks match the current filter.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
              Create First Action
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action &amp; Issue</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Manage</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((act) => (
                  <tr key={act.id}>
                    <td style={{ maxWidth: 360 }}>
                      <div style={{ fontWeight: 600 }}>{act.title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {act.description}
                      </div>
                      {act.related_issue ? (
                        <span className="badge badge-primary" style={{ marginTop: 6 }}>
                          {act.related_issue}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span className={`badge ${priorityBadge(act.priority)}`}>{act.priority}</span>
                    </td>
                    <td>{act.assignee || 'Unassigned'}</td>
                    <td className="mono">{act.due_date || '—'}</td>
                    <td>
                      <select
                        className="form-select"
                        style={{ width: 138, padding: '6px 8px', fontSize: 12.5 }}
                        value={act.status}
                        onChange={(e) => handleStatusChange(act.id, e.target.value)}
                        aria-label={`Status for ${act.title}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <div style={{ marginTop: 4 }}>
                        <span className={`badge ${statusBadge(act.status)}`}>
                          {statusLabel(act.status)}
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ marginRight: 6 }}
                        onClick={() => openEditModal(act)}
                        aria-label="Edit action"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(act.id)}
                        aria-label="Delete action"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      {modalOpen ? (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
                {editingId ? 'Edit Improvement Action' : 'Create Improvement Action'}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input
                  className="form-input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Improve delivery tracking notifications"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Action steps and measurable success criteria..."
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    className="form-input"
                    value={form.assignee}
                    onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                    placeholder="Team member name"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Related Customer Issue</label>
                <input
                  className="form-input"
                  value={form.related_issue}
                  onChange={(e) => setForm({ ...form, related_issue: e.target.value })}
                  placeholder="e.g., Slow delivery, Payment problems"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Action' : 'Create Action'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
