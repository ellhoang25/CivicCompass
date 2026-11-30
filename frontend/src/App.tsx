import React, { useState } from 'react';
import { ExplorePrograms } from './components/ExplorePrograms';
import { CommunityResources } from './components/CommunityResources';
import { Dashboard } from './components/Dashboard';
import './App.css';

type Tab = 'chat' | 'explore' | 'community' | 'dashboard';

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'chat',      label: 'AI Assistant',        emoji: '💬' },
  { id: 'explore',   label: 'Explore Benefits',    emoji: '🔍' },
  { id: 'community', label: 'Community Resources', emoji: '🏘️' },
  { id: 'dashboard', label: 'Dashboard',           emoji: '📊' },
];

interface Topic {
  id: string;
  emoji: string;
  label: string;
  description: string;
  questions: string[];
}

const TOPICS: Topic[] = [
  {
    id: 'food',
    emoji: '🍽️',
    label: 'Food Assistance (SNAP)',
    description: 'Monthly food benefits for low-income households',
    questions: [
      'Am I eligible for SNAP / food stamps?',
      'How much in SNAP benefits can I get?',
      'What documents do I need to apply for SNAP?',
      'How do I apply for food assistance?',
    ],
  },
  {
    id: 'unemployment',
    emoji: '💼',
    label: 'Unemployment Insurance',
    description: 'Temporary income support after job loss',
    questions: [
      'I lost my job. Can I get unemployment benefits?',
      'How long do unemployment benefits last?',
      'I quit my job — am I still eligible for UI?',
      'How do I file for unemployment?',
    ],
  },
  {
    id: 'housing',
    emoji: '🏠',
    label: 'Housing Assistance',
    description: 'Section 8 vouchers, rental help, and affordable housing',
    questions: [
      'How do I apply for Section 8 / housing vouchers?',
      'Am I eligible for housing assistance?',
      'I need emergency rental help. What can I do?',
      'What is the income limit for housing assistance?',
    ],
  },
  {
    id: 'health',
    emoji: '🏥',
    label: 'Healthcare (Medicaid / CHIP)',
    description: 'Free or low-cost health coverage',
    questions: [
      'Do I qualify for Medicaid?',
      'Can my children get free health coverage (CHIP)?',
      'How do I apply for Medicaid?',
      'What does Medicaid cover?',
    ],
  },
  {
    id: 'wic',
    emoji: '🤱',
    label: 'WIC — Women, Infants & Children',
    description: 'Nutrition support for pregnant women and young children',
    questions: [
      'I am pregnant and low-income. What benefits are available?',
      'What does WIC provide?',
      'How do I qualify for WIC?',
      'How do I find my local WIC office?',
    ],
  },
  {
    id: 'veterans',
    emoji: '🎖️',
    label: 'Veterans Benefits',
    description: 'VA health care, disability, education, and home loans',
    questions: [
      'What VA benefits am I eligible for?',
      'How do I apply for VA disability compensation?',
      'What is the GI Bill and how do I use it?',
      'How do I enroll in VA health care?',
    ],
  },
  {
    id: 'utility',
    emoji: '⚡',
    label: 'Utility & Energy Assistance',
    description: 'Help paying heating, cooling, and internet bills',
    questions: [
      'How do I get help paying my energy bill?',
      'What is LIHEAP and do I qualify?',
      'Is there assistance for internet and phone costs?',
      'How do I apply for utility assistance?',
    ],
  },
  {
    id: 'other',
    emoji: '❓',
    label: 'Other / General Question',
    description: 'Ask anything about government benefits and welfare programs',
    questions: [],
  },
];

const INFO: Record<string, { title: string; body: string; link: string; linkLabel: string }> = {
  food: {
    title: 'SNAP — Supplemental Nutrition Assistance Program',
    body: `SNAP provides monthly electronic benefits (EBT card) to buy groceries at authorized stores.

**Who qualifies?** Households with gross income at or below 130% of the Federal Poverty Level (FPL). Most households with an elderly or disabled member may qualify even if slightly over the limit.

**How much?** Up to $291/month for 1 person, up to $973/month for a family of 4 (2024 rates). Exact amount depends on income and expenses.

**How to apply:** Contact your state's SNAP office, apply online at your state benefits portal, or call 1-800-221-5689. You'll need proof of identity, residence, income, and expenses.`,
    link: 'https://www.fns.usda.gov/snap/apply',
    linkLabel: 'Apply for SNAP',
  },
  unemployment: {
    title: 'Unemployment Insurance (UI)',
    body: `UI provides temporary weekly payments when you lose your job through no fault of your own (layoff, company closure, etc.).

**Who qualifies?** You must have worked for a sufficient period in the past 18 months, be actively looking for work, and have lost your job involuntarily. Quitting usually disqualifies you unless there was "good cause."

**How much?** On average $400–$500/week (varies widely by state and prior wages), for up to 26 weeks.

**How to apply:** File with your state's Department of Labor as soon as possible after job loss — waiting delays your first payment. Find your state office at careeronestop.org.`,
    link: 'https://www.careeronestop.org/LocalHelp/UnemploymentBenefits/find-unemployment-benefits.aspx',
    linkLabel: 'Find your state UI office',
  },
  housing: {
    title: 'Housing Choice Voucher (Section 8) & Rental Assistance',
    body: `Section 8 vouchers let you rent a private apartment and the government pays the portion above 30% of your income.

**Who qualifies?** Households with income at or below 50% of the Area Median Income (AMI). Priority is given to those below 30% AMI (very low income, elderly, disabled).

**Waitlists:** Most areas have long waitlists (months to years). Apply at your local Public Housing Authority (PHA) as soon as possible.

**Emergency rental help:** If you are facing eviction or utility shut-off, contact 2-1-1 (dial 2-1-1) or visit 211.org for immediate local assistance.`,
    link: 'https://www.hud.gov/topics/housing_choice_voucher_program_section_8',
    linkLabel: 'Find your local Housing Authority',
  },
  health: {
    title: 'Medicaid & CHIP — Free or Low-Cost Health Coverage',
    body: `**Medicaid** covers adults, children, pregnant women, elderly, and people with disabilities with low income.
- In states that expanded Medicaid: income at or below 138% FPL.
- In non-expansion states: limits vary — children and pregnant women typically qualify at higher income levels.

**CHIP** covers uninsured children in families that earn too much for Medicaid but can't afford private insurance (typically up to 200–300% FPL depending on the state).

**How to apply:** Visit healthcare.gov, your state's Medicaid portal, or call 1-800-318-2596. You can apply any time — there is no open enrollment period for Medicaid/CHIP.`,
    link: 'https://www.healthcare.gov/medicaid-chip/getting-medicaid-chip/',
    linkLabel: 'Apply for Medicaid / CHIP',
  },
  wic: {
    title: 'WIC — Women, Infants & Children',
    body: `WIC provides monthly food benefits, nutrition education, and healthcare referrals for:
- Pregnant women
- New mothers (up to 6 months postpartum, or 12 months if breastfeeding)
- Infants (up to age 1)
- Children aged 1–5

**Income limit:** At or below 185% of the Federal Poverty Level. If you already receive Medicaid, SNAP, or TANF, you are automatically income-eligible.

**Benefits include:** An EBT card for specific healthy foods ($50–100/month value), nutrition counseling, and referrals to healthcare.

**How to apply:** Find your local WIC office at fns.usda.gov/wic or call 1-800-942-3678.`,
    link: 'https://www.fns.usda.gov/wic/wic-how-apply',
    linkLabel: 'Find a WIC office',
  },
  veterans: {
    title: 'Veterans Benefits (VA)',
    body: `Veterans may be eligible for a range of VA benefits:

**VA Health Care** — Free or low-cost medical care at VA facilities. Generally requires 2+ years of active service and an other-than-dishonorable discharge.

**Disability Compensation** — Monthly tax-free payments for service-connected injuries/conditions. Rates range from ~$170/month (10%) to ~$3,737/month (100%).

**GI Bill** — Up to 36 months of college or vocational training coverage, plus a monthly housing allowance.

**VA Home Loan** — No down payment required for eligible veterans purchasing a primary residence.

**How to apply:** Visit va.gov or call 1-800-827-1000. Have your DD-214 discharge papers ready.`,
    link: 'https://www.va.gov/decision-reviews/',
    linkLabel: 'Apply at VA.gov',
  },
  utility: {
    title: 'Utility & Energy Assistance (LIHEAP / Lifeline)',
    body: `**LIHEAP** (Low Income Home Energy Assistance Program) helps pay heating and cooling bills.
- Income limit: at or below 150% FPL or 60% of state median income.
- Apply through your state's social services agency or dial 2-1-1.
- Phone: 1-866-674-6327

**Lifeline** (FCC) gives a $9.25/month discount on phone or internet service.
- Eligible if income ≤ 135% FPL or you receive SNAP, Medicaid, SSI, or similar.
- Apply at lifelinesupport.org.

**FindHelp.org** — Enter your ZIP code at findhelp.org for local utility assistance programs not listed here.`,
    link: 'https://www.acf.hhs.gov/ocs/low-income-home-energy-assistance-program-liheap',
    linkLabel: 'Apply for LIHEAP',
  },
  other: {
    title: 'General Benefits Information',
    body: `Here are the best starting points for any government benefits question:

**Benefits.gov** — The official U.S. government benefits portal. Answer a short questionnaire to find programs you may qualify for.

**2-1-1** — Dial 2-1-1 from any phone (free, confidential, 24/7) to speak with a local specialist who can connect you with food, housing, healthcare, and emergency assistance in your area.

**USA.gov/benefits** — Overview of all major federal assistance programs with links to apply.

**FindHelp.org** — Search by ZIP code to find nonprofit and government services near you.`,
    link: 'https://www.benefits.gov/',
    linkLabel: 'Visit Benefits.gov',
  },
};

function AssistantTab() {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submittedQuestion, setSubmittedQuestion] = useState('');

  const info = selectedTopic ? INFO[selectedTopic] : null;

  const handleSelectTopic = (id: string) => {
    setSelectedTopic(id);
    setQuestion('');
    setSubmitted(false);
    setSubmittedQuestion('');
  };

  const handleQuickQuestion = (q: string) => {
    setQuestion(q);
  };

  const handleSubmit = () => {
    const text = question.trim();
    if (!text || !selectedTopic) return;
    setSubmittedQuestion(text);
    setSubmitted(true);
  };

  const handleBack = () => {
    setSelectedTopic(null);
    setQuestion('');
    setSubmitted(false);
    setSubmittedQuestion('');
  };

  if (submitted && info) {
    return (
      <div className="assist-answer">
        <button className="assist-back-btn" onClick={handleBack}>← Back to topics</button>
        <div className="assist-answer__q">
          <span className="assist-answer__q-label">Your question</span>
          <p>{submittedQuestion}</p>
        </div>
        <div className="assist-answer__card">
          <h2 className="assist-answer__title">{info.title}</h2>
          <div className="assist-answer__body">
            {info.body.split('\n').map((line, i) => {
              if (!line.trim()) return <br key={i} />;
              // Bold **text**
              const parts = line.split(/(\*\*[^*]+\*\*)/g);
              return (
                <p key={i}>
                  {parts.map((part, j) =>
                    part.startsWith('**') && part.endsWith('**')
                      ? <strong key={j}>{part.slice(2, -2)}</strong>
                      : part
                  )}
                </p>
              );
            })}
          </div>
          <a
            href={info.link}
            target="_blank"
            rel="noopener noreferrer"
            className="assist-answer__link"
          >
            {info.linkLabel} →
          </a>
        </div>
        <div className="assist-answer__footer">
          <p className="assist-disclaimer">
            This information is for guidance only and not legal advice. For official eligibility determinations, contact your local agency or call 2-1-1.
          </p>
          <button className="assist-new-btn" onClick={handleBack}>Ask another question</button>
        </div>
      </div>
    );
  }

  if (selectedTopic && info) {
    const topic = TOPICS.find((t) => t.id === selectedTopic)!;
    return (
      <div className="assist-topic">
        <button className="assist-back-btn" onClick={handleBack}>← Back to topics</button>
        <div className="assist-topic__header">
          <span className="assist-topic__emoji">{topic.emoji}</span>
          <div>
            <h2 className="assist-topic__title">{topic.label}</h2>
            <p className="assist-topic__desc">{topic.description}</p>
          </div>
        </div>

        {topic.questions.length > 0 && (
          <div className="assist-topic__quick">
            <p className="assist-topic__quick-label">Common questions — tap to use:</p>
            <div className="assist-quick-list">
              {topic.questions.map((q) => (
                <button
                  key={q}
                  className={`assist-quick-btn ${question === q ? 'assist-quick-btn--selected' : ''}`}
                  onClick={() => handleQuickQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="assist-input-section">
          <label className="assist-input-label" htmlFor="assist-input">
            Or type your own question:
          </label>
          <textarea
            id="assist-input"
            className="assist-textarea"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask anything about ${topic.label}…`}
            rows={3}
          />
          <button
            className="assist-submit-btn"
            onClick={handleSubmit}
            disabled={!question.trim()}
          >
            Get Information →
          </button>
        </div>
      </div>
    );
  }

  // Topic selection screen
  return (
    <div className="assist-home">
      <div className="assist-home__hero">
        <div className="assist-home__icon">🏛️</div>
        <h2 className="assist-home__title">What can I help you with?</h2>
        <p className="assist-home__sub">
          Select a topic to get started, then ask your question.
        </p>
      </div>
      <div className="assist-topic-grid">
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            className="assist-topic-card"
            onClick={() => handleSelectTopic(topic.id)}
          >
            <span className="assist-topic-card__emoji">{topic.emoji}</span>
            <div className="assist-topic-card__text">
              <span className="assist-topic-card__label">{topic.label}</span>
              <span className="assist-topic-card__desc">{topic.description}</span>
            </div>
            <span className="assist-topic-card__arrow">›</span>
          </button>
        ))}
      </div>
      <p className="assist-home__tip">
        💡 Tip: Use the <strong>Explore Benefits</strong> tab to browse all programs, or <strong>Community Resources</strong> to find local help near you.
      </p>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__brand">
            <span className="app-header__icon">🏛️</span>
            <div>
              <h1 className="app-header__title">Smart Citizen Service Agent</h1>
              <p className="app-header__subtitle">Benefits &amp; Welfare Assistance</p>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <nav className="tab-nav" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'tab-btn--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-btn__emoji">{tab.emoji}</span>
              <span className="tab-btn__label">{tab.label}</span>
            </button>
          ))}
        </nav>
      </header>

      {/* Tab panels */}
      {activeTab === 'chat' && (
        <main className="tab-panel tab-panel--scroll">
          <AssistantTab />
        </main>
      )}

      {activeTab === 'explore' && (
        <main className="tab-panel tab-panel--scroll">
          <ExplorePrograms />
        </main>
      )}

      {activeTab === 'community' && (
        <main className="tab-panel tab-panel--scroll">
          <CommunityResources />
        </main>
      )}

      {activeTab === 'dashboard' && (
        <main className="tab-panel tab-panel--scroll">
          <Dashboard />
        </main>
      )}
    </div>
  );
}

export default App;
