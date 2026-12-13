import { useState } from 'react';
import { ExternalLink, Github, Layers, X } from 'lucide-react';
import { resumeData } from '../data/resumeData';

export default function ProjectsSection() {
  const [selectedProject, setSelectedProject] = useState(null);

  return (
    <section id="projects" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Featured Projects</span>
          <h2 className="section-title">Built &amp; Tested End-to-End</h2>
          <p className="section-subtitle">
            Full-stack applications combining clean UI engineering, RESTful backends, database
            persistence, and automated/functional testing.
          </p>
        </div>

        <div className="projects-grid">
          {resumeData.projects.map((project) => (
            <article key={project.id} className="card project-card">
              <div>
                <div className="project-top">
                  <div>
                    <span className="badge badge-accent" style={{ marginBottom: 10 }}>
                      {project.category} · {project.year}
                    </span>
                    <h3 className="project-title">{project.title}</h3>
                  </div>
                </div>

                <p className="project-desc">{project.shortDesc}</p>

                <ul className="bullet-list">
                  {project.highlights.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="tag-row" style={{ marginBottom: 16 }}>
                  {project.tech.map((tech) => (
                    <span key={tech} className="tech-tag">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="project-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setSelectedProject(project)}
                  >
                    <Layers size={15} />
                    <span>Architecture</span>
                  </button>

                  {project.liveDemoUrl && (
                    <a
                      href={project.liveDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      <ExternalLink size={15} />
                      <span>Live Demo</span>
                    </a>
                  )}

                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      <Github size={15} />
                      <span>Source Code</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selectedProject && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setSelectedProject(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="exp-card-top" style={{ marginBottom: 12 }}>
              <div>
                <span className="badge badge-accent" style={{ marginBottom: 8 }}>
                  {selectedProject.category} · {selectedProject.year}
                </span>
                <h3 id="project-modal-title" className="project-title">
                  {selectedProject.title}
                </h3>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project architecture modal"
              >
                <X size={18} />
              </button>
            </div>

            <p className="project-desc">{selectedProject.shortDesc}</p>

            <h4 style={{ margin: '18px 0 8px', fontSize: '0.95rem' }}>System Architecture</h4>
            <div className="arch-grid">
              {selectedProject.architecture.map((part) => (
                <div key={part.layer} className="arch-box">
                  <strong>{part.layer}</strong>
                  <p>{part.detail}</p>
                </div>
              ))}
            </div>

            <h4 style={{ margin: '14px 0 8px', fontSize: '0.95rem' }}>Key Implementation Details</h4>
            <ul className="bullet-list">
              {selectedProject.highlights.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>

            <div className="tag-row">
              {selectedProject.tech.map((tech) => (
                <span key={tech} className="tech-tag">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
