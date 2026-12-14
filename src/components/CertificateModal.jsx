import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  X,
} from 'lucide-react';

function getDetailBoxes(certificate) {
  if (certificate.breakdown) {
    return [
      { label: 'Recipient', value: certificate.recipient },
      { label: 'Duration & Period', value: `${certificate.duration} · ${certificate.period}` },
      {
        label: 'Consolidated Score',
        value: `${certificate.score} (${certificate.breakdown})`,
      },
      { label: 'Credits & Cohort', value: certificate.credits },
    ];
  }

  return [
    { label: 'Recipient', value: certificate.recipient },
    { label: 'Institution', value: certificate.institution },
    { label: 'Duration & Period', value: `${certificate.duration} · ${certificate.period}` },
    { label: 'Internship Grade', value: certificate.gradeLabel },
  ];
}

export default function CertificateModal({ certificate, pdfInfo, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [certificate?.id]);

  if (!certificate) return null;

  const pdfUrl = pdfInfo?.url || certificate.fileUrl || '';
  const pdfFileName = pdfInfo?.fileName || `${certificate.id}.pdf`;
  const badgeLabel = certificate.badgeLabel || 'AICTE – EduSkills Virtual Internship';
  const idLabel = certificate.idLabel || 'Certificate ID';
  const detailBoxes = getDetailBoxes(certificate);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(certificate.certificateId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        style={{ maxWidth: pdfUrl ? 820 : 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="exp-card-top" style={{ marginBottom: 14 }}>
          <div>
            <span className="badge badge-emerald" style={{ marginBottom: 8 }}>
              <ShieldCheck size={13} />
              {badgeLabel}
            </span>
            <h3 id="cert-modal-title" className="project-title">
              {certificate.title}
            </h3>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close certificate modal"
          >
            <X size={18} />
          </button>
        </div>

        <p className="project-desc" style={{ marginBottom: 16 }}>
          Issued by <strong>{certificate.issuer}</strong>
        </p>

        {pdfUrl && (
          <div style={{ marginBottom: 18 }}>
            <div className="resume-preview-wrap" style={{ marginBottom: 12 }}>
              <iframe
                src={pdfUrl}
                title={`${certificate.title} PDF`}
                className="resume-preview-frame"
                style={{ height: 480 }}
              />
            </div>

            <div className="project-actions" style={{ borderTop: 0, paddingTop: 0 }}>
              <a href={pdfUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                <ExternalLink size={15} />
                <span>Open in New Tab</span>
              </a>

              <a href={pdfUrl} download={pdfFileName} className="btn btn-primary btn-sm">
                <Download size={15} />
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        )}

        <div className="arch-grid">
          {detailBoxes.map((box) => (
            <div key={box.label} className="arch-box">
              <strong>{box.label}</strong>
              <p>{box.value}</p>
            </div>
          ))}
        </div>

        <div className="edu-item" style={{ marginBottom: 14 }}>
          <div>
            <div className="contact-label">{idLabel}</div>
            <div
              className="contact-value"
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}
            >
              {certificate.certificateId}
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyId}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : `Copy ${idLabel}`}</span>
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Authorized by: {certificate.signatories}
        </p>
      </div>
    </div>
  );
}
