import React, { useState, useMemo } from 'react';
import { RESOURCES, RESOURCE_CATEGORIES, NEWS_ITEMS } from '../data/resources';
import type { ResourceCategory } from '../data/resources';
import './CommunityResources.css';

type View = 'resources' | 'news';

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

export function CommunityResources() {
  const [view, setView] = useState<View>('resources');
  const [activeCategory, setActiveCategory] = useState<ResourceCategory | 'all'>('all');
  const [stateFilter, setStateFilter] = useState('');
  const [zipFilter, setZipFilter] = useState('');

  const filteredResources = useMemo(() => {
    return RESOURCES.filter((r) => {
      if (activeCategory !== 'all' && r.category !== activeCategory) return false;

      // If no location filter set, show everything
      const hasLocationFilter = stateFilter !== '' || zipFilter.trim().length >= 3;
      if (!hasLocationFilter) return true;

      // Always show nationwide resources
      if (r.nationwide) return true;

      // For location-specific resources, match state or zip
      if (stateFilter && r.state) {
        const stateMatch = r.state.toUpperCase() === stateFilter.toUpperCase();
        if (!stateMatch) return false;
      }
      if (zipFilter.trim().length >= 3 && r.zipCode) {
        return r.zipCode.startsWith(zipFilter.trim());
      }
      // If resource has a state and state filter matches, include it
      if (stateFilter && r.state) {
        return r.state.toUpperCase() === stateFilter.toUpperCase();
      }
      return false;
    });
  }, [activeCategory, stateFilter, zipFilter]);

  const hasLocationFilter = stateFilter !== '' || zipFilter.trim().length >= 3;

  return (
    <div className="community">
      {/* Hero */}
      <div className="community-hero">
        <h2 className="community-hero__title">Community Resources</h2>
        <p className="community-hero__sub">
          Local nonprofits, community services, and benefit news to keep you informed.
        </p>
        {/* Sub-tab toggle */}
        <div className="community-toggle">
          <button
            className={`toggle-btn ${view === 'resources' ? 'toggle-btn--active' : ''}`}
            onClick={() => setView('resources')}
          >
            🏢 Organizations &amp; Services
          </button>
          <button
            className={`toggle-btn ${view === 'news' ? 'toggle-btn--active' : ''}`}
            onClick={() => setView('news')}
          >
            📢 News &amp; Announcements
          </button>
        </div>
      </div>

      {view === 'resources' ? (
        <>
          {/* Location filter */}
          <div className="location-filter">
            <div className="location-filter__inner">
              <span className="location-filter__label">📍 Filter by location:</span>
              <select
                className="location-filter__select"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                aria-label="Filter by state"
              >
                <option value="">All States</option>
                {US_STATES.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
              <span className="location-filter__divider">or</span>
              <input
                className="location-filter__zip"
                type="text"
                placeholder="ZIP code"
                maxLength={5}
                value={zipFilter}
                onChange={(e) => setZipFilter(e.target.value.replace(/\D/g, ''))}
                aria-label="Filter by ZIP code"
              />
              {hasLocationFilter && (
                <button
                  className="location-filter__clear"
                  onClick={() => { setStateFilter(''); setZipFilter(''); }}
                >
                  ✕ Clear
                </button>
              )}
            </div>
            {hasLocationFilter && (
              <p className="location-filter__note">
                Showing nationwide resources + resources for {stateFilter || `ZIP ${zipFilter}`}
              </p>
            )}
          </div>

          {/* Category filter */}
          <div className="community-filters">
            <button
              className={`filter-chip ${activeCategory === 'all' ? 'filter-chip--active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All Services
            </button>
            {RESOURCE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                className={`filter-chip ${activeCategory === cat.id ? 'filter-chip--active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>

          <p className="community-count">
            {filteredResources.length} resource{filteredResources.length !== 1 ? 's' : ''} found
          </p>

          <div className="resource-grid">
            {filteredResources.map((resource) => {
              const cat = RESOURCE_CATEGORIES.find((c) => c.id === resource.category);
              return (
                <div key={resource.id} className="resource-card">
                  <div className="resource-card__header">
                    <span className="resource-card__emoji">{cat?.emoji}</span>
                    <div>
                      <h3 className="resource-card__name">{resource.name}</h3>
                      <div className="resource-card__badges">
                        <span className="resource-card__category">{cat?.label}</span>
                        {resource.nationwide && (
                          <span className="resource-badge resource-badge--nationwide">🌐 Nationwide</span>
                        )}
                        {resource.state && (
                          <span className="resource-badge resource-badge--local">📍 {resource.state}</span>
                        )}
                        {resource.city && (
                          <span className="resource-badge resource-badge--local">🏙️ {resource.city}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="resource-card__desc">{resource.description}</p>

                  <div className="resource-services">
                    {resource.services.map((s) => (
                      <span key={s} className="service-tag">{s}</span>
                    ))}
                  </div>

                  <div className="resource-card__meta">
                    {resource.phone && (
                      <div className="resource-meta-row">
                        <span className="resource-meta-icon">📞</span>
                        <a href={`tel:${resource.phone.replace(/\D/g, '')}`} className="resource-meta-link">
                          {resource.phone}
                        </a>
                      </div>
                    )}
                    {resource.hours && (
                      <div className="resource-meta-row">
                        <span className="resource-meta-icon">🕐</span>
                        <span className="resource-meta-text">{resource.hours}</span>
                      </div>
                    )}
                  </div>

                  {resource.website && (
                    <div className="resource-card__footer">
                      <a
                        href={resource.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-visit"
                      >
                        Visit Website →
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* News & Announcements */
        <div className="news-list">
          {NEWS_ITEMS.map((item) => {
            const badge =
              item.category === 'new_program'
                ? { label: 'New Program', cls: 'badge--new' }
                : item.category === 'eligibility_change'
                ? { label: 'Eligibility Change', cls: 'badge--change' }
                : { label: 'Announcement', cls: 'badge--info' };

            return (
              <article key={item.id} className="news-card">
                <div className="news-card__top">
                  <span className={`news-badge ${badge.cls}`}>{badge.label}</span>
                  <span className="news-date">{item.date}</span>
                </div>
                <h3 className="news-title">{item.title}</h3>
                <p className="news-summary">{item.summary}</p>
                <div className="news-footer">
                  <span className="news-source">Source: {item.source}</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="news-link"
                  >
                    Read more →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
