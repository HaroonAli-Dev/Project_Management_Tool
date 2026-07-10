import { useState } from 'react';
import { createProject } from '../api';

const PROJECT_COLORS = [
  '#7c6dfa', '#6366f1', '#06b6d4', '#10b981',
  '#f59e0b', '#f43f5e', '#8b5cf6', '#f97316',
];

const PROJECT_ICONS = ['🚀', '📊', '💡', '🎯', '🔥', '⚡', '🌟', '🎨', '🛠️', '📱'];

const CreateProjectModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    color: PROJECT_COLORS[0],
    icon: PROJECT_ICONS[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Title is required');

    setLoading(true);
    try {
      const res = await createProject({
        title: form.title.trim(),
        description: form.description.trim(),
        color: form.color,
      });
      onCreated(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-create-project-title">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-create-project-title">New Project</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close modal" id="btn-close-create-modal">×</button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        <form onSubmit={handleSubmit} id="create-project-form">
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="project-title">Project Title *</label>
              <input
                id="project-title"
                type="text"
                className="form-input"
                placeholder="e.g. Website Redesign"
                value={form.title}
                onChange={(e) => { setForm((p) => ({ ...p, title: e.target.value })); setError(''); }}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="project-desc">Description</label>
              <textarea
                id="project-desc"
                className="form-input"
                placeholder="What is this project about?"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Accent Color</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, color }))}
                    style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: color, border: 'none', cursor: 'pointer',
                      outline: form.color === color ? `3px solid white` : 'none',
                      outlineOffset: 2,
                      transform: form.color === color ? 'scale(1.1)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} id="btn-cancel-create-project">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading} id="btn-submit-create-project">
              {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Creating...</> : '🚀 Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProjectModal;
