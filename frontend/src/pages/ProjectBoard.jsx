import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { getProject, getProjectTasks, addProjectMember, removeProjectMember } from '../api';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import TaskFormModal from '../components/TaskFormModal';
import TaskDetailModal from '../components/TaskDetailModal';

const COLUMNS = [
  { id: 'todo', label: 'To Do', dot: 'var(--color-todo)' },
  { id: 'inprogress', label: 'In Progress', dot: 'var(--color-inprogress)' },
  { id: 'done', label: 'Done', dot: 'var(--color-done)' },
];

const PRIORITY_BADGE = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' };
const PRIORITY_ICON = { low: '🔵', medium: '🟡', high: '🔴' };

const formatDue = (d) => {
  if (!d) return null;
  const date = new Date(d);
  const now = new Date();
  const isOverdue = date < now;
  return { label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), isOverdue };
};

const initials = (name) =>
  name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?';

let socket;

const ProjectBoard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState('');

  useEffect(() => {
    fetchData();
    setupSocket();
    return () => {
      if (socket) {
        socket.emit('leave_project', id);
        socket.disconnect();
      }
    };
  }, [id]);

  const setupSocket = () => {
    socket = io('http://localhost:5003', { transports: ['websocket'] });
    socket.on('connect', () => {
      socket.emit('join_project', id);
    });

    socket.on('task_created', (data) => {
      setTasks((prev) => {
        if (prev.find((t) => t._id === data.task._id)) return prev;
        return [...prev, data.task];
      });
    });

    socket.on('task_updated', (data) => {
      setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
      setDetailTask((prev) => (prev && prev._id === data.task._id ? data.task : prev));
    });

    socket.on('task_deleted', (data) => {
      setTasks((prev) => prev.filter((t) => t._id !== data.taskId));
      setDetailTask((prev) => (prev && prev._id === data.taskId ? null : prev));
    });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [projRes, tasksRes] = await Promise.all([
        getProject(id),
        getProjectTasks(id),
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data);
    } catch {
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const allMembers = project ? [project.owner, ...(project.members || [])] : [];
  const isOwner = project?.owner?._id === user?._id;

  const handleTaskSaved = useCallback((savedTask, isEdit) => {
    if (isEdit) {
      setTasks((prev) => prev.map((t) => (t._id === savedTask._id ? savedTask : t)));
      setDetailTask((prev) => (prev && prev._id === savedTask._id ? savedTask : prev));
      socket?.emit('task_updated', { projectId: id, task: savedTask });
    } else {
      setTasks((prev) => [...prev, savedTask]);
      socket?.emit('task_created', { projectId: id, task: savedTask });
    }
    setShowTaskForm(false);
    setEditTask(null);
  }, [id]);

  const handleTaskDeleted = useCallback((taskId) => {
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
    socket?.emit('task_deleted', { projectId: id, taskId });
  }, [id]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    setMemberLoading(true);
    try {
      const res = await addProjectMember(id, memberEmail.trim());
      setProject(res.data);
      setMemberEmail('');
    } catch (err) {
      setMemberError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setMemberLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      const res = await removeProjectMember(id, userId);
      setProject(res.data);
    } catch {
      alert('Failed to remove member');
    }
  };

  if (loading) {
    return (
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div className="loading-page">
            <div className="spinner" />
            <span>Loading board...</span>
          </div>
        </main>
      </div>
    );
  }

  const getColumnTasks = (status) => tasks.filter((t) => t.status === status);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Board Header */}
        <div className="board-header">
          <div>
            <button className="board-back-btn" onClick={() => navigate('/dashboard')} id="btn-back-dashboard">
              ← Back to Dashboard
            </button>
            <h1 className="page-title" style={{ marginTop: 8 }}>
              <span style={{ color: project?.color || 'var(--color-accent-primary)' }}>●</span>{' '}
              {project?.title}
            </h1>
            {project?.description && (
              <p className="page-subtitle">{project.description}</p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Member Avatars */}
            <div className="project-members" style={{ marginRight: 4 }}>
              {allMembers.slice(0, 5).map((m, i) => (
                <div
                  key={m._id || i}
                  className="project-member-avatar"
                  title={m.name}
                  style={{
                    width: 30, height: 30, fontSize: 12,
                    background: `linear-gradient(135deg, ${project?.color || '#7c6dfa'}, #06b6d4)`,
                  }}
                >
                  {initials(m.name)}
                </div>
              ))}
            </div>

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowMembers(true)}
              id="btn-manage-members"
            >
              👥 Members
            </button>

            <button
              className="btn btn-primary"
              onClick={() => { setEditTask(null); setShowTaskForm(true); }}
              id="btn-add-task"
            >
              ＋ Add Task
            </button>
          </div>
        </div>

        {/* Kanban Columns */}
        <div className="board-columns">
          {COLUMNS.map((col) => {
            const colTasks = getColumnTasks(col.id);
            return (
              <div className="board-column" key={col.id} id={`column-${col.id}`}>
                <div className="column-header">
                  <div className="column-title-wrap">
                    <div className="column-dot" style={{ background: col.dot }} />
                    <span className="column-title">{col.label}</span>
                  </div>
                  <span className="column-count">{colTasks.length}</span>
                </div>

                <div className="column-tasks">
                  {colTasks.length === 0 ? (
                    <div
                      style={{
                        border: '2px dashed var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '24px 16px',
                        textAlign: 'center',
                        color: 'var(--color-text-muted)',
                        fontSize: 13,
                      }}
                    >
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const due = formatDue(task.dueDate);
                      return (
                        <article
                          key={task._id}
                          className="task-card"
                          onClick={() => setDetailTask(task)}
                          id={`task-card-${task._id}`}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && setDetailTask(task)}
                          aria-label={`Task: ${task.title}`}
                        >
                          <h3 className="task-card-title">{task.title}</h3>

                          {task.description && (
                            <p className="task-card-desc">{task.description}</p>
                          )}

                          <div className="task-card-footer">
                            <span className={`badge ${PRIORITY_BADGE[task.priority]}`}>
                              {PRIORITY_ICON[task.priority]} {task.priority}
                            </span>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {due && (
                                <span className={`due-date ${due.isOverdue ? 'overdue' : ''}`}>
                                  📅 {due.label}
                                </span>
                              )}
                              {task.assignee && (
                                <div className="assignee-avatar" title={task.assignee.name}>
                                  {initials(task.assignee.name)}
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}

                  {/* Quick Add button per column */}
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => { setEditTask(null); setShowTaskForm(true); }}
                    style={{ width: '100%', justifyContent: 'center', marginTop: 4, border: '1px dashed var(--color-border)' }}
                    id={`btn-add-task-${col.id}`}
                  >
                    ＋ Add task
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Task Form Modal */}
        {showTaskForm && (
          <TaskFormModal
            onClose={() => { setShowTaskForm(false); setEditTask(null); }}
            onSaved={handleTaskSaved}
            projectId={id}
            members={allMembers}
            existingTask={editTask}
          />
        )}

        {/* Task Detail Modal */}
        {detailTask && (
          <TaskDetailModal
            task={detailTask}
            onClose={() => setDetailTask(null)}
            onTaskDeleted={handleTaskDeleted}
            onEditClick={(t) => { setDetailTask(null); setEditTask(t); setShowTaskForm(true); }}
            socket={socket}
            projectId={id}
          />
        )}

        {/* Members Modal */}
        {showMembers && (
          <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowMembers(false)}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="members-modal-title">
              <div className="modal-header">
                <h2 className="modal-title" id="members-modal-title">👥 Project Members</h2>
                <button className="modal-close" onClick={() => setShowMembers(false)} id="btn-close-members">×</button>
              </div>

              <div className="modal-body">
                {isOwner && (
                  <form onSubmit={handleAddMember} style={{ display: 'flex', gap: 12, marginBottom: 16 }} id="add-member-form">
                    <input
                      type="email"
                      className="form-input"
                      placeholder="Invite by email address"
                      value={memberEmail}
                      onChange={(e) => { setMemberEmail(e.target.value); setMemberError(''); }}
                      id="member-email-input"
                      required
                    />
                    <button type="submit" className="btn btn-primary" disabled={memberLoading} id="btn-invite-member" style={{ flexShrink: 0 }}>
                      {memberLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Invite'}
                    </button>
                  </form>
                )}

                {memberError && <div className="alert alert-error" style={{ marginBottom: 12 }}>{memberError}</div>}

                <div className="members-list">
                  {/* Owner */}
                  <div className="member-item">
                    <div className="sidebar-user-avatar">{initials(project?.owner?.name)}</div>
                    <div className="member-info">
                      <div className="member-name">{project?.owner?.name}</div>
                      <div className="member-email">{project?.owner?.email}</div>
                    </div>
                    <span className="badge badge-todo" style={{ fontSize: 10 }}>👑 Owner</span>
                  </div>

                  {/* Members */}
                  {project?.members?.map((m) => (
                    <div className="member-item" key={m._id}>
                      <div className="sidebar-user-avatar" style={{ background: 'linear-gradient(135deg, #06b6d4, #10b981)' }}>
                        {initials(m.name)}
                      </div>
                      <div className="member-info">
                        <div className="member-name">{m.name}</div>
                        <div className="member-email">{m.email}</div>
                      </div>
                      {isOwner && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveMember(m._id)}
                          id={`btn-remove-member-${m._id}`}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}

                  {project?.members?.length === 0 && (
                    <p style={{ fontSize: 13, color: 'var(--color-text-muted)', textAlign: 'center', padding: '12px 0' }}>
                      No other members yet. Invite someone above!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProjectBoard;
