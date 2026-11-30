export interface CommunityResource {
  id: string;
  name: string;
  category: ResourceCategory;
  description: string;
  services: string[];
  phone?: string;
  website?: string;
  hours?: string;
  /** true = available in every state; false = location-specific */
  nationwide: boolean;
  /** Two-letter state code, e.g. 'CA'. Only set for location-specific resources. */
  state?: string;
  /** City name, e.g. 'Los Angeles'. Only set for location-specific resources. */
  city?: string;
  /** 5-digit ZIP code. Only set for location-specific resources. */
  zipCode?: string;
}

export type ResourceCategory =
  | 'food_bank'
  | 'shelter'
  | 'clinic'
  | 'job_training'
  | 'emergency';

export interface NewsItem {
  id: string;
  date: string;
  title: string;
  summary: string;
  category: 'new_program' | 'eligibility_change' | 'announcement';
  source: string;
  url: string;
}

export const RESOURCE_CATEGORIES: { id: ResourceCategory; label: string; emoji: string }[] = [
  { id: 'food_bank',    label: 'Food Banks & Pantries',   emoji: '🥫' },
  { id: 'shelter',      label: 'Homeless Shelters',        emoji: '🏘️' },
  { id: 'clinic',       label: 'Community Clinics',        emoji: '🩺' },
  { id: 'job_training', label: 'Job Training Centers',     emoji: '🎓' },
  { id: 'emergency',    label: 'Emergency Assistance',     emoji: '🆘' },
];

export const RESOURCES: CommunityResource[] = [
  // ── Food Banks ────────────────────────────────────────────────
  {
    id: 'feeding-america',
    name: 'Feeding America',
    category: 'food_bank',
    description: 'The nation\'s largest hunger-relief organization with a network of 200+ food banks.',
    services: ['Free groceries', 'Food pantry referrals', 'SNAP enrollment help', 'Meal programs'],
    phone: '1-800-771-2303',
    website: 'https://www.feedingamerica.org/find-your-local-foodbank',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'foodpantries',
    name: 'FoodPantries.org',
    category: 'food_bank',
    description: 'Directory of local food pantries, soup kitchens, and food banks searchable by ZIP code.',
    services: ['Food pantry locator', 'Soup kitchens', 'Free meals', 'Food boxes'],
    website: 'https://www.foodpantries.org/',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'usda-nutrition',
    name: 'USDA Food & Nutrition Services',
    category: 'food_bank',
    description: 'Federal portal for all federal nutrition assistance programs and local resource finder.',
    services: ['SNAP', 'WIC', 'School meals', 'TEFAP food boxes', 'Community meals'],
    phone: '1-800-221-5689',
    website: 'https://www.fns.usda.gov/',
    nationwide: true,
  },

  // ── Homeless Shelters ─────────────────────────────────────────
  {
    id: 'national-shelter',
    name: 'National Shelter Directory (HUD)',
    category: 'shelter',
    description: 'HUD-maintained directory of emergency and transitional housing shelters across the U.S.',
    services: ['Emergency shelter', 'Transitional housing', 'Permanent supportive housing', 'Domestic violence shelter'],
    phone: '1-800-569-4287',
    website: 'https://www.hud.gov/topics/homelessness',
    hours: '24/7 emergency line',
    nationwide: true,
  },
  {
    id: '211',
    name: '211 Helpline',
    category: 'shelter',
    description: 'Dial 2-1-1 for immediate referrals to local shelters, food, and crisis services.',
    services: ['Shelter referrals', 'Crisis intervention', 'Food assistance', 'Utility help', 'Mental health'],
    phone: '211',
    website: 'https://www.211.org/',
    hours: '24/7',
    nationwide: true,
  },
  {
    id: 'salvation-army',
    name: 'Salvation Army',
    category: 'shelter',
    description: 'Emergency shelter, disaster relief, and social services at 7,600+ locations nationwide.',
    services: ['Emergency shelter', 'Disaster relief', 'Food pantry', 'Utility assistance', 'Toy drives'],
    phone: '1-800-725-2769',
    website: 'https://www.salvationarmyusa.org/usn/shelter/',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'ncadv',
    name: 'National DV Hotline',
    category: 'shelter',
    description: '24/7 hotline and shelter referrals for survivors of domestic violence.',
    services: ['Crisis support', 'Safety planning', 'Shelter referrals', 'Legal advocacy'],
    phone: '1-800-799-7233',
    website: 'https://www.thehotline.org/',
    hours: '24/7',
    nationwide: true,
  },

  // ── Community Clinics ─────────────────────────────────────────
  {
    id: 'fqhc',
    name: 'Federally Qualified Health Centers (FQHC)',
    category: 'clinic',
    description: 'Community health centers providing primary care on a sliding-fee scale regardless of ability to pay.',
    services: ['Primary care', 'Dental care', 'Mental health', 'Prescriptions', 'Prenatal care'],
    phone: '1-877-464-4772',
    website: 'https://findahealthcenter.hrsa.gov/',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'free-clinics',
    name: 'National Association of Free & Charitable Clinics',
    category: 'clinic',
    description: 'Network of 1,400+ free and charitable clinics providing medical, dental, and mental health care.',
    services: ['Free medical care', 'Dental care', 'Vision care', 'Mental health', 'Prescriptions'],
    website: 'https://www.nafcclinics.org/find-a-clinic',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'pp',
    name: 'Planned Parenthood',
    category: 'clinic',
    description: 'Reproductive health care on a sliding-fee scale including contraception, STI testing, and cancer screenings.',
    services: ['Family planning', 'STI testing', 'Cancer screenings', 'Prenatal care', 'Gender-affirming care'],
    phone: '1-800-230-7526',
    website: 'https://www.plannedparenthood.org/health-center',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'mental-health',
    name: 'SAMHSA National Helpline',
    category: 'clinic',
    description: 'Free, confidential 24/7 referral and information service for mental health and substance use.',
    services: ['Mental health referrals', 'Substance use treatment', 'Crisis support', 'Local provider finder'],
    phone: '1-800-662-4357',
    website: 'https://www.samhsa.gov/find-help/national-helpline',
    hours: '24/7, free, confidential',
    nationwide: true,
  },

  // ── Job Training ──────────────────────────────────────────────
  {
    id: 'american-job-centers',
    name: 'American Job Centers',
    category: 'job_training',
    description: 'Federal network of career centers offering free job search, training, and employment services.',
    services: ['Resume help', 'Job search assistance', 'Skills training', 'Career counseling', 'Unemployment filing'],
    phone: '1-877-872-5627',
    website: 'https://www.careeronestop.org/LocalHelp/american-job-centers.aspx',
    hours: 'Mon–Fri business hours',
    nationwide: true,
  },
  {
    id: 'goodwill',
    name: 'Goodwill Industries',
    category: 'job_training',
    description: 'Job placement and vocational training programs for people with barriers to employment.',
    services: ['Job training', 'Resume workshops', 'Interview prep', 'Placement services', 'GED support'],
    phone: '1-800-664-6577',
    website: 'https://www.goodwill.org/jobs-training/find-a-job/',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'apprenticeship',
    name: 'DOL Apprenticeship Finder',
    category: 'job_training',
    description: 'Paid apprenticeship programs in skilled trades, tech, healthcare, and more.',
    services: ['Paid on-the-job training', 'Classroom instruction', 'Nationally recognized credentials', 'No college debt'],
    phone: '1-877-872-5627',
    website: 'https://www.apprenticeship.gov/apprenticeship-finder',
    hours: 'Mon–Fri business hours',
    nationwide: true,
  },
  {
    id: 'urban-league',
    name: 'National Urban League',
    category: 'job_training',
    description: 'Economic empowerment and civil rights organization with workforce development programs.',
    services: ['Job training', 'Entrepreneurship support', 'Financial literacy', 'Housing counseling'],
    phone: '1-212-558-5300',
    website: 'https://nul.org/affiliates',
    hours: 'Varies by location',
    nationwide: true,
  },

  // ── Emergency Assistance ──────────────────────────────────────
  {
    id: 'fema',
    name: 'FEMA Disaster Assistance',
    category: 'emergency',
    description: 'Federal emergency financial assistance for survivors of presidentially-declared disasters.',
    services: ['Temporary housing', 'Home repair grants', 'Medical/dental', 'Disaster unemployment', 'Crisis counseling'],
    phone: '1-800-621-3362',
    website: 'https://www.disasterassistance.gov/',
    hours: '7am–11pm ET daily',
    nationwide: true,
  },
  {
    id: 'st-vincent',
    name: 'Society of St. Vincent de Paul',
    category: 'emergency',
    description: 'Catholic charitable organization providing emergency financial assistance, food, and shelter.',
    services: ['Utility assistance', 'Rent/mortgage help', 'Food pantry', 'Clothing', 'Furniture'],
    phone: '1-314-576-3993',
    website: 'https://www.svdpusa.org/Find-Help',
    hours: 'Varies by location',
    nationwide: true,
  },
  {
    id: 'caa',
    name: 'Community Action Agencies',
    category: 'emergency',
    description: 'Local nonprofits providing comprehensive poverty-relief services including emergency aid.',
    services: ['Emergency cash assistance', 'Utility help', 'Food pantry', 'Housing', 'Head Start'],
    website: 'https://communityactionpartnership.com/find-a-cap/',
    hours: 'Varies by location',
    nationwide: true,
  },
];

export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'snap-2024-update',
    date: 'October 2024',
    title: 'SNAP 2024 Cost-of-Living Adjustments Take Effect',
    summary: 'The USDA updated SNAP maximum allotments for FY 2024, with benefit levels rising 3% on average to reflect food cost inflation.',
    category: 'eligibility_change',
    source: 'USDA Food & Nutrition Service',
    url: 'https://www.fns.usda.gov/snap/cost-living-adjustment-2024',
  },
  {
    id: 'medicaid-unwinding',
    date: 'April 2024',
    title: 'Medicaid Unwinding: Renew Your Coverage Now',
    summary: 'States are reviewing eligibility for all Medicaid enrollees after the COVID-era continuous enrollment ended. Check your mail and renew to avoid losing coverage.',
    category: 'announcement',
    source: 'CMS.gov',
    url: 'https://www.cms.gov/medicaid-chip-unwinding',
  },
  {
    id: 'lifeline-changes',
    date: 'December 2023',
    title: 'Affordable Connectivity Program Faces Funding Shortfall',
    summary: 'The ACP internet subsidy program ended in June 2024 due to depleted funding. Consumers enrolled in Lifeline may still receive phone/internet discounts.',
    category: 'eligibility_change',
    source: 'FCC',
    url: 'https://www.fcc.gov/acp',
  },
  {
    id: 'fpl-2024',
    date: 'January 2024',
    title: '2024 Federal Poverty Level Guidelines Published',
    summary: 'HHS released updated FPL guidelines for 2024. The poverty level for a single person rose to $15,060/year, affecting eligibility for SNAP, Medicaid, CHIP, and more.',
    category: 'eligibility_change',
    source: 'HHS',
    url: 'https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines',
  },
  {
    id: 'va-pact',
    date: 'August 2023',
    title: 'PACT Act Expands VA Benefits for Toxic-Exposed Veterans',
    summary: 'The PACT Act is the most significant expansion of VA benefits in decades, adding new presumptive conditions for veterans exposed to burn pits, Agent Orange, and radiation.',
    category: 'new_program',
    source: 'U.S. Department of Veterans Affairs',
    url: 'https://www.va.gov/resources/the-pact-act-and-your-va-benefits/',
  },
  {
    id: 'head-start-expansion',
    date: 'September 2024',
    title: 'Head Start Programs Expand Slots Nationwide',
    summary: 'HHS announced funding to expand Head Start enrollment capacity, adding thousands of new slots for children from low-income families.',
    category: 'new_program',
    source: 'HHS Office of Head Start',
    url: 'https://www.acf.hhs.gov/ohs',
  },
  {
    id: 'student-loan',
    date: 'October 2024',
    title: 'SAVE Plan: New Income-Driven Student Loan Repayment',
    summary: 'The SAVE plan provides the lowest monthly payments of any income-driven repayment plan. Borrowers with low incomes may qualify for $0/month payments.',
    category: 'new_program',
    source: 'Federal Student Aid',
    url: 'https://studentaid.gov/announcements-events/save-plan',
  },
  {
    id: 'wic-benefit',
    date: 'May 2024',
    title: 'WIC Cash Value Benefit Increase for Fruits & Vegetables',
    summary: 'USDA permanently increased the WIC cash value benefit for fruits and vegetables: $26/month for children, $47/month for pregnant and postpartum women.',
    category: 'eligibility_change',
    source: 'USDA Food & Nutrition Service',
    url: 'https://www.fns.usda.gov/wic',
  },
];
