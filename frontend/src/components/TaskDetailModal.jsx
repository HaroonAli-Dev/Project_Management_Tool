import { useState, useEffect, useRef } from 'react';
import { getTaskComments, addComment, deleteComment, deleteTask } from '../api';
import { useAuth } from '../context/AuthContext';

const PRIORITY_LABEL = { low: '🔵 Low', medium: '🟡 Medium', high: '🔴 High' };
const STATUS_LABEL = { todo: '📋 To Do', inprogress: '⚡ In Progress', done: '✅ Done' };
const STATUS_BADGE = { todo: 'badge-todo', inprogress: 'badge-inprogress', done: 'badge-done' };
const PRIORITY_BADGE = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' };

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const timeAgo = (d) => {
  const seconds = Math.floor((new Date() - new Date(d)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

const TaskDetailModal = ({ task: initialTask, onClose, onTaskDeleted, onEditClick, socket, projectId }) => {
  const [task, setTask] = useState(initialTask);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const commentsEndRef = useRef(null);

  useEffect(() => {
    setTask(initialTask);
  }, [initialTask]);

  useEffect(() => {
    fetchComments();
  }, [task._id]);

  useEffect(() => {
    // Real-time comment updates
    if (socket) {
      const handleNewComment = (data) => {
        if (data.taskId === task._id) {
          setComments((prev) => {
            const exists = prev.find((c) => c._id === data.comment._id);
            if (exists) return prev;
            return [...prev, data.comment];
          });
        }
      };
      socket.on('comment_added', handleNewComment);
      return () => socket.off('comment_added', handleNewComment);
    }
  }, [socket, task._id]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  const fetchComments = async () => {
    setCommentsLoading(true);
    try {
      const res = await getTaskComments(task._id);
      setComments(res.data);
    } catch {
      // silently fail
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await addComment(task._id, commentText.trim());
      setComments((prev) => [...prev, res.data]);
      setCommentText('');
      // Emit real-time event
      if (socket) {
        socket.emit('comment_added', { projectId, taskId: task._id, comment: res.data });
      }
    } catch {
      // silently fail
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteComment(task._id, commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch {
      // silently fail
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;
    try {
      await deleteTask(task._id);
      onTaskDeleted(task._id);
      onClose();
    } catch {
      alert('Failed to delete task');
    }
  };

  const initials = (name) =>
    name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="task-detail-title">
        <div className="modal-header">
          <div style={{ flex: 1 }}>
            <h2 className="modal-title" id="task-detail-title" style={{ fontSize: 18, lineHeight: 1.4 }}>
              {task.title}
            </h2>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${STATUS_BADGE[task.status]}`}>
                {STATUS_LABEL[task.status]}
              </span>
              <span className={`badge ${PRIORITY_BADGE[task.priority]}`}>
                {PRIORITY_LABEL[task.priority]}
              </span>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} id="btn-close-detail-modal">×</button>
        </div>

        <div className="modal-body">
          {task.description && (
            <div>
              <div className="task-detail-label" style={{ marginBottom: 8 }}>Description</div>
              <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                {task.description}
              </p>
            </div>
          )}

          <div className="task-detail-grid">
            <div className="task-detail-field">
              <div className="task-detail-label">Assignee</div>
              {task.assignee ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="assignee-avatar">{initials(task.assignee.name)}</div>
                  <span className="task-detail-value">{task.assignee.name}</span>
                </div>
              ) : (
                <span style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>Unassigned</span>
              )}
            </div>

            <div className="task-detail-field">
              <div className="task-detail-label">Due Date</div>
              <span className="task-detail-value">{formatDate(task.dueDate)}</span>
            </div>

            <div className="task-detail-field">
              <div className="task-detail-label">Created</div>
              <span className="task-detail-value">{formatDate(task.createdAt)}</span>
            </div>

            <div className="task-detail-field">
              <div className="task-detail-label">Last Updated</div>
              <span className="task-detail-value">{timeAgo(task.updatedAt)}</span>
            </div>
          </div>

          {/* Comments Section */}
          <div className="comments-section">
            <div className="comments-title">💬 Comments ({comments.length})</div>

            {commentsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
                <div className="spinner" />
              </div>
            ) : comments.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)', textAlign: 'center', padding: '12px 0' }}>
                No comments yet. Be the first to comment!
              </p>
            ) : (
              <div className="comments-list">
                {comments.map((comment) => (
                  <div className="comment-item" key={comment._id}>
                    <div className="comment-avatar">{initials(comment.author?.name)}</div>
                    <div className="comment-content">
                      <div className="comment-author-row">
                        <span className="comment-author">{comment.author?.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="comment-time">{timeAgo(comment.createdAt)}</span>
                          {comment.author?._id === user?._id && (
                            <button
                              onClick={() => handleDeleteComment(comment._id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-rose)', fontSize: 12, padding: '0 2px' }}
                              title="Delete comment"
                            >
                              🗑
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="comment-text">{comment.content}</p>
                    </div>
                  </div>
                ))}
                <div ref={commentsEndRef} />
              </div>
            )}

            <form className="comment-form" onSubmit={handleAddComment} id="comment-form">
              <textarea
                id="comment-input"
                className="form-input"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddComment(e);
                  }
                }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !commentText.trim()}
                id="btn-submit-comment"
                style={{ flexShrink: 0 }}
              >
                {submitting ? <span className="spinner" style={{ width: 14, height: 14 }} /> : '→'}
              </button>
            </form>
          </div>
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-danger btn-sm"
            onClick={handleDeleteTask}
            id="btn-delete-task"
          >
            🗑 Delete
          </button>
          <button className="btn btn-secondary" onClick={onClose} id="btn-close-task-detail">
            Close
          </button>
          <button
            className="btn btn-primary"
            onClick={() => onEditClick(task)}
            id="btn-edit-task"
          >
            ✏️ Edit
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailModal;
