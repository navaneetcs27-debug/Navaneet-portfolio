import { useRef, useState } from 'react';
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
import { useOwnerAsset } from '../utils/useOwnerAsset';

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
  const [showPreview, setShowPreview] = useState(false);

  const assetState = useOwnerAsset({
    devEndpoint: '/__owner/resume',
    apiEndpoint: '/api/resume',
    staticUrl: '/resume.pdf',
    staticMetaUrl: '/resume-meta.json',
    expectedMimePrefix: 'application/pdf',
    defaultFileName: defaultName,
    filenameHeader: 'x-resume-filename',
    externalUrl: resume?.externalUrl || '',
    visible: resume?.visible !== false,
    assetLabel: 'resume',
  });

  const [ownerOpen, setOwnerOpen] = useState(assetState.isLocalOwner);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      assetState.setFeedback({ type: 'error', text: 'Please select a valid PDF file (.pdf).' });
      return;
    }

    await assetState.uploadFile(file);
  };

  const handleRemove = async () => {
    const ok = await assetState.removeFile();
    if (ok) {
      setShowPreview(false);
    }
  };

  const isPubliclyVisible = resume?.visible !== false && assetState.asset.exists;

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
                  {assetState.loading
                    ? 'Checking resume availability...'
                    : isPubliclyVisible
                      ? assetState.asset.fileName
                      : 'Resume Not Currently Attached'}
                </h3>
                <p className="resume-file-meta">
                  {isPubliclyVisible ? (
                    <>
                      <span>PDF Document</span>
                      {assetState.asset.sizeBytes > 0 && (
                        <span> · {formatBytes(assetState.asset.sizeBytes)}</span>
                      )}
                      {assetState.asset.updatedAt && (
                        <span> · Updated {formatDate(assetState.asset.updatedAt)}</span>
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
                    href={assetState.asset.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={15} />
                    <span>Open</span>
                  </a>

                  <a
                    href={assetState.asset.url}
                    download={assetState.asset.fileName}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={15} />
                    <span>Download Resume</span>
                  </a>
                </>
              ) : (
                !assetState.loading && (
                  <a
                    href={`mailto:${personal.email}?subject=${encodeURIComponent('Resume Request')}`}
                    className="btn btn-primary btn-sm"
                  >
                    <Mail size={15} />
                    <span>Request Resume</span>
                  </a>
                )
              )}

              {!assetState.isLocalOwner && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setOwnerOpen((prev) => !prev);
                    assetState.setFeedback({ type: '', text: '' });
                  }}
                  title="Owner resume management"
                >
                  {assetState.unlocked ? <Unlock size={15} /> : <Lock size={15} />}
                  <span>Owner</span>
                </button>
              )}
            </div>
          </div>

          {showPreview && isPubliclyVisible && (
            <div className="resume-preview-wrap">
              <iframe
                src={assetState.asset.url}
                title={`${personal.name} Resume Preview`}
                className="resume-preview-frame"
              />
            </div>
          )}

          {ownerOpen && (
            <div className="owner-panel">
              <div className="owner-panel-header">
                <div className="owner-badge">
                  {assetState.unlocked ? <Unlock size={14} /> : <Lock size={14} />}
                  <span>
                    {assetState.isLocalOwner
                      ? 'Owner Controls (Local Dev)'
                      : 'Owner Resume Management'}
                  </span>
                </div>
                <span className="owner-hint">
                  {assetState.isLocalOwner
                    ? 'Saves directly to public/resume.pdf.'
                    : 'Protected by server-side OWNER_PASSCODE & Vercel Blob storage.'}
                </span>
              </div>

              {!assetState.isLocalOwner &&
                assetState.cloudConfig.apiAvailable &&
                (!assetState.cloudConfig.blobConfigured ||
                  !assetState.cloudConfig.passcodeConfigured) && (
                  <p className="owner-hint" style={{ margin: 0 }}>
                    Setup required in Vercel Dashboard &rarr; Settings &rarr; Environment Variables:
                    connect Vercel Blob storage and add <code>OWNER_PASSCODE</code>, then redeploy.
                  </p>
                )}

              {!assetState.unlocked ? (
                <form onSubmit={assetState.verifyPasscode} className="owner-passcode-row">
                  <input
                    type="password"
                    className="input owner-passcode-input"
                    placeholder="Enter owner passcode"
                    value={assetState.passcode}
                    onChange={(e) => assetState.setPasscode(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={assetState.busy}>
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
                    disabled={assetState.busy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={15} />
                    <span>
                      {assetState.asset.exists ? 'Replace Resume PDF' : 'Upload Resume PDF'}
                    </span>
                  </button>

                  {assetState.asset.exists && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={assetState.busy}
                      onClick={handleRemove}
                    >
                      <Trash2 size={15} />
                      <span>Remove Resume</span>
                    </button>
                  )}

                  {!assetState.isLocalOwner && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={assetState.lock}
                    >
                      <Lock size={15} />
                      <span>Lock</span>
                    </button>
                  )}
                </div>
              )}

              {assetState.feedback.text && (
                <p
                  className={`owner-feedback ${
                    assetState.feedback.type === 'error'
                      ? 'owner-feedback-error'
                      : 'owner-feedback-success'
                  }`}
                >
                  {assetState.feedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
