import { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Code2,
  Github,
  KeyRound,
  Linkedin,
  Lock,
  Mail,
  MapPin,
  Phone,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { resumeData } from '../data/resumeData';
import { useOwnerAsset } from '../utils/useOwnerAsset';

export default function Hero() {
  const { personal, summary, highlights } = resumeData;
  const photoInputRef = useRef(null);
  const [photoManagerOpen, setPhotoManagerOpen] = useState(false);

  const photo = useOwnerAsset({
    devEndpoint: '/__owner/profile-photo',
    apiEndpoint: '/api/profile-photo',
    staticUrl: '/profile-photo.jpg',
    staticMetaUrl: '/profile-photo-meta.json',
    expectedMimePrefix: 'image/',
    defaultFileName: 'Navaneet Profile.jpg',
    filenameHeader: 'x-photo-filename',
    assetLabel: 'profile photo',
  });

  const handlePhotoSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validMime = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    const validExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!validMime && !validExt) {
      photo.setFeedback({
        type: 'error',
        text: 'Please choose a JPG, PNG, or WebP image.',
      });
      return;
    }

    await photo.uploadFile(file);
  };

  return (
    <section id="about" className="hero">
      <div className="container">
        <div className="hero-grid">
          <div>
            <div className="status-pill">
              <span className="status-dot" aria-hidden="true" />
              <span>{personal.availability}</span>
            </div>

            <h1 className="hero-title">
              Hi, I&apos;m <span className="gradient-text">{personal.name}</span>.
            </h1>

            <p className="hero-role">
              <span>{personal.tagline}</span>
              <span className="hero-batch">{personal.batch}</span>
            </p>

            <p className="hero-summary">{summary}</p>

            <div className="hero-cta-row">
              <a href="#projects" className="btn btn-primary">
                <span>View Projects</span>
                <ArrowRight size={17} />
              </a>

              <a href="#contact" className="btn btn-secondary">
                <Mail size={17} />
                <span>Get in Touch</span>
              </a>

              {personal.githubUrl && (
                <a
                  href={personal.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Github size={17} />
                  <span>GitHub</span>
                </a>
              )}

              {personal.linkedinUrl && (
                <a
                  href={personal.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Linkedin size={17} />
                  <span>LinkedIn</span>
                </a>
              )}

              {personal.leetcodeUrl && (
                <a
                  href={personal.leetcodeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Code2 size={17} />
                  <span>LeetCode</span>
                </a>
              )}
            </div>

            <div className="hero-meta-row">
              <span className="meta-chip">
                <MapPin size={15} />
                <span>{personal.location}</span>
              </span>
              <a href={`mailto:${personal.email}`} className="meta-chip">
                <Mail size={15} />
                <span>{personal.email}</span>
              </a>
              <a href={`tel:${personal.phone.replace(/[^+\d]/g, '')}`} className="meta-chip">
                <Phone size={15} />
                <span>{personal.phone}</span>
              </a>
            </div>
          </div>

          <div className="hero-showcase">
            <div className="profile-card">
              <div className="profile-card-main">
                <div className="profile-avatar-frame">
                  {photo.asset.exists && photo.asset.url ? (
                    <img
                      src={photo.asset.url}
                      alt={`${personal.name} profile portrait`}
                      className="profile-avatar-img"
                    />
                  ) : (
                    <div className="profile-avatar-fallback" aria-hidden="true">
                      N
                    </div>
                  )}
                </div>

                <div className="profile-card-info">
                  <div className="profile-card-name">{personal.name}</div>
                  <div className="profile-card-role">{personal.role}</div>
                  <div className="profile-card-loc">
                    <MapPin size={13} />
                    <span>{personal.location}</span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm profile-edit-btn"
                    onClick={() => {
                      setPhotoManagerOpen((prev) => !prev);
                      photo.setFeedback({ type: '', text: '' });
                    }}
                  >
                    <Camera size={14} />
                    <span>{photoManagerOpen ? 'Close' : 'Change Photo'}</span>
                  </button>
                </div>
              </div>

              {photoManagerOpen && (
                <div className="owner-panel" style={{ marginTop: 14 }}>
                  <div className="owner-panel-header">
                    <div className="owner-badge">
                      {photo.unlocked ? <Unlock size={13} /> : <Lock size={13} />}
                      <span>
                        {photo.isLocalOwner
                          ? 'Owner Photo Controls (Local Dev)'
                          : 'Owner Photo Management'}
                      </span>
                    </div>
                  </div>

                  {!photo.isLocalOwner &&
                    photo.cloudConfig.apiAvailable &&
                    (!photo.cloudConfig.blobConfigured || !photo.cloudConfig.passcodeConfigured) && (
                      <p className="owner-hint" style={{ margin: 0 }}>
                        Requires connected Vercel Blob + <code>OWNER_PASSCODE</code>.
                      </p>
                    )}

                  {!photo.unlocked ? (
                    <form onSubmit={photo.verifyPasscode} className="owner-passcode-row">
                      <input
                        type="password"
                        className="input owner-passcode-input"
                        placeholder="Enter owner passcode"
                        value={photo.passcode}
                        onChange={(e) => photo.setPasscode(e.target.value)}
                        required
                      />
                      <button type="submit" className="btn btn-primary btn-sm" disabled={photo.busy}>
                        <KeyRound size={14} />
                        <span>Unlock</span>
                      </button>
                    </form>
                  ) : (
                    <div className="owner-panel-actions">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        onChange={handlePhotoSelect}
                        style={{ display: 'none' }}
                      />

                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={photo.busy}
                        onClick={() => photoInputRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>{photo.asset.exists ? 'Upload New Photo' : 'Upload Photo'}</span>
                      </button>

                      {photo.asset.exists && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={photo.busy}
                          onClick={photo.removeFile}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      )}

                      {!photo.isLocalOwner && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={photo.lock}
                        >
                          <Lock size={14} />
                          <span>Lock</span>
                        </button>
                      )}
                    </div>
                  )}

                  {photo.feedback.text && (
                    <p
                      className={`owner-feedback ${
                        photo.feedback.type === 'error'
                          ? 'owner-feedback-error'
                          : 'owner-feedback-success'
                      }`}
                    >
                      {photo.feedback.text}
                    </p>
                  )}
                </div>
              )}
            </div>

            <aside className="terminal-card" aria-label="Developer Profile Summary">
              <div className="terminal-header">
                <div className="terminal-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="terminal-title">navaneet.profile.json</span>
              </div>

              <div className="terminal-body">
                <div className="code-line">
                  <span className="code-bracket">{'{'}</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;name&quot;:</span>
                  <span className="code-str">&quot;Navaneet&quot;,</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;education&quot;:</span>
                  <span className="code-str">&quot;B.Tech CSE @ IILM (2023–2027)&quot;,</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;cgpa&quot;:</span>
                  <span className="code-str">&quot;7.20 / 10&quot;,</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;primaryStack&quot;:</span>
                  <span className="code-str">[&quot;React.js&quot;, &quot;Node.js&quot;, &quot;Express&quot;, &quot;MongoDB&quot;],</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;coreLanguages&quot;:</span>
                  <span className="code-str">[&quot;Java&quot;, &quot;JavaScript&quot;, &quot;Python&quot;, &quot;SQL&quot;],</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;focus&quot;:</span>
                  <span className="code-str">&quot;REST APIs &amp; Scalable Web Apps&quot;,</span>
                </div>
                <div className="code-line">
                  <span className="code-key">&nbsp;&nbsp;&quot;dsaSolved&quot;:</span>
                  <span className="code-str">&quot;150+ problems&quot;</span>
                </div>
                <div className="code-line">
                  <span className="code-bracket">{'}'}</span>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <div className="metrics-strip">
          {highlights.map((item) => (
            <div key={item.label} className="metric-card">
              <div className="metric-value">{item.value}</div>
              <div className="metric-label">{item.label}</div>
              <div className="metric-detail">{item.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
