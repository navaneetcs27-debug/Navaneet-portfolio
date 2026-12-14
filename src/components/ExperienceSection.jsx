import { useState } from 'react';
import { Award, Briefcase, Calendar, Globe } from 'lucide-react';
import { resumeData } from '../data/resumeData';
import CertificateModal from './CertificateModal';

export default function ExperienceSection({ pdfManager }) {
  const { certFiles } = pdfManager;
  const [selectedCert, setSelectedCert] = useState(null);

  return (
    <section id="experience" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Internship Experience</span>
          <h2 className="section-title">Hands-on Full-Stack Engineering</h2>
          <p className="section-subtitle">
            Industry internships spanning both the MERN stack and Java full-stack ecosystems,
            building REST APIs, database workflows, and responsive UI components.
          </p>
        </div>

        <div className="timeline">
          {resumeData.experience.map((exp) => {
            const cert = resumeData.internshipCertificates?.find(
              (item) => item.experienceId === exp.id
            );

            return (
              <article key={exp.id} className="card">
                <div className="exp-card-top">
                  <div>
                    <h3 className="exp-role">{exp.role}</h3>
                    <div className="exp-company">
                      <Briefcase
                        size={14}
                        style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }}
                      />
                      {exp.company}
                    </div>
                  </div>

                  <div className="exp-meta">
                    <span className="badge badge-accent">
                      <Calendar size={13} />
                      {exp.period}
                    </span>
                    <span className="badge badge-emerald">
                      <Globe size={13} />
                      {exp.mode}
                    </span>
                  </div>
                </div>

                <ul className="bullet-list">
                  {exp.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>

                <div className="tag-row">
                  {exp.stack.map((tech) => (
                    <span key={tech} className="tech-tag">
                      {tech}
                    </span>
                  ))}
                </div>

                {cert && (
                  <div className="project-actions" style={{ marginTop: 18 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedCert(cert)}
                    >
                      <Award size={15} />
                      <span>View Certificate</span>
                    </button>

                    <span className="badge badge-emerald">{cert.gradeLabel}</span>
                    <span className="badge" style={{ fontFamily: 'var(--font-mono)' }}>
                      ID: {cert.certificateId}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <CertificateModal
        certificate={selectedCert}
        pdfInfo={selectedCert ? certFiles[selectedCert.id] : null}
        onClose={() => setSelectedCert(null)}
      />
    </section>
  );
}
