import { Award, BookOpen, ExternalLink, GraduationCap, ShieldCheck, Trophy } from 'lucide-react';
import { resumeData } from '../data/resumeData';

function CertificateList({ certs, badgeToneFn }) {
  return (
    <div className="stack-list">
      {certs.map((cert) => {
        const badgeText = cert.gradeLabel || cert.badge;

        return (
          <div key={cert.id} className="edu-item">
            <div>
              <div className="edu-title">{cert.title}</div>
              <div className="edu-sub">
                {cert.duration} · {cert.period} · {cert.idLabel || 'ID'}:{' '}
                <span style={{ fontFamily: 'var(--font-mono)' }}>{cert.certificateId}</span>
              </div>
              {cert.fileUrl && (
                <div className="hero-cta-row" style={{ margin: '10px 0 0', gap: 8 }}>
                  <a
                    href={cert.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <Award size={14} />
                    <span>View Certificate</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </div>

            <span className={`badge ${badgeToneFn(cert)}`} style={{ flexShrink: 0 }}>
              {badgeText}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function CredentialsSection() {
  return (
    <section id="credentials" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Background &amp; Recognition</span>
          <h2 className="section-title">Education, Certifications &amp; Achievements</h2>
        </div>

        <div className="credentials-grid">
          <div className="stack-list">
            <div className="card">
              <h3 className="skill-card-title" style={{ marginBottom: 18 }}>
                <GraduationCap size={20} style={{ color: 'var(--accent-primary)' }} />
                <span>Education</span>
              </h3>

              <div className="stack-list">
                {resumeData.education.map((edu) => (
                  <div key={edu.institution} className="edu-item">
                    <div>
                      <div className="edu-title">{edu.institution}</div>
                      <div className="edu-sub">{edu.degree}</div>
                    </div>
                    <div className="edu-score">
                      <strong>{edu.score}</strong>
                      <span>{edu.period}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="skill-card-title" style={{ marginBottom: 16 }}>
                <ShieldCheck size={20} style={{ color: 'var(--accent-secondary)' }} />
                <span>Internship Certificates (AICTE · EduSkills)</span>
              </h3>

              <CertificateList
                certs={resumeData.internshipCertificates}
                badgeToneFn={() => 'badge-emerald'}
              />
            </div>
          </div>

          <div className="stack-list">
            <div className="card">
              <h3 className="skill-card-title" style={{ marginBottom: 16 }}>
                <Trophy size={20} style={{ color: 'var(--accent-secondary)' }} />
                <span>Achievements</span>
              </h3>

              <div className="stack-list">
                {resumeData.achievements.map((item) => (
                  <div key={item.title} className="edu-item">
                    <div>
                      <div className="edu-title">{item.title}</div>
                      <div className="edu-sub">{item.description}</div>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            marginTop: 8,
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            color: 'var(--accent-primary)',
                          }}
                        >
                          <span>{item.urlLabel || 'View Profile'}</span>
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                    <span className="badge badge-emerald" style={{ flexShrink: 0 }}>
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="skill-card-title" style={{ marginBottom: 16 }}>
                <BookOpen size={20} style={{ color: 'var(--accent-primary)' }} />
                <span>Courses Completed (NPTEL · Swayam)</span>
              </h3>

              <CertificateList
                certs={resumeData.nptelCertificates}
                badgeToneFn={(cert) =>
                  cert.badge.includes('Elite') ? 'badge-emerald' : 'badge-accent'
                }
              />

              {resumeData.nptelSummary && (
                <p
                  style={{
                    margin: '14px 0 0',
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                  }}
                >
                  {resumeData.nptelSummary}
                </p>
              )}
            </div>

            <div className="card">
              <h3 className="skill-card-title" style={{ marginBottom: 16 }}>
                <Award size={20} style={{ color: 'var(--accent-indigo)' }} />
                <span>Certifications</span>
              </h3>

              <div className="stack-list">
                {resumeData.certifications.map((cert) => (
                  <div key={cert.id || `${cert.issuer}-${cert.title}`} className="edu-item">
                    <div>
                      <div className="edu-title">{cert.title}</div>
                      <div className="edu-sub">
                        {cert.issuer}
                        {cert.date && cert.date !== cert.year ? ` · Completed ${cert.date}` : ''}
                      </div>
                      {cert.fileUrl && (
                        <div className="hero-cta-row" style={{ margin: '10px 0 0', gap: 8 }}>
                          <a
                            href={cert.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                          >
                            <Award size={14} />
                            <span>View Certificate</span>
                            <ExternalLink size={13} />
                          </a>
                        </div>
                      )}
                    </div>
                    <span className="badge badge-accent" style={{ flexShrink: 0 }}>
                      {cert.year}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
