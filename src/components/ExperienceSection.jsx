import { useState } from 'react';
import {
  Award,
  Briefcase,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Unlock,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';
import CertificateModal from './CertificateModal';
import CertificateOwnerBar from './CertificateOwnerBar';

export default function ExperienceSection({ pdfManager }) {
  const { certFiles, isLocalOwner, unlocked } = pdfManager;
  const [selectedCert, setSelectedCert] = useState(null);
  const [previewCertIds, setPreviewCertIds] = useState({});
  const [openOwnerCertIds, setOpenOwnerCertIds] = useState({});

  const togglePreview = (certId) => {
    setPreviewCertIds((prev) => ({ ...prev, [certId]: !prev[certId] }));
  };

  const toggleOwnerBar = (certId) => {
    setOpenOwnerCertIds((prev) => ({ ...prev, [certId]: !prev[certId] }));
  };

  return (
    <section id="experience" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Internship Experience</span>
          <h2 className="section-title">Hands-on Full-Stack Engineering</h2>
          <p className="section-subtitle">
            Industry internships spanning both the MERN stack and Java full-stack ecosystems,
            building REST APIs, database workflows, and responsive UI components.
          </p>
        </div>

        <div className="timeline">
          {resumeData.experience.map((exp) => {
            const cert = resumeData.internshipCertificates?.find(
              (item) => item.experienceId === exp.id
            );
            const pdfInfo = cert ? certFiles[cert.id] : null;
            const pdfUrl = pdfInfo?.url || cert?.fileUrl || '';
            const isPreviewOpen = cert ? Boolean(previewCertIds[cert.id]) : false;
            const isOwnerOpen = cert ? isLocalOwner || Boolean(openOwnerCertIds[cert.id]) : false;

            return (
              <article key={exp.id} className="card">
                <div className="exp-card-top">
                  <div>
                    <h3 className="exp-role">{exp.role}</h3>
                    <div className="exp-company">
                      <Briefcase
                        size={14}
                        style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }}
                      />
                      {exp.company}
                    </div>
                  </div>

                  <div className="exp-meta">
                    <span className="badge badge-accent">
                      <Calendar size={13} />
                      {exp.period}
                    </span>
                    <span className="badge badge-emerald">
                      <Globe size={13} />
                      {exp.mode}
                    </span>
                  </div>
                </div>

                <ul className="bullet-list">
                  {exp.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>

                <div className="tag-row">
                  {exp.stack.map((tech) => (
                    <span key={tech} className="tech-tag">
                      {tech}
                    </span>
                  ))}
                </div>

                {cert && (
                  <>
                    <div className="project-actions" style={{ marginTop: 18 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedCert(cert)}
                      >
                        <Award size={15} />
                        <span>Certificate Details</span>
                      </button>

                      {pdfUrl && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => togglePreview(cert.id)}
                          >
                            {isPreviewOpen ? <EyeOff size={15} /> : <Eye size={15} />}
                            <span>{isPreviewOpen ? 'Hide PDF' : 'Preview Certificate PDF'}</span>
                          </button>

                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                          >
                            <ExternalLink size={15} />
                            <span>Open PDF</span>
                          </a>

                          <a
                            href={pdfUrl}
                            download={pdfInfo?.fileName || `${cert.id}.pdf`}
                            className="btn btn-primary btn-sm"
                          >
                            <Download size={15} />
                            <span>Download PDF</span>
                          </a>
                        </>
                      )}

                      {!isLocalOwner && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => toggleOwnerBar(cert.id)}
                        >
                          {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
                          <span>Owner PDF</span>
                        </button>
                      )}

                      <span className="badge badge-emerald">{cert.gradeLabel}</span>
                      <span className="badge" style={{ fontFamily: 'var(--font-mono)' }}>
                        ID: {cert.certificateId}
                      </span>
                    </div>

                    {isPreviewOpen && pdfUrl && (
                      <div className="resume-preview-wrap" style={{ marginTop: 16 }}>
                        <iframe
                          src={pdfUrl}
                          title={`${exp.role} Certificate PDF`}
                          className="resume-preview-frame"
                          style={{ height: 500 }}
                        />
                      </div>
                    )}

                    {isOwnerOpen && (
                      <CertificateOwnerBar
                        certId={cert.id}
                        pdfInfo={pdfInfo}
                        pdfManager={pdfManager}
                        onRemoved={(id) =>
                          setPreviewCertIds((prev) => ({ ...prev, [id]: false }))
                        }
                      />
                    )}
                  </>
                )}
              </article>
            );
          })}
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
