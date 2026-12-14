import { ArrowRight, Code2, Github, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { resumeData } from '../data/resumeData';

export default function Hero({ photoAsset }) {
  const { personal, summary, highlights } = resumeData;

  return (
    <section id="about" className="hero">
      <div className="container">
        <div className="hero-grid">
          <div>
            <div className="status-pill">
              <span className="status-dot" aria-hidden="true" />
              <span>{personal.availability}</span>
            </div>

            <h1 className="hero-title">
              Hi, I&apos;m <span className="gradient-text">{personal.name}</span>.
            </h1>

            <p className="hero-role">
              <span>{personal.tagline}</span>
              <span className="hero-batch">{personal.batch}</span>
            </p>

            <p className="hero-summary">{summary}</p>

            <div className="hero-cta-row">
              <a href="#projects" className="btn btn-primary">
                <span>View Projects</span>
                <ArrowRight size={17} />
              </a>

              <a href="#contact" className="btn btn-secondary">
                <Mail size={17} />
                <span>Get in Touch</span>
              </a>

              {personal.githubUrl && (
                <a
                  href={personal.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Github size={17} />
                  <span>GitHub</span>
                </a>
              )}

              {personal.linkedinUrl && (
                <a
                  href={personal.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Linkedin size={17} />
                  <span>LinkedIn</span>
                </a>
              )}

              {personal.leetcodeUrl && (
                <a
                  href={personal.leetcodeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Code2 size={17} />
                  <span>LeetCode</span>
                </a>
              )}
            </div>

            <div className="hero-meta-row">
              <span className="meta-chip">
                <MapPin size={15} />
                <span>{personal.location}</span>
              </span>
              <a href={`mailto:${personal.email}`} className="meta-chip">
                <Mail size={15} />
                <span>{personal.email}</span>
              </a>
              <a href={`tel:${personal.phone.replace(/[^+\d]/g, '')}`} className="meta-chip">
                <Phone size={15} />
                <span>{personal.phone}</span>
              </a>
            </div>
          </div>

          <aside className="hero-showcase" aria-label="Profile Photo">
            <div className="profile-card">
              <div className="profile-card-main">
                <div className="profile-avatar-frame">
                  {photoAsset.exists && photoAsset.url ? (
                    <img
                      src={photoAsset.url}
                      alt={`${personal.name} profile portrait`}
                      className="profile-avatar-img"
                    />
                  ) : (
                    <div className="profile-avatar-fallback" aria-hidden="true">
                      N
                    </div>
                  )}
                </div>

                <div className="profile-card-info">
                  <div className="profile-card-name">{personal.name}</div>
                  <div className="profile-card-role">{personal.role}</div>
                  <div className="profile-card-loc">
                    <MapPin size={13} />
                    <span>{personal.location}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="metrics-strip">
          {highlights.map((item) => (
            <div key={item.label} className="metric-card">
              <div className="metric-value">{item.value}</div>
              <div className="metric-label">{item.label}</div>
              <div className="metric-detail">{item.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
