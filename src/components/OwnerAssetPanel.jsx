import { useRef } from 'react';
import { KeyRound, Lock, Trash2, Unlock, Upload } from 'lucide-react';

export default function OwnerAssetPanel({
  manager,
  titleLocal,
  titleCloud,
  hintLocal,
  hintCloud,
  accept,
  uploadLabelExists,
  uploadLabelMissing,
  removeLabel,
  onFileSelect,
  onAfterRemove,
  compact = false,
}) {
  const inputRef = useRef(null);

  const handleRemove = async () => {
    const ok = await manager.removeFile();
    if (ok && onAfterRemove) {
      onAfterRemove();
    }
  };

  return (
    <div className="owner-panel" style={compact ? { marginTop: 14 } : undefined}>
      <div className="owner-panel-header">
        <div className="owner-badge">
          {manager.unlocked ? <Unlock size={compact ? 13 : 14} /> : <Lock size={compact ? 13 : 14} />}
          <span>{manager.isLocalOwner ? titleLocal : titleCloud}</span>
        </div>
        {(hintLocal || hintCloud) && (
          <span className="owner-hint">{manager.isLocalOwner ? hintLocal : hintCloud}</span>
        )}
      </div>

      {!manager.isLocalOwner &&
        manager.cloudConfig.apiAvailable &&
        (!manager.cloudConfig.blobConfigured || !manager.cloudConfig.passcodeConfigured) && (
          <p className="owner-hint" style={{ margin: 0 }}>
            Requires connected Vercel Blob + <code>OWNER_PASSCODE</code>.
          </p>
        )}

      {!manager.unlocked ? (
        <form onSubmit={manager.verifyPasscode} className="owner-passcode-row">
          <input
            type="password"
            className="input owner-passcode-input"
            placeholder="Enter owner passcode"
            value={manager.passcode}
            onChange={(e) => manager.setPasscode(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={manager.busy}>
            <KeyRound size={compact ? 14 : 15} />
            <span>Unlock</span>
          </button>
        </form>
      ) : (
        <div className="owner-panel-actions">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={onFileSelect}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={manager.busy}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={compact ? 14 : 15} />
            <span>{manager.asset.exists ? uploadLabelExists : uploadLabelMissing}</span>
          </button>

          {manager.asset.exists && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={manager.busy}
              onClick={handleRemove}
            >
              <Trash2 size={compact ? 14 : 15} />
              <span>{removeLabel}</span>
            </button>
          )}

          {!manager.isLocalOwner && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={manager.lock}
            >
              <Lock size={compact ? 14 : 15} />
              <span>Lock</span>
            </button>
          )}
        </div>
      )}

      {manager.feedback.text && (
        <p
          className={`owner-feedback ${
            manager.feedback.type === 'error' ? 'owner-feedback-error' : 'owner-feedback-success'
          }`}
        >
          {manager.feedback.text}
        </p>
      )}
    </div>
  );
}
