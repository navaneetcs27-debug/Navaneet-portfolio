import { useRef, useState } from 'react';
import {
  Camera,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';

export default function OwnerPortalModal({
  open,
  onClose,
  photoManager,
  resumeManager,
  certPdfManager,
}) {
  const photoInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const certInputRefs = useRef({});
  const [passcodeInput, setPasscodeInput] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);
  const [unlocking, setUnlocking] = useState(false);

  if (!open) return null;

  const isLocal = photoManager.isLocalOwner;
  const isUnlocked =
    isLocal || (photoManager.unlocked && resumeManager.unlocked && certPdfManager.unlocked);

  const allCerts = [
    ...(resumeData.internshipCertificates || []),
    ...(resumeData.nptelCertificates || []),
  ];

  const handleUnlockAll = async (e) => {
    e.preventDefault();
    if (!passcodeInput.trim()) return;
    setUnlocking(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        headers: {
          'X-Owner-Action': 'verify',
          'X-Owner-Passcode': passcodeInput,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMsg({ type: 'error', text: data.error || 'Invalid owner passcode.' });
        return;
      }

      photoManager.setPasscode(passcodeInput);
      resumeManager.setPasscode(passcodeInput);
      await certPdfManager.verifyPasscode(passcodeInput);
      photoManager.setUnlocked(true);
      resumeManager.setUnlocked(true);
      setPasscodeInput('');
      setStatusMsg({ type: 'success', text: 'Owner portal unlocked.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not verify passcode.' });
    } finally {
      setUnlocking(false);
    }
  };

  const handleLockAll = () => {
    photoManager.lock();
    resumeManager.lock();
    certPdfManager.lock();
    setStatusMsg(null);
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const validMime = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    const validExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!validMime && !validExt) {
      setStatusMsg({ type: 'error', text: 'Please select a JPG, PNG, or WebP image.' });
      return;
    }
    setStatusMsg(null);
    const ok = await photoManager.uploadFile(file);
    if (ok) {
      setStatusMsg({ type: 'success', text: `Updated profile photo (${file.name}).` });
    }
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg({ type: 'error', text: 'Please select a valid PDF file for your resume.' });
      return;
    }
    setStatusMsg(null);
    const ok = await resumeManager.uploadFile(file);
    if (ok) {
      setStatusMsg({ type: 'success', text: `Updated resume (${file.name}).` });
    }
  };

  const handleCertUpload = async (certId, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg({ type: 'error', text: 'Please select a valid PDF file.' });
      return;
    }
    setStatusMsg(null);
    try {
      await certPdfManager.uploadCertificatePdf(certId, file);
      setStatusMsg({ type: 'success', text: `Uploaded certificate PDF (${file.name}).` });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Certificate upload failed.' });
    }
  };

  const handleCertRemove = async (certId) => {
    setStatusMsg(null);
    try {
      await certPdfManager.removeCertificatePdf(certId);
      setStatusMsg({ type: 'success', text: 'Removed certificate PDF.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not remove certificate PDF.' });
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-portal-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="exp-card-top" style={{ marginBottom: 14 }}>
          <div>
            <span className="badge badge-accent" style={{ marginBottom: 8 }}>
              {isUnlocked ? <Unlock size={13} /> : <Lock size={13} />}
              {isLocal ? 'Local Dev Mode' : 'Protected by OWNER_PASSCODE'}
            </span>
            <h3 id="owner-portal-title" className="project-title">
              Owner Asset Manager
            </h3>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close owner portal"
          >
            <X size={18} />
          </button>
        </div>

        <p className="project-desc" style={{ marginBottom: 16 }}>
          Manage your profile photo, resume PDF, and certificate PDFs without cluttering public
          cards.
        </p>

        {!isUnlocked ? (
          <form onSubmit={handleUnlockAll} className="owner-passcode-row">
            <input
              type="password"
              className="input owner-passcode-input"
              placeholder="Enter owner passcode"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={unlocking}>
              <KeyRound size={15} />
              <span>Unlock</span>
            </button>
          </form>
        ) : (
          <div className="stack-list">
            <div className="edu-item" style={{ flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <Camera size={16} style={{ color: 'var(--accent-primary)' }} />
                <span>Profile Photo</span>
              </div>
              <div className="owner-panel-actions">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={photoManager.busy}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>{photoManager.asset.exists ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {photoManager.asset.exists && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={photoManager.busy}
                    onClick={photoManager.removeFile}
                  >
                    <Trash2 size={14} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="edu-item" style={{ flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
                <span>Resume PDF ({resumeManager.asset.exists ? resumeManager.asset.fileName : 'None'})</span>
              </div>
              <div className="owner-panel-actions">
                <input
                  ref={resumeInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleResumeUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={resumeManager.busy}
                  onClick={() => resumeInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>{resumeManager.asset.exists ? 'Replace Resume' : 'Upload Resume'}</span>
                </button>
                {resumeManager.asset.exists && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={resumeManager.busy}
                    onClick={resumeManager.removeFile}
                  >
                    <Trash2 size={14} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="edu-item" style={{ flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <ShieldCheck size={16} style={{ color: 'var(--accent-secondary)' }} />
                <span>Certificate PDFs</span>
              </div>
              <div className="stack-list" style={{ width: '100%' }}>
                {allCerts.map((cert) => {
                  const pdfInfo = certPdfManager.certFiles[cert.id];
                  const isBusy = certPdfManager.busyCertId === cert.id;
                  return (
                    <div
                      key={cert.id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        paddingTop: 8,
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{cert.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {pdfInfo?.exists ? `Attached: ${pdfInfo.fileName}` : 'No PDF attached'}
                        </div>
                      </div>
                      <div className="owner-panel-actions">
                        <input
                          ref={(el) => {
                            certInputRefs.current[cert.id] = el;
                          }}
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(e) => handleCertUpload(cert.id, e)}
                          style={{ display: 'none' }}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isBusy}
                          onClick={() => certInputRefs.current[cert.id]?.click()}
                        >
                          <Upload size={13} />
                          <span>{pdfInfo?.exists ? 'Replace' : 'Upload'}</span>
                        </button>
                        {pdfInfo?.exists && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => handleCertRemove(cert.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {!isLocal && (
              <div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLockAll}>
                  <Lock size={14} />
                  <span>Lock Portal</span>
                </button>
              </div>
            )}
          </div>
        )}

        {(statusMsg || photoManager.feedback.text || resumeManager.feedback.text) && (
          <p
            className={`owner-feedback ${
              (statusMsg || photoManager.feedback || resumeManager.feedback).type === 'error'
                ? 'owner-feedback-error'
                : 'owner-feedback-success'
            }`}
            style={{ marginTop: 14 }}
          >
            {(statusMsg || photoManager.feedback || resumeManager.feedback).text}
          </p>
        )}
      </div>
    </div>
  );
}
