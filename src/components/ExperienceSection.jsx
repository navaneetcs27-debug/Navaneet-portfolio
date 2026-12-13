import { useRef, useState } from 'react';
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
  Trash2,
  Upload,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';
import { useCertificatePdfs } from '../utils/certificatePdfs';
import CertificateModal from './CertificateModal';

export default function ExperienceSection() {
  const { certFiles, uploadCertificatePdf, removeCertificatePdf, isLocalOwner } =
    useCertificatePdfs();
  const [selectedCert, setSelectedCert] = useState(null);
  const [previewCertIds, setPreviewCertIds] = useState({});
  const [busyCertId, setBusyCertId] = useState(null);
  const [feedbackMap, setFeedbackMap] = useState({});
  const inputRefs = useRef({});

  const togglePreview = (certId) => {
    setPreviewCertIds((prev) => ({ ...prev, [certId]: !prev[certId] }));
  };

  const handleUpload = async (certId, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFeedbackMap((prev) => ({
        ...prev,
        [certId]: { type: 'error', text: 'Please select a valid PDF file (.pdf).' },
      }));
      return;
    }

    setBusyCertId(certId);
    setFeedbackMap((prev) => ({ ...prev, [certId]: null }));

    try {
      const data = await uploadCertificatePdf(certId, file);
      setFeedbackMap((prev) => ({
        ...prev,
        [certId]: {
          type: 'success',
          text: `Saved "${data.fileName}" to public/certificates/${certId}.pdf.`,
        },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [certId]: { type: 'error', text: err.message || 'Upload failed.' },
      }));
    } finally {
      setBusyCertId(null);
    }
  };

  const handleRemove = async (certId) => {
    setBusyCertId(certId);
    setFeedbackMap((prev) => ({ ...prev, [certId]: null }));

    try {
      await removeCertificatePdf(certId);
      setPreviewCertIds((prev) => ({ ...prev, [certId]: false }));
      setFeedbackMap((prev) => ({
        ...prev,
        [certId]: {
          type: 'success',
          text: `Removed public/certificates/${certId}.pdf.`,
        },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [certId]: { type: 'error', text: err.message || 'Remove failed.' },
      }));
    } finally {
      setBusyCertId(null);
    }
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
            const feedback = cert ? feedbackMap[cert.id] : null;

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

                    {isLocalOwner && (
                      <div className="owner-panel" style={{ marginTop: 16 }}>
                        <div className="owner-panel-header">
                          <div className="owner-badge">
                            <Lock size={14} />
                            <span>Owner Certificate PDF (Local Dev Only)</span>
                          </div>
                          <span className="owner-hint">
                            Attach or remove the PDF for this internship; hidden in production builds.
                          </span>
                        </div>

                        <div className="owner-panel-actions">
                          <input
                            ref={(el) => {
                              inputRefs.current[cert.id] = el;
                            }}
                            type="file"
                            accept="application/pdf,.pdf"
                            onChange={(e) => handleUpload(cert.id, e)}
                            style={{ display: 'none' }}
                          />

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyCertId === cert.id}
                            onClick={() => inputRefs.current[cert.id]?.click()}
                          >
                            <Upload size={15} />
                            <span>
                              {pdfInfo?.exists ? 'Replace Certificate PDF' : 'Upload Certificate PDF'}
                            </span>
                          </button>

                          {pdfInfo?.exists && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={busyCertId === cert.id}
                              onClick={() => handleRemove(cert.id)}
                            >
                              <Trash2 size={15} />
                              <span>Remove PDF</span>
                            </button>
                          )}
                        </div>

                        {feedback && (
                          <p
                            className={`owner-feedback ${
                              feedback.type === 'error'
                                ? 'owner-feedback-error'
                                : 'owner-feedback-success'
                            }`}
                          >
                            {feedback.text}
                          </p>
                        )}
                      </div>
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
