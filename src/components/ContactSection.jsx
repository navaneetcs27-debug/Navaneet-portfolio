import { useState } from 'react';
import { Check, Code2, Copy, Github, Linkedin, Mail, MapPin, Phone, Send } from 'lucide-react';
import { resumeData } from '../data/resumeData';

export default function ContactSection() {
  const { personal } = resumeData;
  const [copiedField, setCopiedField] = useState(null);
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Portfolio Inquiry from ${formState.name || 'Visitor'}`);
    const body = encodeURIComponent(
      `Name: ${formState.name}\nEmail: ${formState.email}\n\n${formState.message}`
    );
    window.location.href = `mailto:${personal.email}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Contact</span>
          <h2 className="section-title">Let&apos;s Connect</h2>
          <p className="section-subtitle">
            Interested in software engineering internships, full-stack projects, or collaboration?
            Reach out directly via email, phone, or the message form below.
          </p>
        </div>

        <div className="contact-grid">
          <div className="card stack-list">
            <div className="contact-item">
              <div className="contact-item-left">
                <div className="contact-icon">
                  <Mail size={18} />
                </div>
                <div>
                  <div className="contact-label">Email</div>
                  <a href={`mailto:${personal.email}`} className="contact-value">
                    {personal.email}
                  </a>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => handleCopy('email', personal.email)}
                aria-label="Copy email address"
                title="Copy email"
              >
                {copiedField === 'email' ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>

            <div className="contact-item">
              <div className="contact-item-left">
                <div className="contact-icon">
                  <Phone size={18} />
                </div>
                <div>
                  <div className="contact-label">Phone</div>
                  <a
                    href={`tel:${personal.phone.replace(/[^+\d]/g, '')}`}
                    className="contact-value"
                  >
                    {personal.phone}
                  </a>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => handleCopy('phone', personal.phone)}
                aria-label="Copy phone number"
                title="Copy phone"
              >
                {copiedField === 'phone' ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>

            <div className="contact-item">
              <div className="contact-item-left">
                <div className="contact-icon">
                  <MapPin size={18} />
                </div>
                <div>
                  <div className="contact-label">Location</div>
                  <div className="contact-value">{personal.location}</div>
                </div>
              </div>
            </div>

            {(personal.githubUrl || personal.linkedinUrl || personal.leetcodeUrl) && (
              <div className="hero-cta-row" style={{ margin: '6px 0 0' }}>
                {personal.linkedinUrl && (
                  <a
                    href={personal.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <Linkedin size={15} />
                    <span>LinkedIn</span>
                  </a>
                )}
                {personal.githubUrl && (
                  <a
                    href={personal.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <Github size={15} />
                    <span>GitHub</span>
                  </a>
                )}
                {personal.leetcodeUrl && (
                  <a
                    href={personal.leetcodeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <Code2 size={15} />
                    <span>LeetCode</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="card contact-form-card">
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="contact-name">Your Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    className="input"
                    placeholder="Recruiter / Collaborator Name"
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Your Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    className="input"
                    placeholder="you@company.com"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  required
                  className="textarea"
                  placeholder="Tell me about the role, project, or opportunity..."
                  value={formState.message}
                  onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                />
              </div>

              <button type="submit" className="btn btn-primary">
                <Send size={16} />
                <span>Send Message</span>
              </button>

              {submitted && (
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--accent-secondary)' }}>
                  Opening your default email client addressed to {personal.email}.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
