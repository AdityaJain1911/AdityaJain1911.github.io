// All content on the page. Every fact comes from the main portfolio (case log) and the CVs.
//
// The wording was lifted verbatim from the original single-file page. Keep figures exact.
//
// - Fields typed `Html` hold trusted, hand-written inline markup (<b>, <a>, entities).
//   Render them with <RichText>; everything else is plain text.
// - Copy that depends on the role is keyed by `Role`, or read through stopsFor(),
//   historyFor(), paaFor() and cvsFor() below.
// - Links that start with ../../ point at the main site, outside this app's basePath.
//   Use a plain <a> for them, never next/link.

export type Role = 'people-ops' | 'chief-of-staff';
export type ByRole<T> = Readonly<Record<Role, T>>;
export type Html = string;
/** [value, label] */
export type Stat = readonly [string, string];
/** [href, label] */
export type Proof = readonly [string, string];
/** What a letter, number or search suggestion opens. */
export type Action =
  | { letter: number }
  | { stop: number; proj?: ProjectId }
  | { overview: true }
  | { drive: true }
  | { game: true };

export const ROLES: readonly Role[] = ['people-ops', 'chief-of-staff'];
export const DEFAULT_ROLE: Role = 'people-ops';

/* ---------- links ---------- */

export const LINKS = {
  book: 'https://calendar.app.google/HAD9A9zRqpmHirF78',
  email: 'mailto:aditya.jain2027@mastersunion.org',
  linkedin: 'https://www.linkedin.com/in/aditya-jain-6394b4210',
  portfolio: 'https://adityajain1911.github.io/?quick',
  headshot: '../../aditya-headshot.jpg',
} as const;

/** This page's public address for each pitch; fo/ has its own link preview */
export const LIVE_URL: ByRole<string> = {
  'people-ops': 'https://adityajain1911.github.io/for/google/',
  'chief-of-staff': 'https://adityajain1911.github.io/for/google/fo/',
};

export const caseUrl = (slug: string) => '../../#case/' + slug;
export const logUrl = (slug: string) => '../../#log-' + slug;

export interface Cv {
  href: string;
  /** Knowledge panel and map card label */
  label: string;
  /** Overview button label */
  buttonLabel: string;
  /** Dock button label, where space is tight */
  shortLabel: string;
}

export const CV: ByRole<Cv> = {
  'people-ops': {
    href: '../../files/Aditya_Jain_CV_HR_Org_Strategy.pdf',
    label: 'People & HR',
    buttonLabel: 'People & HR CV',
    shortLabel: 'People & HR CV',
  },
  'chief-of-staff': {
    href: '../../files/Aditya_Jain_CV_Founders_Office.pdf',
    label: 'Programs & Founder’s Office',
    buttonLabel: 'Programs & Founder’s Office CV',
    shortLabel: 'Founder’s Office CV',
  },
};

/* ---------- copy that changes with the role ---------- */

export interface RoleCopy {
  name: string;
  shortName: string;
  /** "looking for …" in the Doodle caption */
  lookingFor: string;
  /** "Yes, for …" in the 30-second answer */
  yesFor: string;
  /** The last stop on the map */
  nextStop: { role: string; did: Html };
  /** The answer to "should google hire aditya jain?" */
  topAnswer: Html;
  /** The one result on the first screen, and the card behind it */
  outcome: { text: Html; action: Action };
}

export const ROLE_COPY: ByRole<RoleCopy> = {
  'people-ops': {
    name: 'People Operations',
    shortName: 'People Ops',
    lookingFor: 'a People Operations role',
    yesFor: 'People Operations',
    nextStop: {
      role: 'People Operations',
      did: 'This one isn’t on his CV yet. It’s the stop Aditya is driving toward: a <b>People Operations</b> role, here in Gurugram. When it’s real, he’ll add it to the map. Until then the road runs out here, so if you can help build it, book 15 minutes.',
    },
    topAnswer:
      '<b>Yes, for People Operations.</b>He turned survey answers from 600+ employees (about 70% of those asked) into a policy change, analysed ~100 exit interviews for why people leave, and managed records for ~10 beneficiaries a day at an NGO.',
    outcome: {
      text: 'At Lumax, <b>600+ employees</b> answered his survey, and HR moved from annual to <b>half-yearly reviews</b>.',
      action: { letter: 0 },
    },
  },
  'chief-of-staff': {
    name: 'Programs & Chief of Staff',
    shortName: 'Programs & CoS',
    lookingFor: 'a Programs & Chief of Staff role',
    yesFor: 'Programs & Chief of Staff roles',
    nextStop: {
      role: 'Programs & Chief of Staff',
      did: 'This one isn’t on his CV yet. It’s the stop Aditya is driving toward: a <b>Programs &amp; Chief of Staff</b> role, here in Gurugram. When it’s real, he’ll add it to the map. Until then the road runs out here, so if you can help build it, book 15 minutes.',
    },
    topAnswer:
      '<b>Yes, for Programs &amp; Chief of Staff roles.</b>He built a 30+ broker network from cold outreach, ran three tournaments for 300+ players within budget, and launched a live product on his own.',
    outcome: {
      text: 'At Fusion Floors, he built a <b>30+ broker network</b> from zero, driving <b>20–25 buyer visits a week</b>.',
      action: { letter: 1 },
    },
  },
};

/* ---------- 1. the Doodle ---------- */

export const HERO = {
  disclaimer: 'An independent concept by Aditya Jain, not affiliated with Google.',
  greeting: 'Hello, Google.',
  title: 'Aditya Jain, PGP in HR & Organisation Strategy at Masters’ Union, class of 2027',
  dictionary: { word: 'Ā·di·tya', kind: 'n., Sanskrit', meaning: 'A name for the sun.' },
  /** Followed by ROLE_COPY[role].lookingFor and a full stop */
  caption: 'Today’s Doodle is Aditya Jain, PGP class of 2027, looking for',
  captionHint: 'Each letter is made of his work: tap one to open it.',
  offeredIn: 'Aditya offered in:',
} as const;

export interface Letter {
  tip: string;
  sub: string;
  stop: number;
  proj?: ProjectId;
}

/** Which letter of "Aditya" leads where */
export const LETTERS: readonly Letter[] = [
  { tip: 'A · Lumax', sub: '600+ voices, a ~70% response rate', stop: 3 },
  { tip: 'd · Fusion Floors', sub: '30+ brokers, from zero', stop: 4 },
  { tip: 'i · CaseForge', sub: 'a real clock for case interviews', stop: 5, proj: 'caseforge' },
  {
    tip: 't · Connecting Threads',
    sub: 'circles of 5 to 6, for 8 weeks',
    stop: 5,
    proj: 'threads',
  },
  { tip: 'y · goSTOPS', sub: 'filling beds in the rain', stop: 5, proj: 'gostops' },
  { tip: 'a · ahead', sub: 'the stop he hopes for', stop: 6 },
];
export const LETTER_COLORS = [
  '#4285F4',
  '#EA4335',
  '#FBBC05',
  '#4285F4',
  '#34A853',
  '#EA4335',
] as const;

export interface SearchSuggestion {
  q: string;
  action: Action;
  words: string;
}

const WRITTEN_SUGGESTIONS: readonly SearchSuggestion[] = [
  {
    q: 'why should google hire aditya jain',
    action: { overview: true },
    words: 'people operations program management chief of staff hire contact overview',
  },
  {
    q: 'hr project: 600+ survey responses',
    action: { letter: 0 },
    words: 'hr survey lumax performance employees reviews exit interviews people',
  },
  {
    q: 'how he built a broker network from zero',
    action: { letter: 1 },
    words: 'brokers real estate fusion floors sales operations vendors',
  },
  {
    q: 'a live product he built: caseforge',
    action: { letter: 2 },
    words: 'product caseforge case interview simulator founder live',
  },
  {
    q: 'fixing loneliness in a new city',
    action: { letter: 3 },
    words: 'connecting threads loneliness circles community product team',
  },
  {
    q: 'filling hostel beds in the monsoon',
    action: { letter: 4 },
    words: 'gostops monsoon rain demand hostel marketing strategy',
  },
  {
    q: 'running fifa cups for 300+ players',
    action: { stop: 1 },
    words: 'ataraxia fifa esports tournaments events volunteers leadership',
  },
  {
    q: 'ngo internship: ~10 people helped a day',
    action: { stop: 2 },
    words: 'agrasar ngo non-profit project manager welfare',
  },
  {
    q: 'psychology research with 150+ participants',
    action: { stop: 0 },
    words: 'christ university psychology research degree ba',
  },
  {
    q: 'take the drive through his career',
    action: { drive: true },
    words: 'map drive journey career timeline',
  },
  {
    q: 'play the no internet game',
    action: { game: true },
    words: 'game offline play dino runner',
  },
];
/** Questions the empty search box types by itself */
export const TYPED_QUERIES = [
  'why should google hire aditya jain',
  'hr project: 600+ survey responses',
  'how he built a broker network from zero',
  'a live product he built: caseforge',
  'filling hostel beds in the monsoon',
] as const;

export interface Reason {
  title: string;
  body: Html;
  sources: readonly (readonly [string, string])[];
}

/** The 30-second answer: three reasons for each pitch, each source is [label, href] */
export const REASONS: ByRole<readonly Reason[]> = {
  'people-ops': [
    {
      title: 'Understands people',
      body: 'Trained in psychology. Ran a survey at Lumax that 600+ employees answered (about 70% of those asked), and HR moved to half-yearly reviews. Also analysed ~100 exit interviews for why people leave.',
      sources: [
        ['CHRIST', logUrl('ba')],
        ['Lumax', logUrl('lumax')],
      ],
    },
    {
      title: 'Works on the ground',
      body: 'Handled ~10 beneficiary cases a day at Agrasar Foundation, from documents to banking and welfare schemes. Supervised 6 volunteers across three tournaments for 300+ players.',
      sources: [
        ['Agrasar', logUrl('agrasar')],
        ['Ataraxia', logUrl('ataraxia')],
      ],
    },
    {
      title: 'Structures ambiguity',
      body: 'Five cases in 2026, from diagnosing a hostel chain’s monsoon slump to shipping a live product, and now specialising in HR &amp; Organisation Strategy.',
      sources: [
        ['goSTOPS', caseUrl('gostops-jas-demand-engine')],
        ['CaseForge', caseUrl('caseforge')],
      ],
    },
  ],
  'chief-of-staff': [
    {
      title: 'Structures ambiguity',
      body: 'Five cases in 2026, from diagnosing a hostel chain’s monsoon slump to shipping a live product.',
      sources: [
        ['goSTOPS', caseUrl('gostops-jas-demand-engine')],
        ['Startup Success', caseUrl('startup-success-myth-vs-reality')],
      ],
    },
    {
      title: 'Builds and ships',
      body: 'Founded CaseForge, a live case-interview simulator. Led a 6-person team to an 8-screen prototype. Won a startup weekend with his team in 24 hours.',
      sources: [
        ['CaseForge', caseUrl('caseforge')],
        ['Connecting Threads', caseUrl('connecting-threads')],
        ['Startup Weekend', logUrl('aurum')],
      ],
    },
    {
      title: 'Runs operations',
      body: 'A 30+ broker network driving 20–25 buyer visits a week, with procurement across 5–6 vendors. Three inter-college tournaments for 300+ players, run within budget.',
      sources: [
        ['Fusion Floors', logUrl('fusion')],
        ['Ataraxia', logUrl('ataraxia')],
      ],
    },
  ],
};

/* ---------- 1b. the dive: six projects ---------- */

export type ProjectId = 'caseforge' | 'threads' | 'gostops' | 'metrics' | 'cfo' | 'weekend';

export interface Project {
  id: ProjectId;
  em: string;
  name: string;
  sub: string;
  q?: string;
  body?: Html;
  stats?: readonly Stat[];
  d: Html;
  href: string;
  words: string;
}

export const PROJECTS: readonly Project[] = [
  {
    id: 'caseforge',
    em: '⏱️',
    name: 'CaseForge',
    sub: 'Founder · 2026 – now',
    q: 'how do you practise a case interview against a real clock?',
    body: 'He built a timed case-interview simulator for product, HR, sales and marketing roles: a real case, a real clock and a clear score on what to fix. It’s live at <a href="https://caseforge.in" target="_blank" rel="noopener">caseforge.in</a>.',
    stats: [
      ['4', 'timed phases'],
      ['5', 'scored dimensions'],
    ],
    d: 'How do you practise a case interview against a real clock? He built a timed case-interview simulator for product, HR, sales and marketing roles: a real case, a real clock and a clear score. <b>4 timed phases, 5 scored dimensions.</b> Live at <a href="https://caseforge.in" target="_blank" rel="noopener">caseforge.in</a>.',
    href: caseUrl('caseforge'),
    words: 'caseforge case interview product founder build launch simulator clock',
  },
  {
    id: 'threads',
    em: '🧵',
    name: 'Connecting Threads',
    sub: "Product lead · Oct '26",
    q: 'why do people still feel lonely in a new city?',
    body: 'A free, offline-first answer: <b>circles of 5 to 6 people meeting weekly for 8 weeks.</b> He led a 6-person team and built the 8-screen prototype.',
    stats: [
      ['5–6', 'people a circle'],
      ['8', 'weeks'],
      ['8', 'prototype screens'],
    ],
    d: 'Why do people still feel lonely in a new city? A free, offline-first answer: <b>circles of 5 to 6 people meeting weekly for 8 weeks.</b> He led a <b>6-person team</b> and built the <b>8-screen prototype</b>.',
    href: caseUrl('connecting-threads'),
    words: 'connecting threads loneliness community team lead prototype program circles',
  },
  {
    id: 'gostops',
    em: '🌧️',
    name: 'goSTOPS',
    sub: 'Demand Engine · team of 5',
    q: 'how do you fill hostel beds in the monsoon without discounts?',
    body: 'Monsoon occupancy drops to <b>25–30%</b>. His team of 5 planned a product-, experience- and community-led answer, with a pilot that has decision gates.',
    stats: [
      ['25–30%', 'monsoon occupancy'],
      ['3', 'demand levers'],
      ['0', 'discounts'],
    ],
    d: 'How do you fill hostel beds in the monsoon without discounts? Occupancy drops to <b>25–30%</b>. The team’s plan: <b>3 demand levers, zero discounts</b>, and a pilot with decision gates.',
    href: caseUrl('gostops-jas-demand-engine'),
    words: 'gostops rain monsoon demand hostel occupancy growth pilot discounts',
  },
  {
    id: 'metrics',
    em: '📊',
    name: 'Startup Success',
    sub: 'Team analysis',
    d: 'Do followers and revenue move together? Across <b>1,000 startups</b>, recurring income tracked revenue (<b>r ≈ 0.87</b>) and followers barely did (<b>r ≈ 0.02</b>). A correlation, not a prediction.',
    href: caseUrl('startup-success-myth-vs-reality'),
    words: 'startup success metrics data analysis revenue followers',
  },
  {
    id: 'cfo',
    em: '💼',
    name: 'Creator CFO',
    sub: 'Team strategy case',
    d: 'How can a creator earn a predictable income? <b>5 lenses</b> from sizing to go-to-market, tiers from <b>₹499 to ₹5,999 a month</b>, and a lean pilot first.',
    href: caseUrl('creator-cfo'),
    words: 'creator cfo pricing income strategy tiers',
  },
  {
    id: 'weekend',
    em: '🏆',
    name: 'Startup Weekend',
    sub: 'Team winner · 2026',
    d: 'Can you build a brand pitch in 24 hours? His team won with AURUM, an affordable luxury jewellery brand, in a field of <b>10 teams, in 24 hours</b>.',
    href: logUrl('aurum'),
    words: 'startup weekend win pitch aurum jewellery brand 24 hours',
  },
];

/* ---------- case proof: who did what, and how far it got ---------- */

/** Only 'live' is out in the world. The rest stopped at a prototype, a deck or a pitch. */
export type CaseStatus = 'live' | 'prototype' | 'proposal' | 'analysis' | 'won';
export const STATUS_LABEL: Readonly<Record<CaseStatus, string>> = {
  live: 'Live product',
  prototype: 'Prototype',
  proposal: 'Proposal',
  analysis: 'Analysis',
  won: 'Won',
};

export interface CaseProof {
  status: CaseStatus;
  /** His own part in it */
  part: string;
  /** What was made */
  made: Html;
  /** What was only recommended */
  proposed?: string;
  result?: Html;
  /** How to read the figures */
  note?: string;
  sources: readonly (readonly [string, string])[];
}

const fileUrl = (name: string) => `../../files/${name}.pdf`;

export const CASE_PROOF: Readonly<Record<ProjectId, CaseProof>> = {
  caseforge: {
    status: 'live',
    part: 'Founder. Designed, built and shipped it himself.',
    made: 'A web app with <b>4 timed phases</b>, scored on <b>5 dimensions</b>.',
    result: 'Live at caseforge.in, where anyone can try a free case.',
    sources: [
      ['caseforge.in', 'https://caseforge.in'],
      ['Full case', caseUrl('caseforge')],
    ],
  },
  threads: {
    status: 'prototype',
    part: 'Product lead of a 6-person team. Designed and built the prototype.',
    made: 'A clickable <b>8-screen prototype</b> and a capstone deck.',
    proposed: 'A Gurugram-first launch: circles of 5 to 6 people, meeting weekly for 8 weeks.',
    sources: [
      ['Prototype', 'https://adityajain1911.github.io/connecting-threads/'],
      ['Full case', caseUrl('connecting-threads')],
    ],
  },
  gostops: {
    status: 'proposal',
    part: 'Research, and helping to build the deck, in a team of 5.',
    made: 'A <b>16-slide strategy deck</b> for the monsoon quarter.',
    proposed: '3 demand levers and zero discounts, tested in a pilot with decision gates.',
    note: 'Monsoon occupancy of 25–30% is the problem they started from, not a result.',
    sources: [
      ['Deck', fileUrl('goSTOPS_JAS_Demand_Engine')],
      ['Full case', caseUrl('gostops-jas-demand-engine')],
    ],
  },
  metrics: {
    status: 'analysis',
    part: 'Team project.',
    made: 'A <b>10-slide study</b> of 1,000 startups.',
    result:
      'Link with revenue: recurring income <b>r ≈ 0.87</b>, visitors <b>r ≈ 0.16</b>, followers <b>r ≈ 0.02</b>.',
    note: 'These are correlations, not predictions or causes. Recurring income is also part of revenue, so a strong link is expected.',
    sources: [
      ['Deck', fileUrl('Startup_Success_Myth_vs_Reality')],
      ['Full case', caseUrl('startup-success-myth-vs-reality')],
    ],
  },
  cfo: {
    status: 'proposal',
    part: 'Research and building the deck, in a team project.',
    made: 'A <b>10-slide business model evaluation</b>.',
    proposed: 'Tiers from ₹499 to ₹5,999 a month, and a lean pilot before any full build.',
    sources: [
      ['Deck', fileUrl('Creator_CFO_Deck')],
      ['Full case', caseUrl('creator-cfo')],
    ],
  },
  weekend: {
    status: 'won',
    part: 'The original idea was his. The team refined it and pitched it together.',
    made: 'AURUM, an affordable luxury jewellery brand, from problem to final pitch.',
    result: '<b>Won in a field of 10 teams</b>, in 24 hours.',
    sources: [['Case log', logUrl('aurum')]],
  },
};

/* ---------- the quick view ---------- */

export interface Win {
  id: 'lumax' | 'fusion' | 'ataraxia';
  /** The result, first */
  result: string;
  where: string;
  part: string;
  stats: readonly Stat[];
  source: string;
}

export const WINS: readonly Win[] = [
  {
    id: 'lumax',
    result: 'HR moved from annual to half-yearly reviews',
    where: 'Lumax · HR Intern · May – Jun 2024',
    part: 'Designed and ran the performance survey and presented what it found to HR. Also analysed ~100 exit interviews.',
    stats: [
      ['600+', 'employees responded'],
      ['~70%', 'response rate'],
    ],
    source: logUrl('lumax'),
  },
  {
    id: 'fusion',
    result: 'A broker network that brought buyers every week',
    where: 'Fusion Floors · Business Operations & Sales · May 2025 – Jun 2026',
    part: 'Built the network from zero through direct outreach, and ran procurement across 5–6 vendors.',
    stats: [
      ['30+', 'brokers'],
      ['20–25', 'buyer visits a week'],
    ],
    source: logUrl('fusion'),
  },
  {
    id: 'ataraxia',
    result: 'Three inter-college tournaments, within budget',
    where: 'Ataraxia E-Sports Club · FIFA Game Head · May 2024 – Mar 2025',
    part: 'Led all three, supervising 6 volunteers across registrations, fixtures and logistics.',
    stats: [
      ['300+', 'players'],
      ['3', 'tournaments'],
    ],
    source: logUrl('ataraxia'),
  },
];
const WIN_ORDER: ByRole<readonly Win['id'][]> = {
  'people-ops': ['lumax', 'fusion', 'ataraxia'],
  'chief-of-staff': ['fusion', 'lumax', 'ataraxia'],
};
export const winsFor = (role: Role): readonly Win[] =>
  WIN_ORDER[role].map((id) => WINS.find((win) => win.id === id)!);

export interface ProjectPane {
  /** Glass tint, deep then light */
  c: string;
  c2: string;
  stat: string;
  lab: string;
}

/** What each project's glass pane shows */
export const PROJECT_PANES: Readonly<Record<ProjectId, ProjectPane>> = {
  caseforge: { c: '#4285F4', c2: '#7FE3FF', stat: '4 phases', lab: 'on a real clock' },
  threads: { c: '#EA4335', c2: '#FF9EC4', stat: '5–6 people', lab: 'a circle, for 8 weeks' },
  gostops: { c: '#34A853', c2: '#7CF0D0', stat: '25–30%', lab: 'monsoon occupancy' },
  metrics: { c: '#F29900', c2: '#FFE08A', stat: '1,000', lab: 'startups tested' },
  cfo: { c: '#5E5CE6', c2: '#C9A8FF', stat: '₹499–5,999', lab: 'a month, by tier' },
  weekend: { c: '#E8710A', c2: '#FFD166', stat: 'Winner', lab: 'of 10 teams, in 24 hours' },
};

/** A project's text split at its question, for the caption beside the pane */
export function askAndTell(project: Project): { ask: string; tell: Html } {
  const end = project.d.indexOf('?') + 1;
  return { ask: project.d.slice(0, end), tell: project.d.slice(end).trim() };
}

/** The written suggestions, plus one for each project they do not already cover */
export const SEARCH_SUGGESTIONS: readonly SearchSuggestion[] = [
  ...WRITTEN_SUGGESTIONS,
  ...PROJECTS.filter((p) => !['caseforge', 'threads', 'gostops'].includes(p.id)).map((p) => ({
    q: p.name.toLowerCase() + ': ' + p.sub.toLowerCase(),
    action: { stop: 5, proj: p.id },
    words: p.words + ' ' + p.name.toLowerCase(),
  })),
];

/* ---------- 2. the drive: seven career stops ---------- */

export interface Stop {
  key: string;
  name: string;
  city: string;
  kind: string;
  when: string;
  role: string;
  em: string;
  /** Accent colour */
  c: string;
  /** Needs dark text on the accent colour */
  ink?: boolean;
  /** The Masters' Union stop, which the six projects orbit */
  mu?: boolean;
  /** The hoped-for stop; its copy changes with the role (see stopsFor) */
  team?: boolean;
  q: string;
  did: Html;
  stats?: readonly Stat[];
  viz?: string;
  proof?: Proof;
  words: string;
}

export const STOPS: readonly Stop[] = [
  {
    key: 'christ',
    name: 'CHRIST University',
    city: 'Bengaluru',
    kind: 'University',
    when: "Aug '22 – May '25",
    role: 'BA, Psychology & English',
    em: '🎓',
    c: '#4285F4',
    q: 'why do people do what they do?',
    did: 'Where it started: a BA in Psychology and English. He presented research on sleep and smartphone addiction, with <b>150+ participants</b>, at the International Conference on Community Health.',
    stats: [['150+', 'research participants']],
    proof: [logUrl('ba'), 'Open the case log'],
    words: 'christ university psychology english research bengaluru degree ba conference sleep',
  },
  {
    key: 'ataraxia',
    name: 'Ataraxia E-Sports Club',
    city: 'Bengaluru',
    kind: 'Student club',
    when: "May '24 – Mar '25",
    role: 'FIFA Game Head',
    em: '🎮',
    c: '#34A853',
    q: 'how do you run three tournaments for 300+ players, within budget?',
    did: 'He led <b>three inter-college FIFA tournaments</b> for <b>300+ players</b>, supervising <b>6 volunteers</b> across registrations, fixtures, logistics and equipment, and kept them within budget.',
    stats: [
      ['300+', 'players'],
      ['3', 'tournaments'],
      ['6', 'volunteers'],
    ],
    proof: [logUrl('ataraxia'), 'Open the case log'],
    words: 'ataraxia esports fifa games tournament events volunteers budget players',
  },
  {
    key: 'agrasar',
    name: 'Agrasar Foundation',
    city: 'Gurugram',
    kind: 'Non-profit',
    when: "May – Jun '23",
    role: 'Project Manager Intern',
    em: '📋',
    c: '#FBBC05',
    ink: true,
    q: 'how do you keep ~10 cases a day from slipping?',
    did: 'He tracked beneficiary records and service requests for <b>~10 beneficiaries a day</b>, supported access to documentation, banking and welfare schemes, and coordinated case resolution.',
    stats: [['~10', 'beneficiaries a day']],
    viz: 'Ten people queue at the door: one day of cases.',
    proof: [logUrl('agrasar'), 'Open the case log'],
    words: 'agrasar ngo foundation cases beneficiaries welfare project manager volunteers social',
  },
  {
    key: 'lumax',
    name: 'Lumax',
    city: 'Gurugram',
    kind: 'Company',
    when: "May – Jun '24",
    role: 'HR Intern',
    em: '🗣️',
    c: '#4285F4',
    q: 'how do 600 employees really feel about their reviews?',
    did: 'He designed and ran a performance-management survey that <b>600+ employees</b> answered, a <b>~70% response rate</b>. They wanted regular updates over annual reviews, and HR moved to <b>half-yearly reviews</b>. He also analysed <b>~100 exit interviews</b> for attrition drivers.',
    stats: [
      ['600+', 'employees responded'],
      ['~70%', 'response rate'],
      ['Half-yearly', 'reviews, up from annual'],
    ],
    viz: 'Watch 600 dots light up in the plaza by the tower, one per answer. The grey ones, about 30%, didn’t reply.',
    proof: [logUrl('lumax'), 'Open the case log'],
    words: 'lumax hr survey people reviews performance exit interviews attrition employees intern',
  },
  {
    key: 'fusion',
    name: 'Fusion Floors',
    city: 'Gurugram',
    kind: 'Real estate',
    when: "May '25 – Jun '26",
    role: 'Business Operations & Sales',
    em: '🏗️',
    c: '#EA4335',
    q: 'how do you build a broker network from zero?',
    did: 'Direct, cold outreach. He built a network of <b>30+ brokers</b> from scratch for builder floors priced at <b>₹3.8–4.1 Cr</b>, driving <b>20–25 buyer visits a week</b>, and ran procurement across <b>5–6 vendors</b> with daily site coordination.',
    stats: [
      ['30+', 'brokers'],
      ['20–25', 'buyer visits a week'],
      ['5–6', 'vendors'],
    ],
    viz: 'The 30 dots wiring up to the site are the 30 brokers.',
    proof: [logUrl('fusion'), 'Open the case log'],
    words:
      'fusion floors brokers broker sales network pipeline operations vendors real estate partners outreach',
  },
  {
    key: 'mu',
    name: "Masters' Union",
    city: 'Gurugram',
    kind: 'Business school',
    when: "Jun '26 – now",
    role: 'PGP, HR & Organisation Strategy',
    em: '🏛️',
    c: '#FBBC05',
    ink: true,
    mu: true,
    q: 'what can you build in a year of business school?',
    did: 'As a <b>Pankaj Bansal Scholar</b> in the PGP in HR &amp; Organisation Strategy: coursework across strategy, marketing, analytics and organisation design, alongside live projects. Six of them orbit the tower.',
    proof: [logUrl('pgp'), 'Open the case log'],
    words: 'masters union pgp mba scholar school projects',
  },
  {
    key: 'next',
    name: 'Google, Gurugram',
    city: 'Gurugram',
    kind: 'A hope',
    when: 'A hope, not a claim',
    role: 'People Operations',
    em: '📍',
    c: '#4285F4',
    team: true,
    q: 'what if the next stop is here?',
    did: 'This one isn’t on his CV yet. It’s the stop Aditya is driving toward: a <b>People Operations</b> role, here in Gurugram. When it’s real, he’ll add it to the map. Until then the road runs out here, so if you can help build it, book 15 minutes.',
    words:
      'google gurugram next coming soon dream contact email book call linkedin cv hire people operations program management programs chief of staff fo team role',
  },
];

/** The film moment at the last stop, then the road runs out */
export const DREAM = {
  lines: ['Not on his CV yet.', 'But it’s already on his map.'],
} as const;
export const SIGNAL_LOST = ['Signal lost.', 'You drove out of coverage.'] as const;
export const SIGNAL_BACK = ['Connected', 'Loading Aditya’s history…'] as const;

/* ---------- 2b. the wash: raw signal to policy ---------- */

export type WashStageId = 'raw' | 'wash' | 'polished';

export interface WashStage {
  id: WashStageId;
  name: string;
  title: string;
  body?: Html;
  points?: readonly string[];
  stats?: readonly Stat[];
  proof?: readonly Proof[];
}

const WASH_FIGURES = {
  responded: ['600+', 'employees responded'],
  rate: ['~70%', 'response rate'],
  exits: ['~100', 'exit interviews'],
  reviews: ['Half-yearly', 'reviews, up from annual'],
  product: ['CaseForge', 'is live'],
} as const satisfies Readonly<Record<string, Stat>>;

const WASH_POINTS = [
  'Cluster the root causes',
  'Isolate the attrition drivers',
  'Stress-test the policy trade-offs',
] as const;

const LUMAX_PROOF: Proof = [logUrl('lumax'), 'Open the case log'];
const CASEFORGE_PROOF: Proof = ['https://caseforge.in', 'Try CaseForge'];

export const WASH = {
  title: 'How Aditya turns raw signal into policy',
  /** The papers and the grouping of the dots are drawn; only the numbers are evidence */
  note: 'An illustration. The numbers are real.',
  figures: WASH_FIGURES,
  /** Labels painted on the dashboard */
  board: {
    title: { 'people-ops': 'People Ops dashboard', 'chief-of-staff': 'Programs dashboard' },
    exits: 'Grouped by why people leave',
    policy: ['Before: once a year', 'Now: twice a year'],
    product: ['4 timed phases', '5 scored dimensions'],
  },
  stages: {
    'people-ops': [
      {
        id: 'raw',
        name: 'Raw Signal',
        title: 'Hundreds of voices, no pattern yet',
        body: 'Unstructured survey answers from <b>600+ employees</b>, and <b>~100 exit interviews</b>, each telling its own story.',
        stats: [WASH_FIGURES.responded, WASH_FIGURES.exits],
      },
      {
        id: 'wash',
        name: 'Synthesis',
        title: 'Finding what the answers share',
        points: WASH_POINTS,
      },
      {
        id: 'polished',
        name: 'Polished Outcome',
        title: 'Annual reviews became half-yearly',
        body: 'Employees wanted regular updates, and HR moved to <b>half-yearly reviews</b>. He has since built <b>CaseForge</b>, a live case-interview simulator.',
        stats: [WASH_FIGURES.reviews, WASH_FIGURES.product],
        proof: [LUMAX_PROOF, CASEFORGE_PROOF],
      },
    ],
    'chief-of-staff': [
      {
        id: 'raw',
        name: 'Raw Signal',
        title: 'Plenty of input, nothing to decide on',
        body: 'Survey answers from <b>600+ employees</b> and <b>~100 exit interviews</b>: unstructured, scattered and pulling in different directions.',
        stats: [WASH_FIGURES.responded, WASH_FIGURES.exits],
      },
      {
        id: 'wash',
        name: 'Synthesis',
        title: 'Turning noise into a decision',
        points: WASH_POINTS,
      },
      {
        id: 'polished',
        name: 'Polished Outcome',
        title: 'A product shipped, a policy changed',
        body: 'He launched <b>CaseForge</b>, a live case-interview simulator, on his own. At Lumax, HR moved from annual to <b>half-yearly reviews</b>.',
        stats: [WASH_FIGURES.product, WASH_FIGURES.reviews],
        proof: [CASEFORGE_PROOF, LUMAX_PROOF],
      },
    ],
  } satisfies ByRole<readonly WashStage[]> as ByRole<readonly WashStage[]>,
} as const;

/* ---------- 2c. three results, taken apart ---------- */

export type LayerId = 'problem' | 'data' | 'system' | 'outcome';
export interface LayerMetric {
  stat: Stat;
  /** The pitches this number speaks for */
  for: readonly Role[];
}
export interface ResultLayer {
  title: string;
  body: string;
  metrics: readonly LayerMetric[];
}
export type ResultId = 'survey' | 'caseforge' | 'brokers';
export interface Result {
  id: ResultId;
  name: string;
  where: string;
  layers: Readonly<Record<LayerId, ResultLayer>>;
  proof: Proof;
}

const HR: readonly Role[] = ['people-ops'];
const COS: readonly Role[] = ['chief-of-staff'];

export const EXPLODED = {
  title: 'Every result, taken apart',
  /** From the bottom of the stack to the top */
  layers: [
    { id: 'problem', name: 'Problem Signal' },
    { id: 'data', name: 'Diagnostic Data' },
    { id: 'system', name: 'System Built' },
    { id: 'outcome', name: 'Verified Outcome' },
  ],
  /** The project each pitch opens with */
  first: { 'people-ops': 'survey', 'chief-of-staff': 'brokers' },
  results: [
    {
      id: 'survey',
      name: '600+ Employee Survey',
      where: 'Lumax · HR Intern',
      layers: {
        problem: {
          title: 'Reviews came once a year',
          body: 'How do 600 employees really feel about their reviews?',
          metrics: [{ stat: ['Annual', 'reviews'], for: HR }],
        },
        data: {
          title: '600+ employees answered, ~70% of those asked',
          body: 'They wanted regular updates over annual reviews.',
          metrics: [
            { stat: ['600+', 'responded'], for: ROLES },
            { stat: ['~70%', 'response rate'], for: HR },
          ],
        },
        system: {
          title: 'A survey he designed and ran',
          body: 'Alongside it, he analysed exit interviews for attrition drivers.',
          metrics: [{ stat: ['~100', 'exit interviews'], for: HR }],
        },
        outcome: {
          title: 'HR changed its review policy',
          body: 'HR moved from annual to half-yearly reviews.',
          metrics: [{ stat: ['Half-yearly', 'reviews'], for: ROLES }],
        },
      },
      proof: [logUrl('lumax'), 'Open the case log'],
    },
    {
      id: 'caseforge',
      name: 'CaseForge',
      where: 'Founder · 2026 – now',
      layers: {
        problem: {
          title: 'Case practice needs a real clock',
          body: 'How do you practise a case interview against a real clock?',
          metrics: [{ stat: ['A real clock', 'for case interviews'], for: COS }],
        },
        data: {
          title: 'What real practice needs',
          body: 'A real case, a real clock and a clear score on what to fix.',
          metrics: [{ stat: ['Product, HR', 'sales and marketing roles'], for: HR }],
        },
        system: {
          title: 'A timed case-interview simulator',
          body: 'Every case runs through timed phases and ends in a score.',
          metrics: [
            { stat: ['4', 'timed phases'], for: COS },
            { stat: ['5', 'scored dimensions'], for: ROLES },
          ],
        },
        outcome: {
          title: 'A live product',
          body: 'He launched it on his own. It’s live at caseforge.in.',
          metrics: [{ stat: ['Live', 'at caseforge.in'], for: ROLES }],
        },
      },
      proof: [caseUrl('caseforge'), 'Open the case'],
    },
    {
      id: 'brokers',
      name: '30+ Broker GTM',
      where: 'Fusion Floors · Business Operations & Sales',
      layers: {
        problem: {
          title: 'A project with no brokers',
          body: 'How do you build a broker network from zero?',
          metrics: [{ stat: ['0', 'brokers'], for: COS }],
        },
        data: {
          title: 'What was for sale',
          body: 'Builder floors in Gurugram, priced at ₹3.8–4.1 Cr.',
          metrics: [{ stat: ['₹3.8–4.1 Cr', 'a builder floor'], for: COS }],
        },
        system: {
          title: 'Direct, cold outreach',
          body: 'He also ran procurement and coordinated the site and its labour team.',
          metrics: [
            { stat: ['5–6', 'vendors'], for: COS },
            { stat: ['15-member', 'labour team'], for: HR },
          ],
        },
        outcome: {
          title: 'A network, built from zero',
          body: 'The brokers brought buyers to the site every week.',
          metrics: [
            { stat: ['30+', 'brokers'], for: ROLES },
            { stat: ['20–25', 'buyer visits a week'], for: COS },
          ],
        },
      },
      proof: [logUrl('fusion'), 'Open the case log'],
    },
  ] satisfies readonly Result[] as readonly Result[],
} as const;

/* ---------- 3. no internet: nine runner problems ---------- */

export interface Problem {
  id: string;
  /** The obstacle's label */
  p: string;
  /** What clearing it unlocks */
  t: string;
  d: string;
  href: string;
  l: string;
}

export const PROBLEMS: readonly Problem[] = [
  {
    id: 'reviews',
    p: 'Annual reviews only',
    t: 'Lumax: 600+ survey responses',
    d: 'A ~70% response rate; HR moved from annual to half-yearly reviews.',
    href: logUrl('lumax'),
    l: 'Case log',
  },
  {
    id: 'brokers',
    p: '0 brokers',
    t: 'Fusion Floors: 30+ brokers',
    d: 'Built from cold outreach, driving 20–25 buyer visits a week.',
    href: logUrl('fusion'),
    l: 'Case log',
  },
  {
    id: 'caseforge',
    p: 'No case practice',
    t: 'CaseForge: a live product',
    d: 'A timed case simulator: 4 phases, 5 scored dimensions.',
    href: caseUrl('caseforge'),
    l: 'Open the case',
  },
  {
    id: 'exits',
    p: '~100 exit forms',
    t: 'Lumax: attrition drivers',
    d: '~100 exit interviews analysed for the reasons people leave.',
    href: logUrl('lumax'),
    l: 'Case log',
  },
  {
    id: 'threads',
    p: 'Lonely in a new city',
    t: 'Connecting Threads',
    d: 'Circles of 5 to 6, weekly for 8 weeks. Led a 6-person team; built the prototype.',
    href: caseUrl('connecting-threads'),
    l: 'Open the case',
  },
  {
    id: 'weekend',
    p: '24-hour deadline',
    t: 'Startup Weekend: won',
    d: 'His team pitched AURUM, a jewellery brand, in a field of 10 teams, in 24 hours.',
    href: logUrl('aurum'),
    l: 'Case log',
  },
  {
    id: 'gostops',
    p: 'Monsoon slump',
    t: 'goSTOPS Demand Engine',
    d: 'Occupancy fell to 25–30%. With a team of 5: 3 demand levers, zero discounts.',
    href: caseUrl('gostops-jas-demand-engine'),
    l: 'Open the case',
  },
  {
    id: 'metrics',
    p: 'Vanity metrics',
    t: 'Startup Success',
    d: 'A team study of 1,000 startups: recurring income tracks revenue, attention doesn’t.',
    href: caseUrl('startup-success-myth-vs-reality'),
    l: 'Open the case',
  },
  {
    id: 'cfo',
    p: 'Messy creator income',
    t: 'Creator CFO',
    d: 'A team case: 5 lenses from sizing to go-to-market; ₹499–₹5,999 tiers; pilot first.',
    href: caseUrl('creator-cfo'),
    l: 'Open the case',
  },
];

/* ---------- 4. history ---------- */

export interface HistoryItem {
  /** Unlocked by the problem with this id */
  u?: string;
  /** The question behind the page; its answer changes with the role (see historyFor) */
  top?: boolean;
  ic: string;
  q: string;
  did: Html;
  href: string;
  l: string;
}
export interface HistoryGroup {
  g: string;
  s: string;
  stop?: number;
  items: readonly HistoryItem[];
}

export const HISTORY: readonly HistoryGroup[] = [
  {
    g: 'Today',
    s: 'the question behind this page',
    items: [
      {
        top: true,
        ic: '🔍',
        q: 'should google hire aditya jain?',
        did: '',
        href: LINKS.book,
        l: 'Book 15 minutes',
      },
    ],
  },
  {
    g: "Masters' Union",
    s: 'PGP, HR & Organisation Strategy · 2026–27',
    stop: 5,
    items: [
      {
        u: 'caseforge',
        ic: '⏱️',
        q: 'how do you practise a case interview against a real clock?',
        did: '<b>Built CaseForge</b>, a timed case simulator live at <a href="https://caseforge.in" target="_blank" rel="noopener">caseforge.in</a>: <b>4 timed phases, 5 scored dimensions.</b>',
        href: caseUrl('caseforge'),
        l: 'Open the case',
      },
      {
        u: 'threads',
        ic: '🧵',
        q: 'why do people still feel lonely in a new city?',
        did: '<b>Connecting Threads:</b> circles of <b>5 to 6 people meeting weekly for 8 weeks.</b> Led a 6-person team and built the 8-screen prototype.',
        href: caseUrl('connecting-threads'),
        l: 'Open the case',
      },
      {
        u: 'gostops',
        ic: '🌧️',
        q: 'how do you fill hostel beds in the monsoon without discounts?',
        did: '<b>goSTOPS Demand Engine</b>, with a team of 5: occupancy drops to <b>25–30%</b>, so: <b>3 demand levers, zero discounts</b>, and a pilot with decision gates.',
        href: caseUrl('gostops-jas-demand-engine'),
        l: 'Open the case',
      },
      {
        u: 'metrics',
        ic: '📊',
        q: 'do followers and startup revenue move together?',
        did: '<b>Startup Success</b>, a team study of <b>1,000 startups:</b> recurring income tracked revenue (<b>r ≈ 0.87</b>), followers barely did (<b>r ≈ 0.02</b>). A correlation, not a prediction.',
        href: caseUrl('startup-success-myth-vs-reality'),
        l: 'Open the case',
      },
      {
        u: 'cfo',
        ic: '💼',
        q: 'how can a creator earn a predictable income?',
        did: '<b>Creator CFO</b>, a team case: <b>5 lenses</b> from market sizing to go-to-market, pricing tiers from <b>₹499 to ₹5,999 a month</b>, and a lean pilot first.',
        href: caseUrl('creator-cfo'),
        l: 'Open the case',
      },
      {
        u: 'weekend',
        ic: '🏆',
        q: 'can you build a brand pitch in 24 hours?',
        did: '<b>His team won Startup Weekend</b> with AURUM, an affordable luxury jewellery brand, in a field of <b>10 teams, in 24 hours.</b>',
        href: logUrl('aurum'),
        l: 'Case log',
      },
    ],
  },
  {
    g: 'Fusion Floors',
    s: 'Business Operations & Sales · May 2025 – Jun 2026',
    stop: 4,
    items: [
      {
        u: 'brokers',
        ic: '🤝',
        q: 'how do you build a broker network from zero?',
        did: '<b>30+ brokers from cold outreach</b>, driving <b>20–25 buyer visits a week.</b>',
        href: logUrl('fusion'),
        l: 'Case log',
      },
      {
        ic: '🏗️',
        q: 'how do you keep a site and its suppliers on schedule?',
        did: 'Ran procurement across <b>5–6 vendors</b> and daily site coordination.',
        href: logUrl('fusion'),
        l: 'Case log',
      },
    ],
  },
  {
    g: 'Ataraxia E-Sports Club',
    s: 'FIFA Game Head · May 2024 – Mar 2025',
    stop: 1,
    items: [
      {
        ic: '🎮',
        q: 'how do you run a tournament for 300+ players on a student budget?',
        did: 'Led <b>3 inter-college tournaments</b> for <b>300+ players</b>, supervising <b>6 volunteers</b>, within budget.',
        href: logUrl('ataraxia'),
        l: 'Case log',
      },
    ],
  },
  {
    g: 'Lumax',
    s: 'HR Intern · May – Jun 2024',
    stop: 3,
    items: [
      {
        u: 'reviews',
        ic: '🗣️',
        q: 'how do 600 employees really feel about their reviews?',
        did: 'Designed and ran a performance survey that <b>600+ employees</b> answered (<b>~70% response rate</b>), and HR moved from annual to <b>half-yearly reviews.</b>',
        href: logUrl('lumax'),
        l: 'Case log',
      },
      {
        u: 'exits',
        ic: '🚪',
        q: 'why do people leave?',
        did: 'Analysed <b>~100 exit interviews</b> for the recurring reasons people leave.',
        href: logUrl('lumax'),
        l: 'Case log',
      },
    ],
  },
  {
    g: 'Agrasar Foundation',
    s: 'Project Manager Intern · May – Jun 2023',
    stop: 2,
    items: [
      {
        ic: '📋',
        q: 'how do you keep ~10 cases a day from slipping?',
        did: 'Tracked records and service requests for <b>~10 beneficiaries a day</b> and coordinated case resolution.',
        href: logUrl('agrasar'),
        l: 'Case log',
      },
    ],
  },
  {
    g: 'CHRIST University',
    s: 'BA, Psychology & English · 2022–25',
    stop: 0,
    items: [
      {
        ic: '🧠',
        q: 'why do people do what they do?',
        did: '<b>A psychology degree</b>, and research on sleep and smartphone addiction with <b>150+ participants</b>, presented at the International Conference on Community Health.',
        href: logUrl('ba'),
        l: 'Case log',
      },
    ],
  },
];

export interface PaaItem {
  id: string;
  q: string;
  answer: Html | ByRole<Html>;
  source: (role: Role) => Proof;
}

export const PAA: readonly PaaItem[] = [
  {
    id: 'role',
    q: 'What role is he looking for?',
    answer: {
      'people-ops':
        'Full-time roles in HR &amp; organisation strategy: people operations, performance and engagement, HR business partnering and organisation design.',
      'chief-of-staff':
        'Full-time roles in a founder’s office or chief of staff team: running cross-functional projects, taking ideas from zero to one, and turning a founder’s priorities into plans that ship.',
    },
    source: (role) => [CV[role].href, 'His CV for this pitch'],
  },
  {
    id: 'hr',
    q: 'What has he done in HR?',
    answer:
      'At Lumax he ran a performance survey that <b>600+ employees</b> answered (a <b>~70%</b> response rate), and HR moved from annual to <b>half-yearly reviews</b>. He also analysed <b>~100 exit interviews</b>. At Agrasar Foundation he handled <b>~10 beneficiary cases a day</b>.',
    source: () => [logUrl('lumax'), 'Case log'],
  },
  {
    id: 'ship',
    q: 'Has he shipped anything real?',
    answer:
      'Yes. <b>CaseForge</b>, a timed case-interview simulator, is live at <a href="https://caseforge.in" target="_blank" rel="noopener">caseforge.in</a>. He also led a <b>6-person team</b> and built the <b>8-screen</b> Connecting Threads prototype, and won Startup Weekend with his team in <b>24 hours</b>.',
    source: () => [caseUrl('caseforge'), 'Open the case'],
  },
  {
    id: 'lead',
    q: 'Has he led people?',
    answer:
      'At Fusion Floors he coordinated the daily operations of a <b>15-member labour team</b>. He also led <b>three inter-college FIFA tournaments</b> for <b>300+ players</b>, supervising <b>6 volunteers</b>, within budget, and led a <b>6-person</b> product team on Connecting Threads.',
    source: () => [CV['people-ops'].href, 'His CV'],
  },
  {
    id: 'early',
    q: 'Is he early in his career?',
    answer: {
      'people-ops':
        'Yes. He has already run a 600+ employee survey that changed an HR policy, managed records for ~10 beneficiaries a day, and supervised volunteers.',
      'chief-of-staff':
        'Yes. He has already shipped a product, won a startup competition, and built a sales network from cold outreach.',
    },
    source: () => [LINKS.portfolio, 'The full case file'],
  },
  {
    id: 'offer',
    q: 'Does he have an offer from Google?',
    answer:
      'No. The last stop on his map, Google, Gurugram, is a hope, not a claim: he has no offer or link to Google. This page is an independent concept.',
    source: () => ['#about', 'About this page'],
  },
  {
    id: 'cv',
    q: 'Which CV should I read?',
    answer: {
      'people-ops':
        'The <b>People &amp; HR</b> CV, for People Operations roles. There is also a <a href="../../files/Aditya_Jain_CV_Founders_Office.pdf" target="_blank" rel="noopener">Programs &amp; Founder’s Office CV</a>.',
      'chief-of-staff':
        'The <b>Programs &amp; Founder’s Office</b> CV, for Programs and Chief of Staff roles. There is also a <a href="../../files/Aditya_Jain_CV_HR_Org_Strategy.pdf" target="_blank" rel="noopener">People &amp; HR CV</a>.',
    },
    source: (role) => [CV[role].href, 'Open the CV'],
  },
];
export const PAA_ORDER: ByRole<readonly string[]> = {
  'people-ops': ['role', 'hr', 'early', 'lead', 'ship', 'offer', 'cv'],
  'chief-of-staff': ['role', 'ship', 'lead', 'early', 'hr', 'offer', 'cv'],
};

export const HISTORY_INTRO = {
  lead: 'The internet’s back.',
  body: 'Here’s what Aditya has been looking up: the question behind each piece of his work, and what he did about it.',
  note: 'The questions are written from each project’s own problem statement. Every figure about his work is from his CV and case files.',
} as const;
/** Offered when a search finds nothing. Each one finds something. */
export const HISTORY_HINTS = ['people', 'broker', 'pricing'] as const;
export const QUESTION_COUNT = HISTORY.reduce((sum, group) => sum + group.items.length, 0);

/** What "Forward to a colleague" copies: three figures for each pitch, then the links */
const REFERRAL_POINTS: ByRole<readonly [string, string, string]> = {
  'people-ops': [
    '600+ employees answered his survey at Lumax (~70% response rate); HR moved from annual to half-yearly reviews',
    '~100 exit interviews analysed for why people leave',
    '300+ players across three inter-college tournaments, run within budget with 6 volunteers',
  ],
  'chief-of-staff': [
    '30+ broker network built from cold outreach, driving 20–25 buyer visits a week',
    'CaseForge, a timed case-interview simulator, launched on his own and live at caseforge.in',
    '300+ players across three inter-college tournaments, run within budget with 6 volunteers',
  ],
};
export const referralFor = (role: Role): string =>
  [
    `Worth 15 minutes: Aditya Jain, PGP class of 2027 at Masters’ Union, looking for ${ROLE_COPY[role].lookingFor}.`,
    '',
    ...REFERRAL_POINTS[role].map((point) => `• ${point}`),
    '',
    `See his work: ${LIVE_URL[role]}`,
    `Book 15 minutes: ${LINKS.book}`,
  ].join('\n');

export interface PanelFact {
  icon: string;
  label: string;
  rows?: readonly { title: Html; detail?: Html }[];
  tags?: readonly string[];
}

export const KNOWLEDGE_PANEL = {
  name: 'Aditya Jain',
  /** Followed by ROLE_COPY[role].name */
  subtitle: 'Signed in · PGP candidate,',
  facts: [
    {
      icon: '🎓',
      label: 'Education',
      rows: [
        {
          title: 'PGP, HR &amp; Organisation Strategy',
          detail: "Masters' Union, Gurugram · 2026–27",
        },
        { title: 'BA, Psychology &amp; English', detail: 'CHRIST University, Bengaluru · 2022–25' },
      ],
    },
    {
      icon: '💼',
      label: 'Experience',
      rows: [
        {
          title: '1 year on a real-estate project',
          detail: 'Business Operations &amp; Sales · Fusion Floors · 2025–26',
        },
        { title: 'HR Intern', detail: 'Lumax · 2024' },
        { title: 'Project Manager Intern', detail: 'Agrasar Foundation, an NGO · 2023' },
      ],
    },
    {
      icon: '⚽',
      label: 'Off the clock',
      tags: ['⚽ Football: school captain, Haryana player', '🎮 FIFA: ran cups for 300+ players'],
    },
    { icon: '📍', label: 'Based in', rows: [{ title: 'Gurugram, India' }] },
  ] satisfies readonly PanelFact[] as readonly PanelFact[],
};

/* ---------- files ---------- */

export interface PortfolioFile {
  f: string;
  n: string;
  k: 'cv' | 'deck';
  role?: Role;
  pages: number;
  size: string;
  /** Slug of the matching case */
  c?: string;
  words: string;
  href: string;
}

export const FILES: readonly PortfolioFile[] = (
  [
    {
      f: 'Aditya_Jain_CV_HR_Org_Strategy.pdf',
      n: 'CV · People & HR',
      k: 'cv',
      role: 'people-ops',
      pages: 1,
      size: '86 KB',
      words: 'cv resume hr people operations human resources',
    },
    {
      f: 'Aditya_Jain_CV_Founders_Office.pdf',
      n: 'CV · Programs & Founder’s Office',
      k: 'cv',
      role: 'chief-of-staff',
      pages: 1,
      size: '86 KB',
      words: 'cv resume fo founders office chief of staff programs program management',
    },
    {
      f: 'goSTOPS_JAS_Demand_Engine.pdf',
      n: 'goSTOPS Demand Engine',
      k: 'deck',
      pages: 16,
      size: '3.5 MB',
      c: 'gostops-jas-demand-engine',
      words: 'gostops monsoon rain hostel demand occupancy deck strategy growth',
    },
    {
      f: 'Creator_CFO_Deck.pdf',
      n: 'Creator CFO',
      k: 'deck',
      pages: 10,
      size: '664 KB',
      c: 'creator-cfo',
      words: 'creator cfo pricing income tiers deck strategy',
    },
    {
      f: 'Startup_Success_Myth_vs_Reality.pdf',
      n: 'Startup Success: myth vs reality',
      k: 'deck',
      pages: 10,
      size: '587 KB',
      c: 'startup-success-myth-vs-reality',
      words: 'startup success metrics analysis data revenue followers deck',
    },
  ] satisfies readonly Omit<PortfolioFile, 'href'>[]
).map((x) => ({ ...x, href: '../../files/' + x.f }));

export const LIVE_PROJECTS = [
  {
    n: 'CaseForge',
    h: 'https://caseforge.in',
    d: 'Live product · a timed case-interview simulator',
    em: '⏱️',
  },
  {
    n: 'Connecting Threads',
    h: 'https://adityajain1911.github.io/connecting-threads/',
    d: 'The 8-screen prototype',
    em: '🧵',
  },
] as const;

/* ---------- booking: what the 15 minutes would cover ---------- */

export interface Agenda {
  lead: string;
  /** [id, chip label, wording inside a sentence] */
  picks: readonly (readonly [string, string, string])[];
}

export const AGENDA: ByRole<Agenda> = {
  'people-ops': {
    lead: 'The Lumax survey: 600+ responses, a ~70% response rate, and HR moved to half-yearly reviews.',
    picks: [
      ['caseforge', 'CaseForge', 'CaseForge'],
      ['fusion', 'Fusion Floors from zero', 'Fusion Floors'],
      ['agrasar', 'Agrasar casework', 'the Agrasar casework'],
      ['threads', 'Connecting Threads', 'Connecting Threads'],
    ],
  },
  'chief-of-staff': {
    lead: 'CaseForge, his live case-interview simulator, and Fusion Floors, a 30+ broker network built from zero.',
    picks: [
      ['lumax', 'Lumax survey', 'the Lumax survey'],
      ['threads', 'Connecting Threads', 'Connecting Threads'],
      ['gostops', 'goSTOPS', 'goSTOPS'],
      ['agrasar', 'Agrasar casework', 'the Agrasar casework'],
    ],
  },
};
export const AGENDA_CLOSE = 'Your questions about the team.';

/* ---------- role-aware reads ---------- */

export const stopsFor = (role: Role): readonly Stop[] =>
  STOPS.map((s) => (s.team ? { ...s, ...ROLE_COPY[role].nextStop } : s));

export const historyFor = (role: Role): readonly HistoryGroup[] =>
  HISTORY.map((g) => ({
    ...g,
    items: g.items.map((i) => (i.top ? { ...i, did: ROLE_COPY[role].topAnswer } : i)),
  }));

export const paaFor = (role: Role) =>
  PAA_ORDER[role].map((id) => {
    const { q, answer, source } = PAA.find((x) => x.id === id)!;
    const [href, label] = source(role);
    return { id, q, answer: typeof answer === 'string' ? answer : answer[role], href, label };
  });

/** Both CVs, the one for the active role first */
export const cvsFor = (role: Role): readonly Cv[] =>
  [...ROLES].sort((a, b) => Number(b === role) - Number(a === role)).map((r) => CV[r]);
