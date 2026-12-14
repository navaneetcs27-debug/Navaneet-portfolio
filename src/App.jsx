import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ExperienceSection from './components/ExperienceSection';
import ProjectsSection from './components/ProjectsSection';
import SkillsSection from './components/SkillsSection';
import CredentialsSection from './components/CredentialsSection';
import ResumeSection from './components/ResumeSection';
import ContactSection from './components/ContactSection';
import OwnerPortalModal from './components/OwnerPortalModal';
import { resumeData } from './data/resumeData';
import { useCertificatePdfs } from './utils/certificatePdfs';
import { useOwnerAsset } from './utils/useOwnerAsset';

const SECTION_IDS = ['about', 'experience', 'projects', 'skills', 'credentials', 'resume', 'contact'];

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [activeSection, setActiveSection] = useState('about');
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);

  const certPdfManager = useCertificatePdfs();
  const photoManager = useOwnerAsset({
    devEndpoint: '/__owner/profile-photo',
    apiEndpoint: '/api/profile-photo',
    staticUrl: '/profile-photo.jpg',
    staticMetaUrl: '/profile-photo-meta.json',
    expectedMimePrefix: 'image/',
    defaultFileName: 'Navaneet Profile.jpg',
    filenameHeader: 'x-photo-filename',
    assetLabel: 'profile photo',
  });
  const resumeManager = useOwnerAsset({
    devEndpoint: '/__owner/resume',
    apiEndpoint: '/api/resume',
    staticUrl: '/resume.pdf',
    staticMetaUrl: '/resume-meta.json',
    expectedMimePrefix: 'application/pdf',
    defaultFileName: resumeData.resume?.defaultFileName || 'Navaneet Resume.pdf',
    filenameHeader: 'x-resume-filename',
    externalUrl: resumeData.resume?.externalUrl || '',
    visible: resumeData.resume?.visible !== false,
    assetLabel: 'resume',
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />
      <Navbar theme={theme} onToggleTheme={toggleTheme} activeSection={activeSection} />
      <main>
        <Hero photoAsset={photoManager.asset} />
        <ExperienceSection pdfManager={certPdfManager} />
        <ProjectsSection />
        <SkillsSection />
        <CredentialsSection pdfManager={certPdfManager} />
        <ResumeSection resumeManager={resumeManager} />
        <ContactSection />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>
            © {new Date().getFullYear()} {resumeData.personal.name} · {resumeData.personal.location}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
            <span>Built with React.js &amp; Vite</span>
            <button
              type="button"
              onClick={() => setOwnerModalOpen(true)}
              title="Owner Asset Manager"
              aria-label="Open owner asset manager"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 9px',
                borderRadius: 6,
                border: '1px solid var(--border-subtle)',
                background: 'transparent',
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
              }}
            >
              <Lock size={12} />
              <span>Owner</span>
            </button>
          </div>
        </div>
      </footer>

      <OwnerPortalModal
        open={ownerModalOpen}
        onClose={() => setOwnerModalOpen(false)}
        photoManager={photoManager}
        resumeManager={resumeManager}
        certPdfManager={certPdfManager}
      />
    </div>
  );
}
