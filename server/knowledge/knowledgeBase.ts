import type { KnowledgeRecord } from './schema.ts';
import { PRIVATE_RECORDS } from './privateRecords.ts';

if ('window' in globalThis) {
  throw new Error('server/knowledge/knowledgeBase.ts must never be imported in browser code.');
}

/**
 * Centralized single source of truth for santhosh.exe.
 * Every record includes a unique id, category, title, verified description,
 * source, explicit visibility ('PUBLIC' | 'PRIVATE'), relevant links, and status.
 *
 * No unverified URLs, invented achievements, or unapproved personal contact details
 * are marked PUBLIC.
 */
const PUBLIC_ONLY_RECORDS: readonly KnowledgeRecord[] = [
  // ── PROFILE ──────────────────────────────────────────────────────────────────
  {
    id: 'prof-identity',
    category: 'profile',
    title: 'Santhosh M — Overview',
    description:
      'Santhosh M is a Computer Science Engineering student at Chennai Institute of Technology (2025–2029, CGPA 9.08) focused on software development, full-stack web engineering, problem solving, and applied AI/ML. Known as a Software Developer | Problem Solver | Builder, he builds practical software products and participates actively in hackathons and competitive programming.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    location: 'Chennai, Tamil Nadu, India',
    sectionAnchor: '#about',
    highlights: [
      'Bachelor of Engineering in Computer Science Engineering at Chennai Institute of Technology (CGPA: 9.08).',
      'Full Stack Development Intern experience at Cloudstier Solutions, Tirupattur.',
      'Built full-stack and AI-powered platforms including DataGenie, Cognivue, Queue Cure \'26, CiviConnect, Sakhi, FleetX, and TN Tourism / TRAVEL_TN.',
      'Participated in 20+ hackathons, challenges, and symposiums.',
    ],
    tags: ['who is', 'about', 'bio', 'summary', 'introduction', 'profile', 'developer', 'student', 'santhosh'],
    links: [
      { label: 'About Section', url: '#about', kind: 'section' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13', kind: 'github' },
      { label: 'LinkedIn', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
      { label: 'LeetCode', url: 'https://leetcode.com/u/SANTHOSH_M13/', kind: 'leetcode' },
    ],
  },
  {
    id: 'prof-resume',
    category: 'profile',
    title: 'Public Resume of Santhosh M',
    description:
      'Santhosh M\'s publicly approved resume summarizes his education (B.E. CSE, Chennai Institute of Technology, CGPA 9.08), Cloudstier Solutions internship training, key projects (DataGenie, TRAVEL_TN, CiviConnect), technical skills, Diploma in Computer Applications, and hackathon finalist recognitions, with approved email, WhatsApp, GitHub, LinkedIn, and LeetCode links.',
    source: 'Public Resume PDF (based on Uploaded Resume PDF, 2026)',
    visibility: 'PUBLIC',
    status: 'active',
    sectionAnchor: '#search',
    tags: ['resume', 'cv', 'pdf', 'download', 'qualifications', 'summary'],
    links: [
      { label: 'View Public Resume (PDF)', url: '/santhosh-m-resume-public.pdf', kind: 'resume' },
      { label: 'LinkedIn Profile', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
      { label: 'GitHub Profile', url: 'https://github.com/santhoshm13', kind: 'github' },
    ],
  },

  // ── EDUCATION ────────────────────────────────────────────────────────────────
  {
    id: 'edu-cit-be',
    category: 'education',
    title: 'B.E. in Computer Science Engineering — Chennai Institute of Technology',
    description:
      'Santhosh M is pursuing a Bachelor of Engineering in Computer Science Engineering at Chennai Institute of Technology (2025–2029) with a cumulative GPA of 9.08.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'ongoing',
    organization: 'Chennai Institute of Technology',
    location: 'Chennai, Tamil Nadu, India',
    period: '2025 — 2029',
    sectionAnchor: '#education',
    highlights: [
      'Degree: Bachelor of Engineering (B.E.), Computer Science Engineering',
      'CGPA: 9.08',
      'Timeline: 2025 — 2029 (Pursuing)',
    ],
    tags: ['education', 'college', 'degree', 'cit', 'chennai institute of technology', 'cgpa', 'gpa', 'academic', 'university', 'cse'],
    links: [{ label: 'Education Section', url: '#education', kind: 'section' }],
  },
  {
    id: 'edu-sysoft-dca',
    category: 'education',
    title: 'Diploma in Computer Applications (DCA) — Sysoft Institution',
    description:
      'Completed a 6-month Diploma in Computer Applications (DCA) from Sysoft Institution, Tirupattur.',
    source: 'Existing Portfolio (Education) & Uploaded Resume PDF (Certificates & Achievements)',
    visibility: 'PUBLIC',
    status: 'completed',
    organization: 'Sysoft Institution, Tirupattur',
    period: '6 months duration',
    sectionAnchor: '#education',
    tags: ['dca', 'diploma', 'sysoft', 'computer applications', 'education', 'certification'],
    discrepancyNote:
      'Listed under Education in the existing portfolio and under Certificates & Achievements in the resume.',
    links: [{ label: 'Education Section', url: '#education', kind: 'section' }],
  },

  // ── SKILLS ───────────────────────────────────────────────────────────────────
  {
    id: 'skill-languages',
    category: 'skills',
    title: 'Programming Languages',
    description:
      'Santhosh M works with C, C++, SQL, Python, JavaScript, and TypeScript (TypeScript used across React projects such as CiviConnect and Cognivue), along with Java noted in the TRAVEL_TN / TN Tourism project.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: ['C', 'C++', 'SQL', 'Python', 'JavaScript', 'TypeScript', 'Java'],
    sectionAnchor: '#skills',
    tags: ['skills', 'languages', 'programming', 'tech stack', 'technologies', 'coding', 'c++', 'python', 'sql', 'javascript', 'java'],
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-web',
    category: 'skills',
    title: 'Web & Backend Development',
    description:
      'Frontend and backend web development using React.js, HTML, CSS, JavaScript, Tailwind CSS, Node.js, Express.js, REST APIs, Socket.io, FastAPI (used in Cognivue), Spring Boot / Spring Data JPA / Spring Security / JWT (listed in TRAVEL_TN on the resume), and Prisma.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: [
      'React.js',
      'HTML',
      'CSS',
      'JavaScript',
      'Tailwind CSS',
      'Node.js',
      'Express.js',
      'REST APIs',
      'Socket.io',
      'FastAPI',
      'Spring Boot',
      'JWT',
      'Prisma',
    ],
    sectionAnchor: '#skills',
    tags: ['web', 'frontend', 'backend', 'full-stack', 'react', 'node', 'express', 'api', 'tailwind', 'spring boot', 'skills', 'technologies'],
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-databases',
    category: 'skills',
    title: 'Databases & Cloud Services',
    description:
      'Relational and NoSQL database experience covering MySQL, PostgreSQL, MongoDB / MongoDB Atlas, Supabase (used in Cognivue), and Firebase.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: ['MySQL', 'PostgreSQL', 'MongoDB Atlas', 'Supabase', 'Firebase'],
    sectionAnchor: '#skills',
    tags: ['database', 'sql', 'mysql', 'postgresql', 'mongodb', 'firebase', 'supabase', 'skills', 'technologies'],
    discrepancyNote:
      'PostgreSQL and Firebase are listed on the resume and project highlights; the Skills page of the existing portfolio lists MySQL and MongoDB Atlas.',
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-ai-ml',
    category: 'skills',
    title: 'AI & Machine Learning',
    description:
      'Applied AI and machine learning tooling including TensorFlow, MobileNetV2, OpenCV, Gemini Vision API, Gemini API, multi-provider AI fallback (Gemini, Groq, OpenRouter in DataGenie), Gemini function-calling (in Sakhi), and Google Colab.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: [
      'TensorFlow',
      'MobileNetV2',
      'OpenCV',
      'Gemini API',
      'Gemini Vision API',
      'Groq',
      'OpenRouter',
      'Google Colab',
    ],
    sectionAnchor: '#skills',
    tags: ['ai', 'ml', 'machine learning', 'tensorflow', 'opencv', 'gemini', 'llm', 'agentic', 'skills', 'technologies'],
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-cs-core',
    category: 'skills',
    title: 'Core Computer Science Fundamentals',
    description:
      'Strong academic and practical grounding in Data Structures and Algorithms (DSA) and Object-Oriented Programming (OOP).',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: ['Data Structures & Algorithms (DSA)', 'Object-Oriented Programming (OOP)'],
    sectionAnchor: '#skills',
    tags: ['dsa', 'oop', 'algorithms', 'data structures', 'fundamentals', 'computer science', 'skills'],
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-tools',
    category: 'skills',
    title: 'Developer Tools & Mapping',
    description:
      'Engineering tools including Git, GitHub, Visual Studio Code, Docker / Docker Compose (listed in resume), OpenStreetMap, Leaflet, Google Maps, and Vercel.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: ['Git', 'GitHub', 'Visual Studio Code', 'Docker', 'OpenStreetMap', 'Leaflet', 'Google Maps'],
    sectionAnchor: '#skills',
    tags: ['tools', 'git', 'github', 'docker', 'vscode', 'leaflet', 'openstreetmap', 'skills', 'technologies'],
    discrepancyNote:
      'Docker is included in the resume skills section but not in the existing portfolio Skills section.',
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },
  {
    id: 'skill-soft',
    category: 'skills',
    title: 'Soft Skills',
    description: 'Communication, Problem Solving, and Leadership.',
    source: 'Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'active',
    technologies: ['Communication', 'Problem Solving', 'Leadership'],
    sectionAnchor: '#skills',
    tags: ['soft skills', 'communication', 'leadership', 'problem solving', 'skills'],
    links: [{ label: 'Skills Section', url: '#skills', kind: 'section' }],
  },

  // ── PROJECTS ─────────────────────────────────────────────────────────────────
  {
    id: 'proj-datagenie',
    category: 'projects',
    title: 'DataGenie',
    description:
      'An AI-powered data analysis platform where users upload CSV/Excel files and ask natural-language questions to generate insights and charts. Designed with multi-provider AI fallback across Gemini, Groq, and OpenRouter with rate-limit handling, Google OAuth via Firebase Authentication, PostgreSQL chat storage, and export to Google Sheets and Drive.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Natural-language querying over uploaded CSV/Excel datasets to generate insights and charts.',
      'Multi-provider AI fallback across Gemini, Groq, and OpenRouter with rate-limit handling for reliability.',
      'Google OAuth with Firebase Authentication, PostgreSQL chat storage, and export to Google Sheets and Drive.',
      'Deployed live on Vercel with responsive UI analytics dashboards.',
    ],
    technologies: ['React', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL', 'Prisma', 'Firebase', 'Gemini API', 'Tailwind CSS', 'Vercel'],
    tags: ['project', 'datagenie', 'data', 'analytics', 'ai', 'csv', 'excel', 'gemini', 'groq', 'openrouter', 'postgresql', 'prisma'],
    discrepancyNote:
      'Existing portfolio lists React, TypeScript, Tailwind CSS, Vercel, AI & Data APIs, and REST APIs; the resume additionally specifies Node.js, Express.js, PostgreSQL, Prisma, Firebase, and Gemini API.',
    links: [
      { label: 'Live Demo', url: 'https://datagenie-eight.vercel.app/', kind: 'live' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13/data-genie', kind: 'github' },
    ],
  },
  {
    id: 'proj-cognivue',
    category: 'projects',
    title: 'Cognivue',
    description:
      'An AI-powered product data enrichment platform that transforms raw product catalog data into structured, validated, and enriched product information using a FastAPI/Python backend, Supabase PostgreSQL database, and React + TypeScript frontend.',
    source: 'Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Automates product classification, brand/manufacturer matching, attribute extraction, and LOV/UOM validation.',
      'Computes data confidence scores, generates AI marketing copy, and exports standardized 252-column CSV/Excel catalog datasets.',
      'Built with FastAPI/Python, Supabase PostgreSQL, React, TypeScript, Vite, and Tailwind CSS.',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'FastAPI', 'Python', 'PostgreSQL', 'Supabase', 'AI/LLM Services', 'Tailwind CSS'],
    tags: ['project', 'cognivue', 'product', 'enrichment', 'llm', 'fastapi', 'python', 'supabase', 'postgresql'],
    links: [
      { label: 'Live Demo', url: 'https://cognivue-1.onrender.com/', kind: 'live' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13/cognivue', kind: 'github' },
    ],
  },
  {
    id: 'proj-queuecure',
    category: 'projects',
    title: "Queue Cure '26",
    description:
      'A real-time hospital OPD queue management system designed to make patient waiting more organized, transparent, and accessible using React, Node.js, Express.js, MySQL, and Socket.io.',
    source: 'Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Real-time OPD queue synchronization with Socket.io, Node.js, Express.js, React, and MySQL.',
      'Multilingual voice announcements in 10 regional Indian languages with sequential PA-style announcements.',
      'Dynamic wait-time estimation, password-protected reception console, live lobby display, daily queue reset, and history tracking.',
    ],
    technologies: ['React', 'Node.js', 'Express.js', 'MySQL', 'Socket.io'],
    tags: ['project', 'queue cure', 'hospital', 'healthcare', 'realtime', 'socket.io', 'mysql', 'opd'],
    links: [
      { label: 'Live Demo', url: 'https://queue-cure-26-123900670640.asia-southeast1.run.app/', kind: 'live' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13/QUEUE-CURE', kind: 'github' },
    ],
  },
  {
    id: 'proj-civiconnect',
    category: 'projects',
    title: 'CiviConnect',
    description:
      'An AI-powered civic issue reporting and resolution platform connecting citizens and officials to report, track, and resolve potholes, garbage, water leaks, and streetlight failures. Features geo-tagged reporting with Leaflet/OpenStreetMap, community verification, a gamified leaderboard, JWT authentication, and Gemini Vision API issue classification.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Role-based dashboards for citizens and government officials (Collectors, Mayors, and MLAs) with district- and constituency-wise tracking.',
      'Geo-tagged issue reporting with Leaflet/OpenStreetMap, community verification, gamified leaderboard, and JWT authentication.',
      'Integrates Gemini / Gemini Vision API for automatic image-based issue classification.',
    ],
    technologies: [
      'React',
      'TypeScript',
      'Node.js',
      'Express.js',
      'MongoDB Atlas',
      'JWT',
      'Gemini Vision API',
      'OpenStreetMap',
      'Leaflet',
      'Tailwind CSS',
    ],
    tags: ['project', 'civiconnect', 'civic', 'pothole', 'leaflet', 'openstreetmap', 'gemini', 'jwt', 'mongodb', 'typescript'],
    discrepancyNote:
      'Existing portfolio lists MongoDB Atlas and Gemini Vision API; the resume lists TypeScript, JWT, and Gemini API without MongoDB Atlas.',
    links: [
      { label: 'Live Demo', url: 'https://civiconnect-123900670640.asia-southeast1.run.app/', kind: 'live' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13/CIVICONNECT', kind: 'github' },
    ],
  },
  {
    id: 'proj-sakhi',
    category: 'projects',
    title: 'Sakhi',
    description:
      "An agentic AI healthcare companion dedicated to women's menstrual healthcare and pregnancy care, built at the Vibe2Vision hackathon with team FAB4 using Gemini function-calling.",
    source: 'Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Built at the Vibe2Vision hackathon with team FAB4.',
      'Uses Gemini function-calling for cycle tracking, symptom logging, and pregnancy milestone guidance.',
      'Proactive agentic workflows for wellness reminders and health insights.',
    ],
    technologies: ['Gemini Function Calling', 'Agentic AI', 'React', 'Python / Node', 'REST APIs'],
    tags: ['project', 'sakhi', 'women health', 'agentic ai', 'gemini', 'vibe2vision', 'hackathon', 'fab4'],
    links: [{ label: 'GitHub', url: 'https://github.com/balajisabk32-cmd/FAB4-v2v', kind: 'github' }],
  },
  {
    id: 'proj-fleetx',
    category: 'projects',
    title: 'FleetX',
    description:
      'A full-stack transport and logistics management platform centralizing vehicle, driver, trip, maintenance, and expense management into a single dashboard.',
    source: 'Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#projects',
    highlights: [
      'Manages active fleets, driver allocations, live trip dispatches, and maintenance logs.',
      'Includes modules for expense monitoring, fuel audit logs, and vehicle health metrics.',
      'High-contrast operational dashboard for dispatch scheduling and reporting.',
    ],
    technologies: ['React', 'Node.js', 'Express.js', 'REST APIs', 'Database Management'],
    tags: ['project', 'fleetx', 'logistics', 'transport', 'fleet', 'dashboard', 'full-stack'],
    links: [{ label: 'GitHub', url: 'https://github.com/balajisabk32-cmd/FleetX', kind: 'github' }],
  },
  {
    id: 'proj-tntourism',
    category: 'projects',
    title: 'TRAVEL_TN / TN Tourism',
    description:
      'A full-stack Tamil Nadu tourism guide helping users discover attractions and accommodations across districts. It uses React, Spring Boot, MySQL, Leaflet and Docker Compose.',
    source: 'Uploaded Resume PDF (2026) & Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'ongoing',
    sectionAnchor: '#projects',
    highlights: [
      'District-wise tourism attractions and nearby hotel discovery across Tamil Nadu.',
      'The project uses React, Spring Boot, Java, MySQL, Spring Data JPA, Spring Security/JWT, Leaflet, Google Maps, Firebase, and Docker Compose.',
      'The public demo is in development.',
    ],
    technologies: ['React', 'Spring Boot', 'Java', 'MySQL', 'Spring Data JPA', 'Spring Security', 'JWT', 'Leaflet', 'Google Maps', 'Firebase', 'Docker'],
    tags: ['project', 'travel_tn', 'tn tourism', 'tamil nadu', 'java', 'spring boot', 'docker', 'mysql', 'leaflet'],
    links: [{ label: 'Projects Section', url: '#projects', kind: 'section' }],
  },

  // ── EXPERIENCE & INTERNSHIPS ─────────────────────────────────────────────────
  {
    id: 'exp-cloudstier',
    category: 'experience',
    title: 'Full Stack Development Intern — Cloudstier Solutions',
    description:
      'Santhosh completed full-stack development training at Cloudstier Solutions in Tirupattur from 26 October to 26 November 2026. He worked with React.js, Node.js and MySQL.',
    source: 'Uploaded Resume PDF (2026) & Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    organization: 'Cloudstier Solutions Pvt. Ltd.',
    location: 'Tirupattur, Tamil Nadu, India',
    period: '26 Oct 2026 – 26 Nov 2026',
    sectionAnchor: '#experience',
    highlights: [
      'Internship training in React.js, Node.js, and MySQL (resume).',
      'Practical industry exposure to frontend development, backend development, web applications, and real-world software workflows.',
    ],
    technologies: ['React.js', 'Node.js', 'MySQL', 'Frontend Development', 'Backend Development', 'Web Applications'],
    tags: ['experience', 'internship', 'intern', 'cloudstier', 'work', 'tirupattur', 'full stack'],
    links: [
      { label: 'Cloudstier Solutions', url: 'https://www.cloudstier.com/', kind: 'company' },
      { label: 'Experience Section', url: '#experience', kind: 'section' },
    ],
  },
  {
    id: 'int-cloudstier',
    category: 'internships',
    title: 'Internship Training Summary — Cloudstier Solutions',
    description:
      'Completed Full Stack Development internship training at Cloudstier Solutions in Tirupattur (26 Oct 2026 – 26 Nov 2026 per resume) covering React.js, Node.js, MySQL, server-side development, and relational databases.',
    source: 'Uploaded Resume PDF (2026) & Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    organization: 'Cloudstier Solutions, Tirupattur',
    period: '26 Oct 2026 – 26 Nov 2026',
    sectionAnchor: '#experience',
    technologies: ['React.js', 'Node.js', 'MySQL'],
    tags: ['internship', 'intern', 'training', 'cloudstier', 'experience'],
    links: [
      { label: 'Cloudstier Solutions', url: 'https://www.cloudstier.com/', kind: 'company' },
      { label: 'Experience Section', url: '#experience', kind: 'section' },
    ],
  },

  // ── HACKATHONS ───────────────────────────────────────────────────────────────
  {
    id: 'hack-finalists',
    category: 'hackathons',
    title: 'Hackathon Finalist Recognitions',
    description:
      'Santhosh M was a finalist in Odoo Hackathon 2026, Reflow Hackathon 2026, and LT Hackfest.',
    source: 'Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#hackathons',
    highlights: [
      'Finalist — Odoo Hackathon 2026',
      'Finalist — Reflow Hackathon 2026',
      'Finalist — LT Hackfest',
    ],
    tags: ['hackathon', 'finalist', 'odoo', 'reflow', 'lt hackfest', 'achievement', 'competition'],
    links: [{ label: 'Hackathons Section', url: '#hackathons', kind: 'section' }],
  },
  {
    id: 'hack-overview',
    category: 'hackathons',
    title: 'Hackathons, Challenges & Symposiums (20+ Events)',
    description:
      'Active participant across 21 hackathons, engineering challenges, and symposiums: Reflow Hackathon 2026, Samsung Solve for Tomorrow, SBI Hackathon @GFF 2026, Flipkart GRiD 8.0, Adobe University Hackathon, Queue Cure, Datathon, Made in India 2026, Vibe 2 Ship, Vibe2Vision, XR Innovation Challenge, Tally CodeBrewers, AeroThon, Odoo Hackathon, Xploit X, ChatGPT Codex Hackathon, Zero to One Hackathon, Hack Nexus, LT Hackfest 2026, Rajasthani Language Model Hackathon, and a National Level Symposium at Loyola ICAM College.',
    source: 'Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#hackathons',
    highlights: [
      '17 hackathons spanning AI, fintech, healthcare, aerospace, ERP, cybersecurity, and product sprints.',
      '2 innovation/tech challenges: Samsung Solve for Tomorrow and XR Innovation Challenge.',
      '1 national symposium: National Level Symposium at Loyola ICAM College.',
    ],
    tags: ['hackathon', 'hackathons', 'competition', 'events', 'samsung', 'flipkart', 'adobe', 'sbi', 'vibe2vision', 'symposium', 'tally', 'aerothon', 'codex', 'loyola'],
    links: [{ label: 'Hackathons Section', url: '#hackathons', kind: 'section' }],
  },

  // ── ACHIEVEMENTS ─────────────────────────────────────────────────────────────
  {
    id: 'ach-summary',
    category: 'achievements',
    title: 'Key Achievements',
    description:
      'Highlights from Santhosh M\'s documented record include being a finalist in Odoo Hackathon 2026, Reflow Hackathon 2026, and LT Hackfest, maintaining a 9.08 CGPA in B.E. CSE at Chennai Institute of Technology, and participating in 20+ hackathons and competitions.',
    source: 'Uploaded Resume PDF (2026) & Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'active',
    sectionAnchor: '#hackathons',
    highlights: [
      'Finalist: Odoo Hackathon 2026, Reflow Hackathon 2026, LT Hackfest (resume).',
      '9.08 CGPA in B.E. Computer Science Engineering at Chennai Institute of Technology.',
      '20+ hackathons, challenges, and symposiums attended.',
      'National Cadet Corps (NCC) background during school years.',
    ],
    tags: ['achievement', 'achievements', 'awards', 'highlights', 'leetcode', 'finalist', 'cgpa', 'accomplishments'],
    links: [
      { label: 'LeetCode Profile', url: 'https://leetcode.com/u/SANTHOSH_M13/', kind: 'leetcode' },
      { label: 'Hackathons Section', url: '#hackathons', kind: 'section' },
    ],
  },

  // ── COMPETITIVE PROGRAMMING ──────────────────────────────────────────────────
  {
    id: 'cp-leetcode',
    category: 'competitive_programming',
    title: 'Competitive Programming & Problem Solving — LeetCode',
    description:
      'Santhosh M actively practices Data Structures and Algorithms (DSA) on LeetCode (handle: SANTHOSH_M13).',
    source: 'Uploaded Resume PDF (2026) & Existing Portfolio',
    visibility: 'PUBLIC',
    status: 'active',
    sectionAnchor: '#skills',
    highlights: [
      'Primary problem-solving foundations: C++, C, Python, SQL, DSA, and OOP.',
      'Also participated in algorithm-focused events such as Tally CodeBrewers and Datathon.',
    ],
    technologies: ['C++', 'C', 'Python', 'SQL', 'DSA'],
    tags: ['leetcode', 'competitive programming', 'dsa', 'algorithms', 'problem solving', 'coding'],
    links: [{ label: 'LeetCode (SANTHOSH_M13)', url: 'https://leetcode.com/u/SANTHOSH_M13/', kind: 'leetcode' }],
  },

  // ── CERTIFICATIONS ───────────────────────────────────────────────────────────
  {
    id: 'cert-all',
    category: 'certifications',
    title: 'Verified Certifications & Credentials',
    description:
      'Documented certifications and credentials for Santhosh M span AWS, Google Cloud/Simplilearn, Cisco Networking Academy, Sysoft Institution, and NCC, plus a 6-month Diploma in Computer Applications.',
    source: 'Existing Portfolio & Uploaded Resume PDF (2026)',
    visibility: 'PUBLIC',
    status: 'completed',
    sectionAnchor: '#certifications',
    highlights: [
      'Introduction to Generative AI – Art of the Possible — AWS Training & Certification (Issued August 23, 2026).',
      'Introduction to Generative AI Studio — Simplilearn (Powered by Google Cloud).',
      'Gen AI Powered Data Analytics Job Simulation — Job Simulation & Analytics Program.',
      'All Programming Languages Course — Sysoft Institution, Tirupattur.',
      'Python Essentials 1 & 2 — Cisco Networking Academy.',
      'Diploma in Computer Applications (DCA, 6 months) — Sysoft Institution.',
      'National Cadet Corps (NCC) — School Time (Leadership & Discipline).',
    ],
    tags: ['certifications', 'certificates', 'credentials', 'aws', 'google cloud', 'simplilearn', 'cisco', 'python', 'sysoft', 'ncc', 'generative ai'],
    discrepancyNote:
      'The 1-page resume lists Diploma in Computer Applications [Sysoft] (6 months); the existing portfolio lists 6 additional certifications.',
    links: [{ label: 'Certifications Section', url: '#certifications', kind: 'section' }],
  },

  // ── CAREER GOALS ─────────────────────────────────────────────────────────────
  {
    id: 'goal-career',
    category: 'career_goals',
    title: 'Career Interests & Goals',
    description:
      'Santhosh M is preparing to begin his professional software engineering journey where he can contribute to an engineering team, take on meaningful real-world challenges, learn from experienced engineers, and grow into a dependable software developer focused on full-stack engineering and applied AI/ML.',
    source: 'Existing Portfolio (About Section)',
    visibility: 'PUBLIC',
    status: 'planned',
    sectionAnchor: '#about',
    tags: ['career', 'goals', 'future', 'opportunities', 'interests', 'roles', 'software engineer'],
    links: [
      { label: 'About Section', url: '#about', kind: 'section' },
      { label: 'LinkedIn', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
    ],
  },

  // ── PUBLIC LINKS ─────────────────────────────────────────────────────────────
  {
    id: 'link-profiles',
    category: 'public_links',
    title: 'Approved Public Profiles & Links',
    description:
      'Official public developer profiles and contact links for Santhosh M include GitHub (santhoshm13), LinkedIn (santhosh-m-332962381), LeetCode (SANTHOSH_M13), email (santhoshmohan1323@gmail.com), and phone/WhatsApp (+91 8438130823), plus his public resume PDF.',
    source: 'Existing Portfolio & User-Approved Contact',
    visibility: 'PUBLIC',
    status: 'active',
    sectionAnchor: '#contact',
    tags: ['links', 'github', 'linkedin', 'leetcode', 'email', 'mail', 'phone', 'whatsapp', 'social', 'profile', 'url', 'website'],
    links: [
      { label: 'Email (santhoshmohan1323@gmail.com)', url: 'mailto:santhoshmohan1323@gmail.com', kind: 'email' },
      { label: 'WhatsApp (+91 8438130823)', url: 'https://wa.me/918438130823', kind: 'whatsapp' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13', kind: 'github' },
      { label: 'LinkedIn', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
      { label: 'LeetCode', url: 'https://leetcode.com/u/SANTHOSH_M13/', kind: 'leetcode' },
      { label: 'Public Resume (PDF)', url: '/santhosh-m-resume-public.pdf', kind: 'resume' },
    ],
  },

  // ── APPROVED CONTACT ─────────────────────────────────────────────────────────
  {
    id: 'contact-approved',
    category: 'approved_contact',
    title: 'Publicly Approved Contact Channels',
    description:
      'For opportunities, collaborations, or inquiries, visitors can email Santhosh M at santhoshmohan1323@gmail.com, message him on WhatsApp at +91 8438130823, connect via LinkedIn or GitHub, or visit the Contact section. Residential addresses and other confidential personal details remain private.',
    source: 'Explicitly Approved by Santhosh M',
    visibility: 'PUBLIC',
    status: 'active',
    sectionAnchor: '#contact',
    tags: ['contact', 'reach', 'connect', 'email', 'mail', 'gmail', 'phone', 'mobile', 'number', 'whatsapp', 'linkedin', 'collaborate', 'hire', 'message'],
    links: [
      { label: 'Email (santhoshmohan1323@gmail.com)', url: 'mailto:santhoshmohan1323@gmail.com', kind: 'email' },
      { label: 'WhatsApp (+91 8438130823)', url: 'https://wa.me/918438130823', kind: 'whatsapp' },
      { label: 'LinkedIn', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
      { label: 'GitHub', url: 'https://github.com/santhoshm13', kind: 'github' },
      { label: 'Portfolio Contact Section', url: '#contact', kind: 'section' },
    ],
  },
];

/**
 * Combined server-only knowledge base containing BOTH PUBLIC and PRIVATE records.
 * Consumers MUST go through server/knowledge/filter.ts so PRIVATE records are
 * always stripped before retrieval, caching, or AI context construction.
 */
export const ALL_KNOWLEDGE_RECORDS: readonly KnowledgeRecord[] = Object.freeze([
  ...PUBLIC_ONLY_RECORDS,
  ...PRIVATE_RECORDS,
]);
