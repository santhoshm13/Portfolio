import type {
  KnowledgeCategory,
  KnowledgeLink,
  PublicKnowledgeRecord,
  SearchProjectCard,
  SearchSectionMatch,
  SearchSourceRef,
} from '../knowledge/schema.ts';
import { getPublicKnowledgeBase } from '../knowledge/filter.ts';

if ('window' in globalThis) {
  throw new Error('server/search/retriever.ts must never be imported in browser code.');
}

export interface RetrievalResult {
  records: PublicKnowledgeRecord[];
  projects: SearchProjectCard[];
  skills: string[];
  links: KnowledgeLink[];
  sections: SearchSectionMatch[];
  sources: SearchSourceRef[];
  recordIds: string[];
  showResume: boolean;
  resumeUrl: string | null;
  relatedQueries: string[];
  intent:
    | 'profile'
    | 'projects'
    | 'skills'
    | 'experience'
    | 'hackathons'
    | 'achievements'
    | 'education'
    | 'certifications'
    | 'competitive'
    | 'resume'
    | 'links'
    | 'contact'
    | 'career'
    | 'unavailable'
    | 'general';
}

const SECTION_LABELS: Record<string, string> = {
  '#search': 'santhosh.exe',
  '#about': 'About',
  '#skills': 'Skills',
  '#experience': 'Experience',
  '#projects': 'Projects',
  '#hackathons': 'Hackathons & Competitions',
  '#education': 'Education',
  '#certifications': 'Certifications',
  '#contact': 'Contact',
};

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'of', 'to', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'and', 'or',
  'his', 'he', 'him', 'santhosh', 'm', 'me', 'my', 'tell', 'show', 'give', 'list',
  'about', 'what', 'which', 'who', 'where', 'when', 'how', 'does', 'do', 'did',
  'can', 'you', 'please', 'have', 'has', 'had', 'any', 'all', 'some', 'more',
  'explain', 'explore', 'view', 'describe', 'info', 'information', 'details',
  'use', 'uses', 'used', 'using', 'know', 'knows', 'work', 'works', 'worked',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 0 && !STOPWORDS.has(tok));
}

function detectIntent(query: string): RetrievalResult['intent'] {
  const q = query.toLowerCase();

  // Explicit check for undocumented personal questions (e.g., salary, age, GPA in high school, favorite movie)
  if (
    /\b(salary|compensation|ctc|pay|wage|stipend|expected\s+salary|age|birthday|born|height|weight|married|girlfriend|religion|caste|cgpa\s+in\s+(10th|12th|school)|10th\s+marks|12th\s+marks|hsc|sslc|favorite\s+(movie|food|song|color|actor|book)|hobbies)\b/i.test(
      q,
    )
  ) {
    return 'unavailable';
  }

  if (/\b(resume|cv|pdf|download\s+resume)\b/i.test(q)) return 'resume';
  if (/\b(who\s+is|who's|introduce|introduction|about\s+santhosh|about\s+him|overview|bio|profile|background|qui\s+est|quién\s+es|wer\s+ist|कौन\s+हैं|யார்)\b/i.test(q)) return 'profile';
  if (/\b(hackathon|hackathons|competition|competitions|symposium|finalist|odoo|reflow|lt\s*hackfest|flipkart|adobe|samsung|sbi|vibe2vision|aerothon|tally|codex)\b/i.test(q)) return 'hackathons';
  if (/\b(leetcode|competitive\s+programming|dsa\s+problems|problem\s+solving\s+stats|coding\s+profile)\b/i.test(q)) return 'competitive';
  if (/\b(achievement|achievements|award|awards|accomplishment|accomplishments|milestone|milestones)\b/i.test(q)) return 'achievements';
  if (/\b(certification|certifications|certificate|certificates|credential|credentials|aws|cisco|simplilearn|ncc)\b/i.test(q)) return 'certifications';
  if (/\b(education|college|university|degree|cit|chennai\s+institute|cgpa|gpa|academic|diploma|dca|sysoft|studying|study)\b/i.test(q)) return 'education';
  if (/\b(experience|intern|internship|internships|cloudstier|job|work\s+history|company|tirupattur)\b/i.test(q)) return 'experience';
  if (/\b(project|projects|built|build|app|apps|application|data\s*genie|cognivue|queue[ -]*cure|civi\s*connect|sakhi|fleet\s*x|travel[ _-]*tn|tn\s*tourism|tamil nadu tourism|portfolio\s+work)\b/i.test(q)) return 'projects';
  if (/\b(skill|skills|tech\s*stack|technolog(?:y|ies)|languages?|frameworks?|tools?|databases?|programming|stack|know)\b/i.test(q)) return 'skills';
  if (/\b(goal|goals|career|future|aspiration|aim|opportunity|opportunities|looking\s+for)\b/i.test(q)) return 'career';
  if (/\b(contact|reach|connect|hire|collaborat|message|email|mail|gmail|phone|mobile|whatsapp|number)\b/i.test(q)) return 'contact';
  if (/\b(github|linkedin|link|links|social|profile\s+url|repo|repositories)\b/i.test(q)) return 'links';

  return 'general';
}

const INTENT_CATEGORY_BOOST: Record<RetrievalResult['intent'], KnowledgeCategory[]> = {
  profile: ['profile', 'education', 'achievements', 'experience'],
  projects: ['projects'],
  skills: ['skills'],
  experience: ['experience', 'internships'],
  hackathons: ['hackathons'],
  achievements: ['achievements', 'hackathons', 'competitive_programming'],
  education: ['education'],
  certifications: ['certifications', 'education'],
  competitive: ['competitive_programming', 'achievements'],
  resume: ['profile', 'education', 'experience', 'projects', 'skills', 'achievements'],
  links: ['public_links', 'approved_contact'],
  contact: ['approved_contact', 'public_links'],
  career: ['career_goals', 'profile'],
  unavailable: [],
  general: ['profile', 'projects', 'skills', 'experience', 'achievements'],
};

function scoreRecord(
  record: PublicKnowledgeRecord,
  queryLower: string,
  tokens: string[],
  intent: RetrievalResult['intent'],
): number {
  let score = 0;
  const titleLower = record.title.toLowerCase();
  const descLower = record.description.toLowerCase();
  const tagsLower = (record.tags ?? []).join(' ').toLowerCase();
  const techLower = (record.technologies ?? []).join(' ').toLowerCase();
  const highlightsLower = (record.highlights ?? []).join(' ').toLowerCase();

  // Exact intent category match
  const boostedCategories = INTENT_CATEGORY_BOOST[intent];
  const boostIdx = boostedCategories.indexOf(record.category);
  if (boostIdx !== -1) {
    score += 12 - boostIdx * 2;
  }

  // Exact project title boost
  if (record.category === 'projects' && queryLower.includes(titleLower.split('/')[0].trim().toLowerCase())) {
    score += 30;
  }
  if (record.id === 'prof-resume' && intent === 'resume') {
    score += 30;
  }

  for (const tag of record.tags ?? []) {
    if (tag.length > 2 && queryLower.includes(tag.toLowerCase())) {
      score += 5;
    }
  }

  for (const token of tokens) {
    if (titleLower.includes(token)) score += 6;
    if (techLower.includes(token)) score += 5;
    if (tagsLower.includes(token)) score += 4;
    if (highlightsLower.includes(token)) score += 2;
    if (descLower.includes(token)) score += 1.5;
  }

  return score;
}

function toProjectCard(record: PublicKnowledgeRecord): SearchProjectCard {
  const github = record.links.find((l) => l.kind === 'github')?.url ?? null;
  const live = record.links.find((l) => l.kind === 'live')?.url ?? null;
  return {
    id: record.id,
    title: record.title,
    status: record.status ?? 'completed',
    description: record.description,
    highlights: record.highlights ?? [],
    technologies: record.technologies ?? [],
    githubUrl: github,
    liveUrl: live,
    source: record.source,
    sectionAnchor: record.sectionAnchor ?? '#projects',
    discrepancyNote: record.discrepancyNote,
  };
}

function buildRelatedQueries(intent: RetrievalResult['intent']): string[] {
  const pools: Record<RetrievalResult['intent'], string[]> = {
    profile: ['Explore his projects', 'What are his technical skills?', 'View his achievements', 'View his resume'],
    projects: ['What are his technical skills?', 'Tell me about DataGenie', 'Explore his hackathon experience', 'View his resume'],
    skills: ['Explain his projects.', 'View his certifications', 'What is his LeetCode experience?', 'View his experience'],
    experience: ['Explain his projects.', 'What are his technical skills?', 'What is his education?', 'View his resume'],
    hackathons: ['View his achievements', 'Tell me about Sakhi', 'Explain his projects.', 'Who is Santhosh M?'],
    achievements: ['Explore his hackathon experience', 'What is his LeetCode experience?', 'View his certifications', 'View his resume'],
    education: ['View his certifications', 'What are his technical skills?', 'View his experience', 'View his resume'],
    certifications: ['What is his education?', 'What are his technical skills?', 'View his achievements', 'Who is Santhosh M?'],
    competitive: ['View his achievements', 'What are his technical skills?', 'Explore his hackathon experience', 'View his resume'],
    resume: ['Explore his projects', 'What are his technical skills?', 'View his achievements', 'View his experience'],
    links: ['Who is Santhosh M?', 'Explore his projects', 'View his resume'],
    contact: ['Who is Santhosh M?', 'View his public links', 'View his resume'],
    career: ['Explore his projects', 'What are his technical skills?', 'View his experience', 'View his resume'],
    unavailable: ['Who is Santhosh M?', 'Explore his projects', 'What are his technical skills?', 'How can I contact him?'],
    general: ['Who is Santhosh M?', 'Explore his projects', 'What are his technical skills?', 'View his achievements'],
  };
  return pools[intent].slice(0, 4);
}

/**
 * Retrieves ONLY PUBLIC records from the centralized knowledge base.
 * Never reads or returns PRIVATE records.
 */
export function retrievePublicRecords(query: string): RetrievalResult {
  const publicRecords = getPublicKnowledgeBase();
  const queryLower = query.toLowerCase();
  const tokens = tokenize(query);
  const intent = detectIntent(query);

  if (intent === 'unavailable') {
    const contactRecord = publicRecords.find((r) => r.id === 'contact-approved');
    return {
      records: contactRecord ? [contactRecord] : [],
      projects: [],
      skills: [],
      links: contactRecord ? contactRecord.links : [],
      sections: [{ label: 'Contact', anchor: '#contact', summary: 'Public ways to connect with Santhosh M.' }],
      sources: [],
      recordIds: contactRecord ? [contactRecord.id] : [],
      showResume: false,
      resumeUrl: null,
      relatedQueries: buildRelatedQueries('unavailable'),
      intent: 'unavailable',
    };
  }

  let selected: PublicKnowledgeRecord[];

  if (intent === 'projects') {
    const aliases: Record<string, RegExp> = {
      'proj-datagenie': /\bdata\s*genie\b/,
      'proj-cognivue': /\bcognivue\b/,
      'proj-queuecure': /\bqueue[ -]*cure\b/,
      'proj-civiconnect': /\bcivi\s*connect\b/,
      'proj-sakhi': /\bsakhi\b/,
      'proj-fleetx': /\bfleet\s*x\b/,
      'proj-tntourism': /\b(travel[ _-]*tn|tn\s*tourism|tamil nadu tourism)\b/,
    };
    const all = publicRecords.filter(r => r.category === 'projects');
    const named = all.filter(r => aliases[r.id]?.test(queryLower));
    selected = named.length ? named : all;
  } else if (intent === 'skills') {
    selected = publicRecords.filter((r) => r.category === 'skills');
  } else if (intent === 'resume') {
    selected = publicRecords.filter((r) =>
      ['prof-resume', 'prof-identity', 'edu-cit-be', 'exp-cloudstier', 'ach-summary'].includes(r.id),
    );
  } else if (intent === 'profile') {
    selected = publicRecords.filter((r) =>
      ['prof-identity', 'edu-cit-be', 'exp-cloudstier', 'ach-summary', 'link-profiles'].includes(r.id),
    );
  } else {
    const scored = publicRecords
      .map((record) => ({ record, score: scoreRecord(record, queryLower, tokens, intent) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    const categories = INTENT_CATEGORY_BOOST[intent];
    selected = scored.filter(({ record }) => intent === 'general' || categories.includes(record.category))
      .slice(0, 7).map((entry) => entry.record);
  }

  // If general query matched nothing strongly, return unavailable rather than fabricating
  if (selected.length === 0) {
    const contactRecord = publicRecords.find((r) => r.id === 'contact-approved');
    return {
      records: contactRecord ? [contactRecord] : [],
      projects: [],
      skills: [],
      links: contactRecord ? contactRecord.links : [],
      sections: [{ label: 'Contact', anchor: '#contact', summary: 'Connect with Santhosh M for more details.' }],
      sources: [],
      recordIds: contactRecord ? [contactRecord.id] : [],
      showResume: false,
      resumeUrl: null,
      relatedQueries: buildRelatedQueries('unavailable'),
      intent: 'unavailable',
    };
  }

  const projects = selected
    .filter((r) => r.category === 'projects')
    .map(toProjectCard);

  const skillSet = new Set<string>();
  for (const r of selected) {
    if (r.category === 'skills' || r.category === 'projects' || r.category === 'competitive_programming') {
      for (const tech of r.technologies ?? []) {
        skillSet.add(tech);
      }
    }
  }

  const linkMap = new Map<string, KnowledgeLink>();
  for (const r of selected) {
    if (r.category === 'projects' || intent === 'skills' || intent === 'general') continue;
    if ((intent === 'profile' || intent === 'resume') && r.category !== 'profile') continue;
    for (const l of r.links) {
      if (intent === 'links' && /\b(github|linkedin|leetcode)\b/.test(queryLower) && !queryLower.includes(l.kind)) continue;
      if (l.kind !== 'section' && l.kind !== 'resume' && !linkMap.has(l.url)) {
        linkMap.set(l.url, l);
      }
    }
  }

  const sectionMap = new Map<string, SearchSectionMatch>();
  for (const r of selected) {
    if (r.sectionAnchor && !sectionMap.has(r.sectionAnchor)) {
      sectionMap.set(r.sectionAnchor, {
        label: SECTION_LABELS[r.sectionAnchor] ?? r.sectionAnchor.replace('#', ''),
        anchor: r.sectionAnchor,
        summary: r.sectionAnchor === '#projects' && projects.length > 1
          ? String(projects.length) + ' projects' : r.title,
      });
    }
  }

  const sources: SearchSourceRef[] = selected.map((r) => ({
    id: r.id,
    category: r.category,
    title: r.title,
    source: r.source,
    status: r.status,
  }));

  const showResume = intent === 'resume' || intent === 'profile' || /\bresume|cv\b/i.test(queryLower);

  return {
    records: selected,
    projects,
    skills: Array.from(skillSet).slice(0, 28),
    links: Array.from(linkMap.values()).slice(0, 8),
    sections: Array.from(sectionMap.values()).slice(0, 5),
    sources,
    recordIds: selected.map((r) => r.id),
    showResume,
    resumeUrl: showResume ? '/santhosh-m-resume-public.pdf' : null,
    relatedQueries: buildRelatedQueries(intent),
    intent,
  };
}
