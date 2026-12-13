import { useState } from 'react';
import { Code2, Database, Layout, Server, Wrench } from 'lucide-react';
import { resumeData } from '../data/resumeData';

const CATEGORY_ICONS = {
  languages: Code2,
  backend: Server,
  frontend: Layout,
  databases: Database,
  tools: Wrench,
};

export default function SkillsSection() {
  const [activeCategory, setActiveCategory] = useState('all');

  const visibleCategories =
    activeCategory === 'all'
      ? resumeData.skillCategories
      : resumeData.skillCategories.filter((cat) => cat.id === activeCategory);

  return (
    <section id="skills" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Technical Skills</span>
          <h2 className="section-title">Stack &amp; Engineering Toolkit</h2>
          <p className="section-subtitle">
            Core languages, frameworks, databases, and deployment tools used across academic,
            internship, and personal full-stack projects.
          </p>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Filter skills by category">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            className={`filter-tab ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            All Categories
          </button>

          {resumeData.skillCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`filter-tab ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="skills-grid">
          {visibleCategories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || Code2;
            return (
              <div key={cat.id} className="card">
                <h3 className="skill-card-title">
                  <Icon size={18} style={{ color: 'var(--accent-primary)' }} />
                  <span>{cat.label}</span>
                </h3>
                <div className="skill-pills">
                  {cat.items.map((item) => (
                    <span key={item} className="skill-pill">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
