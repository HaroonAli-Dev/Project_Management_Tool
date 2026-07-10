import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getProjects, deleteProject } from '../api';
import Sidebar from '../components/Sidebar';
import CreateProjectModal from '../components/CreateProjectModal';

const PROJECT_EMOJIS = ['🚀', '📊', '💡', '🎯', '🔥', '⚡', '🌟', '🎨', '🛠️', '📱'];

const getEmoji = (title) => {
  const hash = Array.from(title).reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return PROJECT_EMOJIS[hash % PROJECT_EMOJIS.length];
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [location.pathname]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await getProjects();
      setProjects(res.data);
    } catch {
      // fail silently
    } finally {
      setLoading(false);
    }
  };

  const handleProjectCreated = (project) => {
    setProjects((prev) => [project, ...prev]);
    setShowCreate(false);
    navigate(`/projects/${project._id}`);
  };

  const handleDeleteProject = async (e, projectId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project and all its tasks? This cannot be undone.')) return;
    try {
      await deleteProject(projectId);
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    } catch {
      alert('Failed to delete project');
    }
  };

  const myProjects = projects.filter((p) => p.owner._id === user?._id);
  const sharedProjects = projects.filter((p) => p.owner._id !== user?._id);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
              <span className="gradient-text">{user?.name?.split(' ')[0] || 'there'}</span> 👋
            </h1>
            <p className="page-subtitle">Here's what's happening across your projects</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreate(true)}
            id="btn-new-project"
          >
            ＋ New Project
          </button>
        </div>

        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <span className="stat-label">Total Projects</span>
            <span className="stat-value" style={{ color: 'var(--color-accent-primary)' }}>
              {projects.length}
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-label">My Projects</span>
            <span className="stat-value" style={{ color: 'var(--color-cyan)' }}>
              {myProjects.length}
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Shared With Me</span>
            <span className="stat-value" style={{ color: 'var(--color-emerald)' }}>
              {sharedProjects.length}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-page">
            <div className="spinner" />
            <span>Loading projects...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <h2 className="empty-state-title">No projects yet</h2>
            <p className="empty-state-desc">Create your first project to start managing tasks and collaborating with your team.</p>
            <button className="btn btn-primary btn-lg" onClick={() => setShowCreate(true)} id="btn-create-first-project">
              🚀 Create Your First Project
            </button>
          </div>
        ) : (
          <>
            {myProjects.length > 0 && (
              <section style={{ marginBottom: 40 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  My Projects ({myProjects.length})
                </h2>
                <div className="projects-grid">
                  {myProjects.map((project) => (
                    <ProjectCard
                      key={project._id}
                      project={project}
                      emoji={getEmoji(project.title)}
                      onClick={() => navigate(`/projects/${project._id}`)}
                      onDelete={(e) => handleDeleteProject(e, project._id)}
                      isOwner
                    />
                  ))}
                </div>
              </section>
            )}

            {sharedProjects.length > 0 && (
              <section>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Shared With Me ({sharedProjects.length})
                </h2>
                <div className="projects-grid">
                  {sharedProjects.map((project) => (
                    <ProjectCard
                      key={project._id}
                      project={project}
                      emoji={getEmoji(project.title)}
                      onClick={() => navigate(`/projects/${project._id}`)}
                      onDelete={null}
                      isOwner={false}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {showCreate && (
          <CreateProjectModal
            onClose={() => setShowCreate(false)}
            onCreated={handleProjectCreated}
          />
        )}
      </main>
    </div>
  );
};

// Project Card Component
const ProjectCard = ({ project, emoji, onClick, onDelete, isOwner }) => {
  const allMembers = [project.owner, ...(project.members || [])].filter(Boolean);

  return (
    <article
      className="project-card"
      style={{ '--card-accent': project.color }}
      onClick={onClick}
      id={`project-card-${project._id}`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      aria-label={`Open project ${project.title}`}
    >
      <div className="project-card-header">
        <div
          className="project-card-icon"
          style={{ background: `${project.color}22`, color: project.color }}
        >
          {emoji}
        </div>
        <div className="project-card-actions">
          {isOwner && (
            <button
              className="btn btn-danger btn-sm btn-icon"
              onClick={onDelete}
              title="Delete project"
              id={`btn-delete-project-${project._id}`}
            >
              🗑
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="project-card-title">{project.title}</h3>
        {project.description && (
          <p className="project-card-desc">{project.description}</p>
        )}
      </div>

      <div className="project-card-footer">
        <div className="project-members">
          {allMembers.slice(0, 4).map((m, i) => (
            <div
              key={m._id || i}
              className="project-member-avatar"
              title={m.name}
              style={{
                background: `linear-gradient(135deg, ${project.color}, hsl(${(i * 60) % 360}, 70%, 60%))`,
              }}
            >
              {m.name?.[0]?.toUpperCase()}
            </div>
          ))}
          {allMembers.length > 4 && (
            <div className="project-member-avatar" style={{ background: 'var(--color-bg-tertiary)', color: 'var(--color-text-muted)', fontSize: 9 }}>
              +{allMembers.length - 4}
            </div>
          )}
        </div>

        <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
          {isOwner ? '👑 Owner' : '👥 Member'}
        </span>
      </div>
    </article>
  );
};

export default Dashboard;
