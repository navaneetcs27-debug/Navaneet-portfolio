import { useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  ExternalLink,
  GraduationCap,
  Lock,
  ShieldCheck,
  Trophy,
  Unlock,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';
import CertificateModal from './CertificateModal';
import CertificateOwnerBar from './CertificateOwnerBar';

function CertificateActionList({ certs, pdfManager, badgeToneFn, onSelectCert }) {
  const { certFiles, isLocalOwner, unlocked } = pdfManager;
  const [openOwnerIds, setOpenOwnerIds] = useState({});

  const toggleOwner = (id) => {
    setOpenOwnerIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="stack-list">
      {certs.map((cert) => {
        const pdfInfo = certFiles[cert.id];
        const pdfUrl = pdfInfo?.url || cert.fileUrl || '';
        const isOwnerOpen = isLocalOwner || Boolean(openOwnerIds[cert.id]);
        const badgeText = cert.gradeLabel || cert.badge;

        return (
          <div key={cert.id} className="edu-item" style={{ flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div>
                <div className="edu-title">{cert.title}</div>
                <div className="edu-sub">
                  {cert.duration} · {cert.period} · {cert.idLabel || 'ID'}:{' '}
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{cert.certificateId}</span>
                </div>
                <div className="hero-cta-row" style={{ margin: '10px 0 0', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSelectCert(cert)}
                  >
                    <Award size={14} />
                    <span>View Certificate</span>
                  </button>

                  {pdfUrl && (
                    <>
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalLink size={14} />
                        <span>Open PDF</span>
                      </a>

                      <a
                        href={pdfUrl}
                        download={pdfInfo?.fileName || `${cert.id}.pdf`}
                        className="btn btn-primary btn-sm"
                      >
                        <Download size={14} />
                        <span>Download PDF</span>
                      </a>
                    </>
                  )}

                  {!isLocalOwner && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleOwner(cert.id)}
                    >
                      {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
                      <span>{pdfUrl ? 'Owner PDF' : 'Upload PDF'}</span>
                    </button>
                  )}
                </div>
              </div>

              <span className={`badge ${badgeToneFn(cert)}`} style={{ flexShrink: 0 }}>
                {badgeText}
              </span>
            </div>

            {isOwnerOpen && (
              <div style={{ width: '100%' }}>
                <CertificateOwnerBar
                  certId={cert.id}
                  pdfInfo={pdfInfo}
                  pdfManager={pdfManager}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function CredentialsSection({ pdfManager }) {
  const [selectedCert, setSelectedCert] = useState(null);
  const { certFiles } = pdfManager;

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

              <CertificateActionList
                certs={resumeData.internshipCertificates}
                pdfManager={pdfManager}
                badgeToneFn={() => 'badge-emerald'}
                onSelectCert={setSelectedCert}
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

              <CertificateActionList
                certs={resumeData.nptelCertificates}
                pdfManager={pdfManager}
                badgeToneFn={(cert) =>
                  cert.badge.includes('Elite') ? 'badge-emerald' : 'badge-accent'
                }
                onSelectCert={setSelectedCert}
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
                  <div key={cert.issuer} className="edu-item">
                    <div>
                      <div className="edu-title">{cert.issuer}</div>
                      <div className="edu-sub">{cert.title}</div>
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

      <CertificateModal
        certificate={selectedCert}
        pdfInfo={selectedCert ? certFiles[selectedCert.id] : null}
        onClose={() => setSelectedCert(null)}
      />
    </section>
  );
}
