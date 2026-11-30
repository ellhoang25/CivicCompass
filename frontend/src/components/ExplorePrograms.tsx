import React, { useState, useMemo } from 'react';
import { PROGRAMS, CATEGORIES } from '../data/programs';
import type { ProgramCategory } from '../data/programs';
import './ExplorePrograms.css';

const US_STATES = [
  ['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],
  ['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['FL','Florida'],['GA','Georgia'],
  ['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],
  ['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],
  ['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],
  ['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],
  ['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],
  ['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],['SC','South Carolina'],
  ['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],
  ['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming'],
] as const;

export function ExplorePrograms() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProgramCategory | 'all'>('all');
  const [stateFilter, setStateFilter] = useState('');

  const hasLocationFilter = stateFilter !== '';

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return PROGRAMS.filter((p) => {
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      if (!matchesCategory) return false;

      // Location filter: when a state is selected, show nationwide + state-specific programs
      if (hasLocationFilter) {
        const isNationwide = p.nationwide !== false && !p.state;
        const matchesState = p.state?.toUpperCase() === stateFilter.toUpperCase();
        if (!isNationwide && !matchesState) return false;
      }

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.includes(q))
      );
    });
  }, [search, activeCategory, stateFilter, hasLocationFilter]);

  return (
    <div className="explore">
      {/* Hero */}
      <div className="explore-hero">
        <h2 className="explore-hero__title">Explore Benefits &amp; Programs</h2>
        <p className="explore-hero__sub">
          A searchable directory of U.S. government assistance programs.
        </p>
        <input
          className="explore-search"
          type="search"
          placeholder='Search programs, e.g. "food", "rent", "children"…'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search benefit programs"
        />
      </div>

      {/* Location filter */}
      <div className="location-filter">
        <div className="location-filter__inner">
          <span className="location-filter__label">📍 Filter by state:</span>
          <select
            className="location-filter__select"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter programs by state"
          >
            <option value="">All States (Nationwide)</option>
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>
          {hasLocationFilter && (
            <button
              className="location-filter__clear"
              onClick={() => setStateFilter('')}
            >
              ✕ Clear
            </button>
          )}
        </div>
        {hasLocationFilter && (
          <p className="location-filter__note">
            Showing federal programs + {stateFilter}-specific programs
          </p>
        )}
      </div>

      {/* Category filter */}
      <div className="explore-filters">
        <button
          className={`filter-chip ${activeCategory === 'all' ? 'filter-chip--active' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          All Programs
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`filter-chip ${activeCategory === cat.id ? 'filter-chip--active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
          >
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="explore-count">
        {filtered.length} program{filtered.length !== 1 ? 's' : ''} found
      </p>

      {/* Program cards */}
      {filtered.length === 0 ? (
        <div className="explore-empty">
          <span className="explore-empty__icon">🔍</span>
          <p>No programs match your search. Try a different keyword or category.</p>
        </div>
      ) : (
        <div className="program-grid">
          {filtered.map((program) => {
            const cat = CATEGORIES.find((c) => c.id === program.category);
            return (
              <div key={program.id} className="program-card">
                <div className="program-card__header">
                  <span className="program-card__emoji">{cat?.emoji}</span>
                  <div>
                    <h3 className="program-card__name">{program.name}</h3>
                    <div className="program-card__badges">
                      <span className="program-card__category">{cat?.label}</span>
                      {(program.nationwide !== false && !program.state) && (
                        <span className="resource-badge resource-badge--nationwide">🌐 Federal</span>
                      )}
                      {program.state && (
                        <span className="resource-badge resource-badge--local">📍 {program.state}</span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="program-card__desc">{program.description}</p>
                <div className="program-card__meta">
                  <div className="program-meta-row">
                    <span className="program-meta-label">Eligibility</span>
                    <span className="program-meta-value">{program.eligibility}</span>
                  </div>
                  <div className="program-meta-row">
                    <span className="program-meta-label">Benefit</span>
                    <span className="program-meta-value">{program.benefit}</span>
                  </div>
                  {program.phone && (
                    <div className="program-meta-row">
                      <span className="program-meta-label">Phone</span>
                      <a href={`tel:${program.phone.replace(/\D/g, '')}`} className="program-meta-link">
                        {program.phone}
                      </a>
                    </div>
                  )}
                </div>
                <div className="program-card__footer">
                  <a
                    href={program.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-apply"
                  >
                    Apply / Learn More →
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
