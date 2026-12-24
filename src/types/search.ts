export type SearchClassification =
  | 'ALLOWED'
  | 'GREETING'
  | 'OUT_OF_SCOPE'
  | 'SECURITY_VIOLATION'
  | 'MIXED'
  | 'AMBIGUOUS';

export interface SearchLink {
  label: string;
  url: string;
  kind: 'github' | 'live' | 'linkedin' | 'leetcode' | 'company' | 'resume' | 'section' | 'email' | 'whatsapp';
}

export interface SearchProjectResult {
  id: string;
  title: string;
  githubUrl: string | null;
  liveUrl: string | null;
  sectionAnchor: string;
}

export interface SearchSectionResult {
  label: string;
  anchor: string;
  summary: string;
}

export interface SearchApiResponse {
  query: string;
  classification: SearchClassification;
  allowed: boolean;
  answer: string;
  scopeNote: string | null;
  unavailable: boolean;
  showResume: boolean;
  resumeUrl: string | null;
  projects: SearchProjectResult[];
  skills: string[];
  links: SearchLink[];
  sections: SearchSectionResult[];
  relatedQueries: string[];
}

export interface SearchTurn {
  role: 'user' | 'assistant';
  content: string;
}
