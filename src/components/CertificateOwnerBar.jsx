import { useRef, useState } from 'react';
import { KeyRound, Lock, Trash2, Unlock, Upload } from 'lucide-react';

export default function CertificateOwnerBar({ certId, pdfInfo, pdfManager, onRemoved }) {
  const inputRef = useRef(null);
  const [passInput, setPassInput] = useState('');
  const [feedback, setFeedback] = useState(null);

  const isBusy = pdfManager.busyCertId === certId || pdfManager.verifying;

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!passInput.trim()) return;
    setFeedback(null);
    try {
      await pdfManager.verifyPasscode(passInput);
      setPassInput('');
      setFeedback({ type: 'success', text: 'Owner mode unlocked.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Invalid owner passcode.' });
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ type: 'error', text: 'Please select a valid PDF file (.pdf).' });
      return;
    }

    setFeedback(null);
    try {
      const data = await pdfManager.uploadCertificatePdf(certId, file);
      setFeedback({
        type: 'success',
        text: pdfManager.isLocalOwner
          ? `Saved "${data.fileName}" locally.`
          : `Uploaded "${data.fileName}" live for all visitors.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Upload failed.' });
    }
  };

  const handleRemove = async () => {
    setFeedback(null);
    try {
      await pdfManager.removeCertificatePdf(certId);
      if (onRemoved) onRemoved(certId);
      setFeedback({
        type: 'success',
        text: pdfManager.isLocalOwner
          ? `Removed local PDF for ${certId}.`
          : 'Removed certificate PDF from live site.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Remove failed.' });
    }
  };

  return (
    <div className="owner-panel" style={{ marginTop: 14 }}>
      <div className="owner-panel-header">
        <div className="owner-badge">
          {pdfManager.unlocked ? <Unlock size={13} /> : <Lock size={13} />}
          <span>
            {pdfManager.isLocalOwner
              ? 'Owner Certificate PDF (Local Dev)'
              : 'Owner Certificate PDF Management'}
          </span>
        </div>
        <span className="owner-hint">
          {pdfManager.isLocalOwner
            ? `Saves to public/certificates/${certId}.pdf.`
            : 'Protected by server-side OWNER_PASSCODE & Vercel Blob.'}
        </span>
      </div>

      {!pdfManager.isLocalOwner &&
        pdfManager.cloudConfig.apiAvailable &&
        (!pdfManager.cloudConfig.blobConfigured || !pdfManager.cloudConfig.passcodeConfigured) && (
          <p className="owner-hint" style={{ margin: 0 }}>
            Requires connected Vercel Blob store and <code>OWNER_PASSCODE</code>.
          </p>
        )}

      {!pdfManager.unlocked ? (
        <form onSubmit={handleUnlock} className="owner-passcode-row">
          <input
            type="password"
            className="input owner-passcode-input"
            placeholder="Enter owner passcode"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={isBusy}>
            <KeyRound size={14} />
            <span>Unlock</span>
          </button>
        </form>
      ) : (
        <div className="owner-panel-actions">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} />
            <span>{pdfInfo?.exists ? 'Replace Certificate PDF' : 'Upload Certificate PDF'}</span>
          </button>

          {pdfInfo?.exists && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={isBusy}
              onClick={handleRemove}
            >
              <Trash2 size={14} />
              <span>Remove PDF</span>
            </button>
          )}

          {!pdfManager.isLocalOwner && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={pdfManager.lock}
            >
              <Lock size={14} />
              <span>Lock</span>
            </button>
          )}
        </div>
      )}

      {feedback && (
        <p
          className={`owner-feedback ${
            feedback.type === 'error' ? 'owner-feedback-error' : 'owner-feedback-success'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
