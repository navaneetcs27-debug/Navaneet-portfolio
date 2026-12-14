import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ExperienceSection from './components/ExperienceSection';
import ProjectsSection from './components/ProjectsSection';
import SkillsSection from './components/SkillsSection';
import CredentialsSection from './components/CredentialsSection';
import ResumeSection from './components/ResumeSection';
import ContactSection from './components/ContactSection';
import { resumeData } from './data/resumeData';
import { useCertificatePdfs } from './utils/certificatePdfs';

const SECTION_IDS = ['about', 'experience', 'projects', 'skills', 'credentials', 'resume', 'contact'];

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [activeSection, setActiveSection] = useState('about');
  const certPdfManager = useCertificatePdfs();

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
        <Hero />
        <ExperienceSection pdfManager={certPdfManager} />
        <ProjectsSection />
        <SkillsSection />
        <CredentialsSection pdfManager={certPdfManager} />
        <ResumeSection />
        <ContactSection />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>
            © {new Date().getFullYear()} {resumeData.personal.name} · {resumeData.personal.location}
          </span>
          <span>Built with React.js &amp; Vite</span>
        </div>
      </footer>
    </div>
  );
}
