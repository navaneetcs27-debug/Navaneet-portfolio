import { useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Unlock,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';
import OwnerAssetPanel from './OwnerAssetPanel';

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

export default function ResumeSection({ resumeManager }) {
  const { personal, resume } = resumeData;
  const [showPreview, setShowPreview] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(resumeManager.isLocalOwner);

  const handleResumeSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      resumeManager.setFeedback({ type: 'error', text: 'Please select a valid PDF file (.pdf).' });
      return;
    }

    await resumeManager.uploadFile(file);
  };

  const isPubliclyVisible = resume?.visible !== false && resumeManager.asset.exists;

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
                  {resumeManager.loading
                    ? 'Checking resume availability...'
                    : isPubliclyVisible
                      ? resumeManager.asset.fileName
                      : 'Resume Not Currently Attached'}
                </h3>
                <p className="resume-file-meta">
                  {isPubliclyVisible ? (
                    <>
                      <span>PDF Document</span>
                      {resumeManager.asset.sizeBytes > 0 && (
                        <span> · {formatBytes(resumeManager.asset.sizeBytes)}</span>
                      )}
                      {resumeManager.asset.updatedAt && (
                        <span> · Updated {formatDate(resumeManager.asset.updatedAt)}</span>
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
                    href={resumeManager.asset.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={15} />
                    <span>Open</span>
                  </a>

                  <a
                    href={resumeManager.asset.url}
                    download={resumeManager.asset.fileName}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={15} />
                    <span>Download Resume</span>
                  </a>
                </>
              ) : (
                !resumeManager.loading && (
                  <a
                    href={`mailto:${personal.email}?subject=${encodeURIComponent('Resume Request')}`}
                    className="btn btn-primary btn-sm"
                  >
                    <Mail size={15} />
                    <span>Request Resume</span>
                  </a>
                )
              )}

              {!resumeManager.isLocalOwner && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setOwnerOpen((prev) => !prev);
                    resumeManager.setFeedback({ type: '', text: '' });
                  }}
                  title="Owner resume management"
                >
                  {resumeManager.unlocked ? <Unlock size={15} /> : <Lock size={15} />}
                  <span>Owner</span>
                </button>
              )}
            </div>
          </div>

          {showPreview && isPubliclyVisible && (
            <div className="resume-preview-wrap">
              <iframe
                src={resumeManager.asset.url}
                title={`${personal.name} Resume Preview`}
                className="resume-preview-frame"
              />
            </div>
          )}

          {ownerOpen && (
            <OwnerAssetPanel
              manager={resumeManager}
              titleLocal="Owner Controls (Local Dev)"
              titleCloud="Owner Resume Management"
              hintLocal="Saves directly to public/resume.pdf."
              hintCloud="Protected by server-side OWNER_PASSCODE & Vercel Blob storage."
              accept="application/pdf,.pdf"
              uploadLabelExists="Replace Resume PDF"
              uploadLabelMissing="Upload Resume PDF"
              removeLabel="Remove Resume"
              onFileSelect={handleResumeSelect}
              onAfterRemove={() => setShowPreview(false)}
            />
          )}
        </div>
      </div>
    </section>
  );
}
