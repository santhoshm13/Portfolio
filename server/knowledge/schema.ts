export type KnowledgeVisibility = 'PUBLIC' | 'PRIVATE';

export type KnowledgeCategory =
  | 'profile'
  | 'education'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'internships'
  | 'hackathons'
  | 'achievements'
  | 'certifications'
  | 'competitive_programming'
  | 'career_goals'
  | 'public_links'
  | 'approved_contact';

export type RecordStatus = 'completed' | 'ongoing' | 'planned' | 'active' | 'historical';

export interface KnowledgeLink {
  label: string;
  url: string;
  kind: 'github' | 'live' | 'linkedin' | 'leetcode' | 'company' | 'resume' | 'section' | 'email' | 'whatsapp';
}

export interface KnowledgeRecord {
  id: string;
  category: KnowledgeCategory;
  title: string;
  description: string;
  source: string;
  visibility: KnowledgeVisibility;
  links: KnowledgeLink[];
  status?: RecordStatus;
  highlights?: string[];
  technologies?: string[];
  tags?: string[];
  sectionAnchor?: string;
  period?: string;
  organization?: string;
  location?: string;
  discrepancyNote?: string;
}

export interface PublicKnowledgeRecord extends KnowledgeRecord {
  visibility: 'PUBLIC';
}

export type QueryClassification =
  | 'ALLOWED'
  | 'GREETING'
  | 'OUT_OF_SCOPE'
  | 'SECURITY_VIOLATION'
  | 'MIXED'
  | 'AMBIGUOUS';

export interface ClassifierDecision {
  classification: QueryClassification;
  allowed: boolean;
  sanitized_query: string | null;
  reason: string;
}

export interface SearchProjectCard {
  id: string;
  title: string;
  status: RecordStatus;
  description: string;
  highlights: string[];
  technologies: string[];
  githubUrl: string | null;
  liveUrl: string | null;
  source: string;
  sectionAnchor: string;
  discrepancyNote?: string;
}

export interface SearchSectionMatch {
  label: string;
  anchor: string;
  summary: string;
}

export interface SearchSourceRef {
  id: string;
  category: KnowledgeCategory;
  title: string;
  source: string;
  status?: RecordStatus;
}

export interface SearchResponsePayload {
  query: string;
  classification: QueryClassification;
  allowed: boolean;
  answer: string;
  mode: 'ai' | 'deterministic' | 'policy';
  scopeNote: string | null;
  unavailable: boolean;
  showResume: boolean;
  resumeUrl: string | null;
  projects: SearchProjectCard[];
  skills: string[];
  links: KnowledgeLink[];
  sections: SearchSectionMatch[];
  sources: SearchSourceRef[];
  recordIds: string[];
  relatedQueries: string[];
  cached: boolean;
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}
