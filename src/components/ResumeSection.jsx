import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Trash2,
  Upload,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';

const IS_LOCAL_OWNER = import.meta.env.DEV;

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function ResumeSection() {
  const { personal, resume } = resumeData;
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [resumeFile, setResumeFile] = useState({
    exists: false,
    fileName: resume?.defaultFileName || 'Navaneet_Resume.pdf',
    sizeBytes: 0,
    updatedAt: '',
    url: '',
  });
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;

    async function loadResumeStatus() {
      if (resume?.externalUrl && resume.visible !== false) {
        if (active) {
          setResumeFile({
            exists: true,
            fileName: resume.defaultFileName || 'Navaneet_Resume.pdf',
            sizeBytes: 0,
            updatedAt: '',
            url: resume.externalUrl,
          });
          setLoading(false);
        }
        return;
      }

      if (IS_LOCAL_OWNER) {
        try {
          const res = await fetch('/__owner/resume');
          const data = await res.json();
          if (active) {
            setResumeFile({
              exists: Boolean(data.exists),
              fileName: data.fileName || resume?.defaultFileName || 'Navaneet_Resume.pdf',
              sizeBytes: data.sizeBytes || 0,
              updatedAt: data.updatedAt || '',
              url: data.exists ? `/resume.pdf?v=${encodeURIComponent(data.updatedAt || Date.now())}` : '',
            });
            setLoading(false);
          }
          return;
        } catch {
          // Fall through to static check
        }
      }

      if (resume?.visible === false) {
        if (active) setLoading(false);
        return;
      }

      try {
        const headRes = await fetch('/resume.pdf', { method: 'HEAD' });
        const contentType = headRes.headers.get('content-type') || '';
        const pdfExists = headRes.ok && contentType.includes('application/pdf');

        if (!pdfExists) {
          if (active) setLoading(false);
          return;
        }

        let meta = {};
        try {
          const metaRes = await fetch('/resume-meta.json');
          if (metaRes.ok && (metaRes.headers.get('content-type') || '').includes('application/json')) {
            meta = await metaRes.json();
          }
        } catch {
          meta = {};
        }

        if (active) {
          setResumeFile({
            exists: true,
            fileName: meta.fileName || resume?.defaultFileName || 'Navaneet_Resume.pdf',
            sizeBytes: meta.sizeBytes || Number(headRes.headers.get('content-length')) || 0,
            updatedAt: meta.updatedAt || '',
            url: '/resume.pdf',
          });
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    }

    loadResumeStatus();
    return () => {
      active = false;
    };
  }, [resume]);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ type: 'error', text: 'Please select a valid PDF file (.pdf).' });
      return;
    }

    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const buffer = await file.arrayBuffer();
      const res = await fetch('/__owner/resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-Resume-Filename': file.name,
        },
        body: buffer,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to save resume.' });
        return;
      }

      setResumeFile({
        exists: true,
        fileName: data.fileName,
        sizeBytes: data.sizeBytes,
        updatedAt: data.updatedAt,
        url: `/resume.pdf?v=${encodeURIComponent(data.updatedAt)}`,
      });
      setFeedback({
        type: 'success',
        text: `Saved "${data.fileName}" to public/resume.pdf. Commit & deploy to publish this update live.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Could not upload resume to local dev server.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch('/__owner/resume', { method: 'DELETE' });
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Failed to remove resume.' });
        return;
      }

      setShowPreview(false);
      setResumeFile({
        exists: false,
        fileName: resume?.defaultFileName || 'Navaneet_Resume.pdf',
        sizeBytes: 0,
        updatedAt: '',
        url: '',
      });
      setFeedback({
        type: 'success',
        text: 'Removed public/resume.pdf. Commit & deploy to remove it from the live site.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Could not remove resume from local dev server.' });
    } finally {
      setBusy(false);
    }
  };

  const isPubliclyVisible = resume?.visible !== false && resumeFile.exists;

  return (
    <section id="resume" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Curriculum Vitae</span>
          <h2 className="section-title">Resume</h2>
          <p className="section-subtitle">
            View or download my latest PDF resume, or inspect my full background above.
          </p>
        </div>

        <div className="card resume-card">
          <div className="resume-card-top">
            <div className="resume-file-info">
              <div className="contact-icon">
                <FileText size={20} />
              </div>
              <div>
                <h3 className="resume-file-title">
                  {loading
                    ? 'Checking resume availability...'
                    : isPubliclyVisible
                      ? resumeFile.fileName
                      : 'Resume Not Currently Attached'}
                </h3>
                <p className="resume-file-meta">
                  {isPubliclyVisible ? (
                    <>
                      <span>PDF Document</span>
                      {resumeFile.sizeBytes > 0 && <span> · {formatBytes(resumeFile.sizeBytes)}</span>}
                      {resumeFile.updatedAt && (
                        <span> · Updated {formatDate(resumeFile.updatedAt)}</span>
                      )}
                    </>
                  ) : (
                    <span>
                      {resume?.visible === false
                        ? 'Resume download is currently hidden by the owner.'
                        : 'A downloadable PDF copy is not attached right now. Feel free to request it via email.'}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="resume-actions">
              {isPubliclyVisible ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowPreview((prev) => !prev)}
                  >
                    {showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
                    <span>{showPreview ? 'Hide Preview' : 'Preview PDF'}</span>
                  </button>

                  <a
                    href={resumeFile.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={15} />
                    <span>Open</span>
                  </a>

                  <a
                    href={resumeFile.url}
                    download={resumeFile.fileName}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={15} />
                    <span>Download Resume</span>
                  </a>
                </>
              ) : (
                !loading && (
                  <a
                    href={`mailto:${personal.email}?subject=${encodeURIComponent('Resume Request')}`}
                    className="btn btn-primary btn-sm"
                  >
                    <Mail size={15} />
                    <span>Request Resume</span>
                  </a>
                )
              )}
            </div>
          </div>

          {showPreview && isPubliclyVisible && (
            <div className="resume-preview-wrap">
              <iframe
                src={resumeFile.url}
                title={`${personal.name} Resume Preview`}
                className="resume-preview-frame"
              />
            </div>
          )}

          {IS_LOCAL_OWNER && (
            <div className="owner-panel">
              <div className="owner-panel-header">
                <div className="owner-badge">
                  <Lock size={14} />
                  <span>Owner Controls (Local Dev Only)</span>
                </div>
                <span className="owner-hint">
                  Hidden automatically in production builds so only you can add or remove your resume.
                </span>
              </div>

              <div className="owner-panel-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleUpload}
                  style={{ display: 'none' }}
                />

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} />
                  <span>{resumeFile.exists ? 'Replace Resume PDF' : 'Upload Resume PDF'}</span>
                </button>

                {resumeFile.exists && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={handleRemove}
                  >
                    <Trash2 size={15} />
                    <span>Remove Resume</span>
                  </button>
                )}
              </div>

              {feedback.text && (
                <p
                  className={`owner-feedback ${
                    feedback.type === 'error' ? 'owner-feedback-error' : 'owner-feedback-success'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
