import React, { useState } from 'react';
import { PROGRAMS, CATEGORIES } from '../data/programs';
import { RESOURCES } from '../data/resources';
import './Dashboard.css';

// ── derived stats ────────────────────────────────────────────────────────────

const totalPrograms  = PROGRAMS.length;
const federalCount   = PROGRAMS.filter(p => p.nationwide).length;
const stateCount     = PROGRAMS.filter(p => p.state).length;
const totalResources = RESOURCES.length;

/** programs per category */
const byCategory = CATEGORIES.map(cat => ({
  id:    cat.id,
  label: cat.label,
  emoji: cat.emoji,
  count: PROGRAMS.filter(p => p.category === cat.id).length,
  federal: PROGRAMS.filter(p => p.category === cat.id && p.nationwide).length,
  state:   PROGRAMS.filter(p => p.category === cat.id && p.state).length,
}));

/** programs per state (top 5 states only) */
const stateCounts = Object.entries(
  PROGRAMS.reduce<Record<string, number>>((acc, p) => {
    if (p.state) acc[p.state] = (acc[p.state] ?? 0) + 1;
    return acc;
  }, {})
).sort((a, b) => b[1] - a[1]).slice(0, 6);

/** benefit amount parsing — extract first dollar figure from benefit string */
function parseBenefitMax(benefit: string): number | null {
  const m = benefit.match(/\$([0-9,]+)/);
  if (!m) return null;
  return parseInt(m[1].replace(/,/g, ''), 10);
}

const TOP_BENEFITS = [
  { label: 'SSI (Disability)',   amount: 943  },
  { label: 'UI (Avg/week)',       amount: 450  },
  { label: 'SNAP (Family 4)',    amount: 973  },
  { label: 'Medi-Cal / Medicaid',amount: 800  },
  { label: 'Housing Voucher',    amount: 1200 },
  { label: 'TANF (Cash)',        amount: 500  },
  { label: 'WIC',                amount: 100  },
  { label: 'LIHEAP (Energy)',    amount: 400  },
];

// ── tiny pure-SVG bar chart ───────────────────────────────────────────────────

interface BarChartProps {
  data: { label: string; value: number; color: string }[];
  maxValue?: number;
  unit?: string;
  height?: number;
}

function BarChart({ data, maxValue, unit = '', height = 160 }: BarChartProps) {
  const max = maxValue ?? Math.max(...data.map(d => d.value));
  const barW = Math.floor(100 / data.length);
  const pad  = 2;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${data.length * (barW + pad)} ${height + 32}`}
        xmlns="http://www.w3.org/2000/svg"
        className="chart-svg"
        aria-label="Bar chart"
      >
        {data.map((d, i) => {
          const barHeight = max > 0 ? Math.round((d.value / max) * height) : 0;
          const x = i * (barW + pad);
          const y = height - barHeight;
          return (
            <g key={d.label}>
              {/* bar */}
              <rect
                x={x + 2}
                y={y}
                width={barW - 4}
                height={barHeight}
                fill={d.color}
                rx={3}
              />
              {/* value label above bar */}
              <text
                x={x + barW / 2}
                y={y - 3}
                textAnchor="middle"
                fontSize={8}
                fill="#374151"
                fontWeight="600"
              >
                {unit}{d.value.toLocaleString()}
              </text>
              {/* x-axis label */}
              <text
                x={x + barW / 2}
                y={height + 20}
                textAnchor="middle"
                fontSize={7}
                fill="#6b7280"
              >
                {d.label.length > 11 ? d.label.slice(0, 10) + '…' : d.label}
              </text>
            </g>
          );
        })}
        {/* baseline */}
        <line
          x1={0} y1={height}
          x2={data.length * (barW + pad)} y2={height}
          stroke="#e5e7eb" strokeWidth={1}
        />
      </svg>
    </div>
  );
}

// ── horizontal bar (simple %) ─────────────────────────────────────────────────

interface HBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
  unit?: string;
}

function HBar({ label, value, max, color, unit = '' }: HBarProps) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="hbar-row">
      <div className="hbar-label">{label}</div>
      <div className="hbar-track">
        <div className="hbar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="hbar-value">{unit}{value.toLocaleString()}</div>
    </div>
  );
}

// ── donut (SVG) ───────────────────────────────────────────────────────────────

interface DonutProps {
  segments: { label: string; value: number; color: string }[];
  size?: number;
}

function Donut({ segments, size = 120 }: DonutProps) {
  const total  = segments.reduce((s, d) => s + d.value, 0);
  const r      = 42;
  const cx     = size / 2;
  const cy     = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="donut-svg">
      {segments.map(seg => {
        const dash = (seg.value / total) * circumference;
        const gap  = circumference - dash;
        const el = (
          <circle
            key={seg.label}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={16}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        );
        offset += dash;
        return el;
      })}
      {/* centre hole label */}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize={16} fontWeight="700" fill="#1f2328">
        {total}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize={8} fill="#6b7280">
        programs
      </text>
    </svg>
  );
}

// ── stat tile ─────────────────────────────────────────────────────────────────

interface StatTileProps {
  value: string | number;
  label: string;
  sub?: string;
  color: string;
  emoji: string;
}

function StatTile({ value, label, sub, color, emoji }: StatTileProps) {
  return (
    <div className="stat-tile" style={{ borderTopColor: color }}>
      <div className="stat-tile__emoji">{emoji}</div>
      <div className="stat-tile__value" style={{ color }}>{value}</div>
      <div className="stat-tile__label">{label}</div>
      {sub && <div className="stat-tile__sub">{sub}</div>}
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

const PALETTE = [
  '#1a73e8', '#16a34a', '#dc2626', '#d97706',
  '#7c3aed', '#0891b2', '#be185d', '#ea580c',
];

type DashView = 'overview' | 'programs' | 'benefits';

export function Dashboard() {
  const [view, setView] = useState<DashView>('overview');

  const categoryBarData = byCategory.map((c, i) => ({
    label: c.label.split(' ')[0],   // first word only for brevity
    value: c.count,
    color: PALETTE[i % PALETTE.length],
  }));

  const stateBarData = stateCounts.map(([state, count], i) => ({
    label: state,
    value: count,
    color: PALETTE[(i + 2) % PALETTE.length],
  }));

  const benefitBarData = TOP_BENEFITS.map((b, i) => ({
    label: b.label,
    value: b.amount,
    color: PALETTE[i % PALETTE.length],
  }));

  const donutData = byCategory.map((c, i) => ({
    label: c.label,
    value: c.count,
    color: PALETTE[i % PALETTE.length],
  }));

  return (
    <div className="dash">
      {/* sub-nav */}
      <div className="dash-nav">
        {(['overview', 'programs', 'benefits'] as DashView[]).map(v => (
          <button
            key={v}
            className={`dash-nav-btn ${view === v ? 'dash-nav-btn--active' : ''}`}
            onClick={() => setView(v)}
          >
            {v === 'overview' ? '📊 Overview' : v === 'programs' ? '📋 Programs' : '💰 Benefits'}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {view === 'overview' && (
        <div className="dash-section">
          <h2 className="dash-title">Program Overview</h2>

          {/* stat tiles */}
          <div className="stat-row">
            <StatTile value={totalPrograms}  label="Total Programs"       sub="in database"            color="#1a73e8" emoji="📋" />
            <StatTile value={federalCount}   label="Federal Programs"     sub="nationwide availability" color="#16a34a" emoji="🌐" />
            <StatTile value={stateCount}     label="State Programs"       sub="location-specific"      color="#d97706" emoji="📍" />
            <StatTile value={totalResources} label="Community Resources"  sub="organizations & services" color="#7c3aed" emoji="🏘️" />
          </div>

          {/* two-column charts */}
          <div className="dash-cols">
            <div className="dash-card">
              <h3 className="dash-card__title">Programs by Category</h3>
              <BarChart data={categoryBarData} />
              <div className="chart-legend">
                {byCategory.map((c, i) => (
                  <div key={c.id} className="legend-item">
                    <span className="legend-dot" style={{ background: PALETTE[i % PALETTE.length] }} />
                    <span>{c.emoji} {c.label.split(' ')[0]}: <strong>{c.count}</strong></span>
                  </div>
                ))}
              </div>
            </div>

            <div className="dash-card">
              <h3 className="dash-card__title">Distribution by Category</h3>
              <div className="donut-wrap">
                <Donut segments={donutData} size={150} />
              </div>
              <div className="chart-legend">
                {byCategory.map((c, i) => (
                  <div key={c.id} className="legend-item">
                    <span className="legend-dot" style={{ background: PALETTE[i % PALETTE.length] }} />
                    <span>{c.label}: <strong>{Math.round(c.count / totalPrograms * 100)}%</strong></span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* state breakdown */}
          <div className="dash-card">
            <h3 className="dash-card__title">State-Specific Programs (Top 6 States)</h3>
            <BarChart data={stateBarData} height={120} />
          </div>
        </div>
      )}

      {/* ── PROGRAMS ── */}
      {view === 'programs' && (
        <div className="dash-section">
          <h2 className="dash-title">Programs by Category</h2>
          <div className="prog-grid">
            {byCategory.map((cat, i) => (
              <div className="prog-card" key={cat.id} style={{ borderLeftColor: PALETTE[i % PALETTE.length] }}>
                <div className="prog-card__head">
                  <span className="prog-card__emoji">{cat.emoji}</span>
                  <div>
                    <div className="prog-card__label">{cat.label}</div>
                    <div className="prog-card__count">{cat.count} programs</div>
                  </div>
                </div>
                <div className="prog-card__bars">
                  <HBar
                    label="Federal"
                    value={cat.federal}
                    max={cat.count}
                    color={PALETTE[i % PALETTE.length]}
                    unit=""
                  />
                  <HBar
                    label="State"
                    value={cat.state}
                    max={cat.count}
                    color="#9ca3af"
                    unit=""
                  />
                </div>
                <div className="prog-card__list">
                  {PROGRAMS
                    .filter(p => p.category === cat.id)
                    .slice(0, 4)
                    .map(p => (
                      <div key={p.id} className="prog-row">
                        <span className={`prog-row__dot ${p.state ? 'prog-row__dot--state' : 'prog-row__dot--fed'}`} />
                        <span className="prog-row__name">{p.name}</span>
                        {p.state && <span className="prog-row__state">{p.state}</span>}
                      </div>
                    ))
                  }
                  {cat.count > 4 && (
                    <div className="prog-more">+{cat.count - 4} more</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── BENEFITS ── */}
      {view === 'benefits' && (
        <div className="dash-section">
          <h2 className="dash-title">Maximum Benefit Amounts</h2>
          <p className="dash-sub">Approximate monthly maximums per program (USD). Actual amounts vary by household size, state, and income.</p>

          <div className="dash-card">
            <h3 className="dash-card__title">Monthly Benefit Comparison ($)</h3>
            <BarChart data={benefitBarData} height={160} unit="$" />
          </div>

          <div className="dash-card">
            <h3 className="dash-card__title">Benefit Scale</h3>
            <div className="hbar-list">
              {TOP_BENEFITS
                .slice()
                .sort((a, b) => b.amount - a.amount)
                .map((b, i) => (
                  <HBar
                    key={b.label}
                    label={b.label}
                    value={b.amount}
                    max={Math.max(...TOP_BENEFITS.map(x => x.amount))}
                    color={PALETTE[i % PALETTE.length]}
                    unit="$"
                  />
                ))
              }
            </div>
            <p className="dash-note">
              * Housing Voucher amount varies widely by area. UI amount shown is CA EDD max. All figures approximate.
            </p>
          </div>

          <div className="dash-card">
            <h3 className="dash-card__title">Income Eligibility Thresholds (% FPL)</h3>
            <div className="hbar-list">
              {[
                { label: 'ACA Marketplace', pct: 400, color: '#1a73e8' },
                { label: 'ACP (Internet)',  pct: 200, color: '#0891b2' },
                { label: 'Medicaid',        pct: 138, color: '#16a34a' },
                { label: 'SNAP',            pct: 130, color: '#d97706' },
                { label: 'CHIP (avg)',       pct: 250, color: '#7c3aed' },
                { label: 'WIC',             pct: 185, color: '#be185d' },
                { label: 'LIHEAP',          pct: 150, color: '#ea580c' },
                { label: 'Lifeline Phone',  pct: 135, color: '#dc2626' },
              ]
                .sort((a, b) => b.pct - a.pct)
                .map(item => (
                  <HBar
                    key={item.label}
                    label={item.label}
                    value={item.pct}
                    max={400}
                    color={item.color}
                    unit=""
                  />
                ))
              }
            </div>
            <p className="dash-note">
              % FPL = percentage of Federal Poverty Level. Higher % = more people qualify.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
