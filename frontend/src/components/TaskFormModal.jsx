import { useState, useEffect } from 'react';
import { createTask, updateTask } from '../api';

const STATUS_OPTIONS = [
  { value: 'todo', label: '📋 To Do' },
  { value: 'inprogress', label: '⚡ In Progress' },
  { value: 'done', label: '✅ Done' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: '🔵 Low' },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'high', label: '🔴 High' },
];

const TaskFormModal = ({ onClose, onSaved, projectId, members = [], existingTask = null }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    assignee: '',
    dueDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEdit = !!existingTask;

  useEffect(() => {
    if (existingTask) {
      setForm({
        title: existingTask.title || '',
        description: existingTask.description || '',
        status: existingTask.status || 'todo',
        priority: existingTask.priority || 'medium',
        assignee: existingTask.assignee?._id || '',
        dueDate: existingTask.dueDate ? existingTask.dueDate.split('T')[0] : '',
      });
    }
  }, [existingTask]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Task title is required');

    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        assignee: form.assignee || null,
        dueDate: form.dueDate || null,
        project: projectId,
      };

      let res;
      if (isEdit) {
        res = await updateTask(existingTask._id, payload);
      } else {
        res = await createTask(payload);
      }
      onSaved(res.data, isEdit);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const allMembers = members || [];

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-task-title">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-task-title">
            {isEdit ? '✏️ Edit Task' : '➕ New Task'}
          </h2>
          <button className="modal-close" onClick={onClose} id="btn-close-task-modal">×</button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        <form onSubmit={handleSubmit} id="task-form">
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="task-title">Task Title *</label>
              <input
                id="task-title"
                type="text"
                className="form-input"
                placeholder="e.g. Design landing page"
                value={form.title}
                onChange={(e) => { setForm((p) => ({ ...p, title: e.target.value })); setError(''); }}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-desc">Description</label>
              <textarea
                id="task-desc"
                className="form-input"
                placeholder="Add a description..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="task-status">Status</label>
                <select
                  id="task-status"
                  className="form-input"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                >
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-priority">Priority</label>
                <select
                  id="task-priority"
                  className="form-input"
                  value={form.priority}
                  onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                >
                  {PRIORITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="task-assignee">Assignee</label>
                <select
                  id="task-assignee"
                  className="form-input"
                  value={form.assignee}
                  onChange={(e) => setForm((p) => ({ ...p, assignee: e.target.value }))}
                >
                  <option value="">Unassigned</option>
                  {allMembers.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-due">Due Date</label>
                <input
                  id="task-due"
                  type="date"
                  className="form-input"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} id="btn-cancel-task">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading} id="btn-submit-task">
              {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Saving...</> : isEdit ? '💾 Save Changes' : '➕ Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskFormModal;
