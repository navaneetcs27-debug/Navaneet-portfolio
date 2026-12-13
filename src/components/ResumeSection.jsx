import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Mail,
  Trash2,
  Unlock,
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
  const defaultName = resume?.defaultFileName || 'Navaneet Resume.pdf';

  const [loading, setLoading] = useState(true);
  const [resumeFile, setResumeFile] = useState({
    exists: false,
    fileName: defaultName,
    sizeBytes: 0,
    updatedAt: '',
    url: '',
  });
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Owner panel state (local dev is pre-unlocked; production verifies server-side passcode)
  const [ownerOpen, setOwnerOpen] = useState(IS_LOCAL_OWNER);
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(IS_LOCAL_OWNER);
  const [cloudConfig, setCloudConfig] = useState({
    blobConfigured: false,
    passcodeConfigured: false,
    apiAvailable: false,
  });

  useEffect(() => {
    let active = true;

    async function loadStaticFallback() {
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
            fileName: meta.fileName || defaultName,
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

    async function loadResumeStatus() {
      if (resume?.externalUrl && resume.visible !== false) {
        if (active) {
          setResumeFile({
            exists: true,
            fileName: defaultName,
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
              fileName: data.fileName || defaultName,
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

      // Production: check Vercel Function /api/resume first
      try {
        const apiRes = await fetch('/api/resume', { cache: 'no-store' });
        const apiType = apiRes.headers.get('content-type') || '';
        if (apiRes.ok && apiType.includes('application/json')) {
          const apiData = await apiRes.json();
          if (active) {
            setCloudConfig({
              blobConfigured: Boolean(apiData.blobConfigured),
              passcodeConfigured: Boolean(apiData.passcodeConfigured),
              apiAvailable: true,
            });
          }

          if (apiData.source === 'blob') {
            if (active) {
              setResumeFile({
                exists: Boolean(apiData.exists),
                fileName: apiData.fileName || defaultName,
                sizeBytes: apiData.sizeBytes || 0,
                updatedAt: apiData.updatedAt || '',
                url: apiData.exists ? apiData.url : '',
              });
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Fallback to static asset in public/
      }

      await loadStaticFallback();
    }

    loadResumeStatus();
    return () => {
      active = false;
    };
  }, [defaultName, resume]);

  const handleVerifyPasscode = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        headers: {
          'X-Owner-Action': 'verify',
          'X-Owner-Passcode': passcode,
        },
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : {};

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'Could not verify owner passcode on the server.',
        });
        return;
      }

      setUnlocked(true);
      setFeedback({ type: 'success', text: 'Owner mode unlocked.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while verifying passcode.' });
    } finally {
      setBusy(false);
    }
  };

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
      const endpoint = IS_LOCAL_OWNER ? '/__owner/resume' : '/api/resume';
      const headers = {
        'Content-Type': 'application/pdf',
        'X-Resume-Filename': file.name,
      };
      if (!IS_LOCAL_OWNER) {
        headers['X-Owner-Passcode'] = passcode;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: buffer,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to save resume.' });
        return;
      }

      setResumeFile({
        exists: true,
        fileName: data.fileName || defaultName,
        sizeBytes: data.sizeBytes || 0,
        updatedAt: data.updatedAt || '',
        url: IS_LOCAL_OWNER
          ? `/resume.pdf?v=${encodeURIComponent(data.updatedAt)}`
          : data.url,
      });
      setFeedback({
        type: 'success',
        text: IS_LOCAL_OWNER
          ? `Saved "${data.fileName}" to public/resume.pdf. Commit & deploy to update live.`
          : `Updated live resume "${data.fileName}" for all visitors.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Could not upload resume.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const endpoint = IS_LOCAL_OWNER ? '/__owner/resume' : '/api/resume';
      const headers = IS_LOCAL_OWNER ? {} : { 'X-Owner-Passcode': passcode };
      const res = await fetch(endpoint, { method: 'DELETE', headers });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to remove resume.' });
        return;
      }

      setShowPreview(false);
      setResumeFile({
        exists: false,
        fileName: defaultName,
        sizeBytes: 0,
        updatedAt: '',
        url: '',
      });
      setFeedback({
        type: 'success',
        text: IS_LOCAL_OWNER
          ? 'Removed public/resume.pdf. Commit & deploy to remove it live.'
          : 'Resume removed from live site.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Could not remove resume.' });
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

              {!IS_LOCAL_OWNER && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setOwnerOpen((prev) => !prev);
                    setFeedback({ type: '', text: '' });
                  }}
                  title="Owner resume management"
                >
                  {unlocked ? <Unlock size={15} /> : <Lock size={15} />}
                  <span>Owner</span>
                </button>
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

          {ownerOpen && (
            <div className="owner-panel">
              <div className="owner-panel-header">
                <div className="owner-badge">
                  {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
                  <span>
                    {IS_LOCAL_OWNER
                      ? 'Owner Controls (Local Dev)'
                      : 'Owner Resume Management'}
                  </span>
                </div>
                <span className="owner-hint">
                  {IS_LOCAL_OWNER
                    ? 'Saves directly to public/resume.pdf.'
                    : 'Protected by server-side OWNER_PASSCODE & Vercel Blob storage.'}
                </span>
              </div>

              {!IS_LOCAL_OWNER &&
                cloudConfig.apiAvailable &&
                (!cloudConfig.blobConfigured || !cloudConfig.passcodeConfigured) && (
                  <p className="owner-hint" style={{ margin: 0 }}>
                    Setup required in Vercel Dashboard &rarr; Settings &rarr; Environment Variables:
                    add <code>BLOB_READ_WRITE_TOKEN</code> (via Vercel Storage &rarr; Blob) and{' '}
                    <code>OWNER_PASSCODE</code>, then redeploy.
                  </p>
                )}

              {!unlocked ? (
                <form onSubmit={handleVerifyPasscode} className="owner-passcode-row">
                  <input
                    type="password"
                    className="input owner-passcode-input"
                    placeholder="Enter owner passcode"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <KeyRound size={15} />
                    <span>Unlock</span>
                  </button>
                </form>
              ) : (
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

                  {!IS_LOCAL_OWNER && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setUnlocked(false);
                        setPasscode('');
                        setFeedback({ type: '', text: '' });
                      }}
                    >
                      <Lock size={15} />
                      <span>Lock</span>
                    </button>
                  )}
                </div>
              )}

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
