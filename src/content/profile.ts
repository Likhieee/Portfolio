/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  CONTENT CONFIGURATION — the single source of truth for every word on the site.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Sources (nothing is invented):
 *    • The owner's original résumé (Likhith_Kumar_M_Resume_SWE_Intern.pdf)
 *    • 16 Infosys Springboard certificate PDFs
 *    • GitHub profile https://github.com/Likhieee and each project's README / source
 *  Internship and education dates come from the résumé. Project dates are the month
 *  each repository was published on GitHub.
 *
 *  Assets are picked up automatically at build time:
 *    src/assets/portrait.*        hero photograph
 *    src/assets/portrait-about.*  about-section photograph (falls back to portrait.*)
 *    src/assets/resume.pdf        enables every "Résumé" download button.
 *                                 Generated from resume/resume.html — edit that file,
 *                                 then run `npm run resume` to rebuild the PDF.
 */

const pick = (mods: Record<string, string>) => Object.values(mods)[0] ?? null

const portraitModules = import.meta.glob('../assets/portrait.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const aboutPortraitModules = import.meta.glob('../assets/portrait-about.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const resumeModules = import.meta.glob('../assets/resume.pdf', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

export const portraitUrl: string | null = pick(portraitModules)
export const aboutPortraitUrl: string | null = pick(aboutPortraitModules) ?? portraitUrl
export const resumeUrl: string | null = pick(resumeModules)

// ── Identity ────────────────────────────────────────────────────────────────
export const profile = {
  name: 'Likhith Kumar M',
  firstName: 'Likhith',
  monogram: 'LK',
  location: 'Bengaluru',
  /** The three focus areas — shown in the hero, the nav footer and the page metadata. */
  roles: ['Software Development', 'Cloud Computing', 'Data Analytics'],
  title: 'Software Developer · Cloud & Data',
  headline: {
    lead: 'Building intelligence.',
    verb: 'Designing',
    rotating: ["what's next.", 'for the cloud.', 'with data.'],
  },
  statement: 'Turning ambitious ideas into intelligent digital experiences.',
  intro:
    'Final-year Computer Science student at PES University, Bengaluru, focused on software development, cloud computing and data analytics — from a verifiable federated-learning capstone to a threat-intelligence platform deployed on AWS and an inquiry desk that is live today.',
  status: 'Currently building the future',
  availability: 'Looking for a software engineering internship',
}

export const links = {
  github: 'https://github.com/Likhieee',
  linkedin: 'https://www.linkedin.com/in/likhith-kumar-m-64095a27a/',
  email: 'likhieee156@gmail.com',
  /** Optional, e.g. 'https://wa.me/91XXXXXXXXXX' — hidden while empty. */
  whatsapp: '',
  /** Optional — hidden while empty. */
  instagram: '',
}

// ── About ───────────────────────────────────────────────────────────────────
export const about = {
  statement: {
    before: 'I build software that runs in the cloud and turns messy data — financial transactions, threat feeds, failed payments — into systems that are',
    emphasis: 'reliable, secure',
    after: 'and honest about what they do.',
  },
  paragraphs: [
    "I'm Likhith, a final-year B.Tech Computer Science student at PES University in Bengaluru. My focus is software development, cloud computing and data analytics: full-stack apps with React, Node.js, FastAPI and Spring Boot, deployed on AWS, with SQL, Pandas and dashboards turning the data into decisions.",
    'In 2026 I was a research intern at PES University’s CCNCN lab (Cloud Computing & Cybersecurity), working on hidden-link prediction for APT threat actors, and an AI intern at Infosys Springboard, in an Agile team that took an AI skincare planner from requirements to deployment. Next: a software engineering internship.',
  ],
  facts: [
    { label: 'Focus', value: 'Software dev · Cloud · Data analytics', detail: 'React & FastAPI · AWS (EC2, S3) · SQL & Pandas' },
    { label: 'Education', value: 'B.Tech, Computer Science & Engineering', detail: 'PES University · 2023 – 2027 (expected)' },
    { label: 'Experience', value: 'Research Intern · AI Intern', detail: 'CCNCN Lab, PES University · Infosys Springboard' },
    { label: 'Based in', value: 'Bengaluru, India', detail: 'Open to software engineering internships' },
  ],
  principles: [
    {
      title: 'Rules first, models second.',
      body: 'Deterministic logic where it is enough; an LLM for the genuinely ambiguous cases — with a conservative fallback when the model is unavailable.',
      source: 'AI Payment Recovery Agent',
    },
    {
      title: 'Find the real cause.',
      body: 'A failing status check looked like a disk problem. It was Neo4j running out of memory — so the graph moved to Neo4j AuraDB instead of getting a bigger disk.',
      source: 'ThreatMapper',
    },
    {
      title: 'Security is a feature.',
      body: 'bcrypt hashes, pinned JWT algorithms, parameterised SQL, rate limits, a honeypot and row-level security — by default, not as an afterthought.',
      source: 'Orbit',
    },
    {
      title: 'Tests tell the truth.',
      body: 'Two real bugs in the recovery agent were caught by writing tests, not by reading the code. 74 tests now run on every push.',
      source: 'AI Payment Recovery Agent',
    },
  ],
}

// ── Projects ────────────────────────────────────────────────────────────────
export type ProjectVisual = 'recovery' | 'orbit' | 'threatmapper' | 'federated' | 'twin' | 'ledger'

export interface Project {
  id: string
  title: string
  kicker: string
  year: string
  role: string
  summary: string
  problem: string
  solution: string
  highlights: string[]
  stack: string[]
  links: { label: string; href: string }[]
  visual: ProjectVisual
  accent: string
  caption: string
  /** Which of the three focus areas (plus specialities) the project demonstrates. */
  focus: string[]
  /** The main project: rendered first, full width, with extra emphasis. */
  lead?: boolean
}

export const projects: Project[] = [
  {
    id: 'vfl',
    lead: true,
    title: 'Verifiable Federated Intelligence',
    kicker: 'Capstone (VFL) · AML detection',
    focus: ['Data analytics', 'Distributed ML', 'Blockchain'],
    year: 'Capstone · final year',
    role: 'Team capstone — my part: graph modelling & blockchain storage',
    summary:
      'Anti-money-laundering detection with federated learning, where every model update is verified with a zk-SNARK proof and recorded on a blockchain.',
    problem:
      'AML detection gets better with data from many institutions, but that data can’t simply be pooled — and a shared model is only as trustworthy as the updates it receives.',
    solution:
      'Federated learning keeps transaction data where it lives; zk-SNARK proofs make each model update verifiable before it is recorded on-chain, so the shared model can be trusted without trusting every participant.',
    highlights: [
      'GAT-based edge weighting on transaction graphs',
      'Graph simplification and the Temporal Bipartite Graph design',
      'Blockchain storage minimisation for verified updates',
    ],
    stack: ['Python', 'Federated learning', 'Graph attention networks (GAT)', 'Temporal bipartite graphs', 'zk-SNARKs', 'Blockchain'],
    links: [],
    visual: 'federated',
    accent: '#6741D9',
    caption: 'Fig. 01 — A verified federated round, illustrated',
  },
  {
    id: 'threatmapper',
    title: 'ThreatMapper',
    kicker: 'Cloud & data · Cyber threat intelligence',
    focus: ['Cloud computing', 'Data analytics', 'Software development'],
    year: 'Jun 2026',
    role: 'Research internship, CCNCN Lab — React dashboard & AWS deployment',
    summary:
      'An AI-powered cyber threat intelligence system that maps threat actors, malware, techniques, CVEs and indicators into a Neo4j graph — explored through a live React dashboard.',
    problem:
      'Threat data arrives from separate feeds, so the links between APT actors, the malware they use and the indicators they leave stay hidden.',
    solution:
      'Data from MITRE ATT&CK, AlienVault OTX, CISA KEV and ThreatFox is loaded into Neo4j. I built the React dashboard — graph view, sector risk, IOC search and a vulnerabilities feed with live alerts — and set up the cloud side: FastAPI behind nginx on AWS EC2, with S3 for storage.',
    highlights: [
      '193 threat actors · 858 malware families · 1,140 ATT&CK techniques · 2,000 CVEs · 3,522 IOCs',
      'Debugged a failing status check — Neo4j was out of memory, not disk — and moved the graph to Neo4j AuraDB',
      'Dashboard built with D3.js and Recharts on live API data',
    ],
    stack: ['React', 'D3.js', 'Recharts', 'FastAPI', 'Neo4j AuraDB', 'LangGraph', 'AWS EC2', 'S3', 'nginx'],
    links: [{ label: 'GitHub', href: 'https://github.com/Likhieee/ThreatMapper' }],
    visual: 'threatmapper',
    accent: '#FF5A70',
    caption: 'Fig. 02 — Knowledge-graph schema, illustrative data',
  },
  {
    id: 'recovery',
    title: 'AI Payment Recovery Agent',
    kicker: 'Software · AI agent · Razorpay buildathon',
    focus: ['Software development', 'Applied AI'],
    year: 'Sep 2026',
    role: 'Built for Track 3 — AI Revenue Recovery',
    summary:
      'An agent that recovers failed Razorpay subscription payments: Gemini works out why each payment failed, and bounded, auditable workflows decide what to do next. Built and tested in Razorpay test mode.',
    problem:
      'When a Razorpay subscription hits the halted state, auto-charging stops permanently — yet generic dunning bots keep sending “update your card” emails that lead nowhere.',
    solution:
      'A five-phase pipeline — detect, diagnose, strategise, execute, measure — built around Razorpay’s state machine. Known failure codes go to a deterministic rule engine, ambiguous ones to Gemini, and recovery pivots to payment links, invoices or UPI QR codes.',
    highlights: [
      'Retries are capped and customers who have not consented are skipped',
      '74 automated tests, run by CI on every push',
      'Maps ~40 real Razorpay error reasons onto 10 failure types',
    ],
    stack: ['Python', 'FastAPI', 'Gemini API', 'Razorpay SDK', 'SQLAlchemy', 'React', 'Tailwind CSS', 'Recharts', 'pytest'],
    links: [{ label: 'GitHub', href: 'https://github.com/Likhieee/subscription-recovery-agent' }],
    visual: 'recovery',
    accent: '#13B89A',
    caption: 'Fig. 03 — The five-phase recovery pipeline, animated',
  },
  {
    id: 'orbit',
    title: 'Orbit',
    kicker: 'Full-stack · EdTech CRM',
    focus: ['Software development', 'Cloud deployment'],
    year: 'Oct 2026',
    role: 'End to end — frontend, API, database, deployment',
    summary:
      'An inquiry desk for an EdTech business: parents, students and schools send an inquiry through a public form; admins search, filter and track every inquiry in one dashboard.',
    problem:
      'Inquiries about admissions, scholarships and events arrive from different people with different needs — and they need one secure place to land and be followed up.',
    solution:
      'A React + Express app on Supabase PostgreSQL with authentication written from scratch: bcrypt hashes, HS256 JWTs with a pinned algorithm, Zod validation on both sides, rate limits and a honeypot field.',
    highlights: [
      'Live on Vercel (frontend) + Render (API)',
      'Login takes the same time whether or not an email exists',
      'Row-level security on, with no policies — only the backend can read data',
    ],
    stack: ['React 18', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Node.js', 'Express', 'PostgreSQL', 'Supabase', 'JWT', 'Zod'],
    links: [
      { label: 'Live demo', href: 'https://orbit-inquiry-systems.vercel.app' },
      { label: 'Demo video', href: 'https://drive.google.com/file/d/1ffaIkzbGfDUloXqzlRiD6zf8zcoZl1-3/view?usp=sharing' },
      { label: 'GitHub', href: 'https://github.com/Likhieee/orbit-inquiry-system' },
    ],
    visual: 'orbit',
    accent: '#3478F6',
    caption: 'Fig. 04 — Screenshots of the live product',
  },
  {
    id: 'twin',
    title: 'Personal Digital Twin',
    kicker: 'Decision simulation · Spring Boot',
    focus: ['Software development', 'Decision analytics'],
    year: 'Apr 2026',
    role: 'Team of three',
    summary:
      'A decision-support platform that lets people simulate real choices — career, academic, financial — and compare outcomes before committing.',
    problem:
      'Big decisions are usually made without a way to compare several paths against what actually matters to the person making them.',
    solution:
      'Each decision is modelled as a scenario with options, attributes and priority weights. A Weighted Sum Model normalises, weighs and ranks the alternatives, with reports, cloning and history.',
    highlights: [
      'Weighted Sum Model implemented as a Strategy pattern',
      'Builder, Repository, Template Method and Facade patterns',
      'Full UML set: use-case, class, state and activity diagrams',
    ],
    stack: ['Java 21', 'Spring Boot', 'Spring Security', 'Hibernate / JPA', 'MySQL', 'Thymeleaf', 'Bootstrap 5', 'Maven'],
    links: [{ label: 'GitHub', href: 'https://github.com/Likhieee/Digital-Twin-Decision-Simulation-System' }],
    visual: 'twin',
    accent: '#8758FF',
    caption: 'Fig. 05 — Try the Weighted Sum Model: drag the weights',
  },
  {
    id: 'ledger',
    title: 'LedgerAttendance',
    kicker: 'Blockchain · Course project',
    focus: ['Software development', 'Blockchain'],
    year: 'Apr 2026',
    role: 'Team of three — ML + blockchain module',
    summary:
      'A tamper-proof attendance system built on ledger principles: every record is an immutable, verifiable transaction.',
    problem:
      'Attendance records are easy to edit after the fact, which makes them hard to trust across people and systems.',
    solution:
      'A Solidity smart contract stores each attendance record; a Node.js backend prepares and submits transactions, and records can be fetched and verified at any time.',
    highlights: [
      'Smart contract (Attendance.sol) developed with Hardhat',
      'Prevents duplicate or fake entries',
      'Built for the Blockchain course, semester VI',
    ],
    stack: ['Solidity', 'Hardhat', 'Node.js', 'JavaScript', 'HTML / CSS'],
    links: [{ label: 'GitHub', href: 'https://github.com/Likhieee/LedgerAttendance' }],
    visual: 'ledger',
    accent: '#FF963B',
    caption: 'Fig. 06 — Click a block to tamper with the chain',
  },
]

export interface ArchiveItem {
  year: string
  title: string
  note: string
  stack: string
  href?: string
}

export const archive: ArchiveItem[] = [
  {
    year: '2026',
    title: 'E-commerce storage — MinIO & Ceph',
    note: 'Cloud computing lab: block vs object storage behind a Flask API',
    stack: 'Flask · SQLAlchemy · MinIO · Docker Compose',
    href: 'https://github.com/Likhieee/ecommerce-storage-minio-ceph',
  },
  {
    year: '2025',
    title: 'Movie ticket booking & revenue analytics',
    note: 'Normalised MySQL schema with stored procedures, triggers and analytics queries; database-level controls prevent double bookings',
    stack: 'MySQL · Python · Streamlit',
    href: 'https://github.com/Likhieee/Movie_ticket_booking_system_dbms_miniproject',
  },
  { year: '', title: 'Shoes Mart', note: 'E-commerce web app', stack: 'React · MongoDB' },
  { year: '', title: 'Authentication & access control', note: 'Auth and access-control service', stack: 'Python' },
  { year: '', title: 'FUSE filesystem', note: 'A user-space filesystem on Linux', stack: 'Linux · FUSE' },
  { year: '', title: 'SYN-flood IDS', note: 'Intrusion detection for SYN-flood attacks', stack: 'Networking · Security' },
  { year: '', title: 'Autonomous drone', note: 'Autonomous flight on ROS 2', stack: 'ROS 2' },
]

// ── Technology universe ─────────────────────────────────────────────────────
/** Organised around the three focus areas: software development, cloud computing and data analytics. */
export const skillCategories = [
  { id: 1, name: 'Programming Languages', short: 'Languages', color: '#151515' },
  { id: 2, name: 'Software Development', short: 'Software', color: '#3478F6' },
  { id: 3, name: 'Cloud Computing', short: 'Cloud', color: '#28BCE8' },
  { id: 4, name: 'Data Analytics', short: 'Data', color: '#FF963B' },
  { id: 5, name: 'Databases', short: 'Databases', color: '#6741D9' },
  { id: 6, name: 'AI & Machine Learning', short: 'AI / ML', color: '#13B89A' },
  { id: 7, name: 'Tools & Practices', short: 'Practice', color: '#E84CB8' },
] as const

export interface Skill {
  id: string
  name: string
  cat: number
  desc: string
  usedIn: string[]
  links: string[]
}

/** Every skill appears on the résumé, in a certificate, or in at least one repository's code / README. */
export const skills: Skill[] = [
  // 01 Languages
  { id: 'python', name: 'Python', cat: 1, desc: 'Main language for APIs, data pipelines, analytics and ML.', usedIn: ['VFL capstone', 'ThreatMapper', 'Payment Recovery Agent'], links: ['fastapi', 'pandas', 'sklearn', 'flask'] },
  { id: 'java', name: 'Java', cat: 1, desc: 'Java 21 for an object-oriented, pattern-driven Spring Boot system.', usedIn: ['Personal Digital Twin'], links: ['spring'] },
  { id: 'javascript', name: 'JavaScript', cat: 1, desc: 'Across React frontends and Node.js services.', usedIn: ['ThreatMapper', 'Orbit', 'LedgerAttendance'], links: ['react', 'node'] },
  { id: 'sql', name: 'SQL', cat: 1, desc: 'Schemas, stored procedures, triggers and analytics queries.', usedIn: ['Movie booking & analytics', 'Orbit', 'Personal Digital Twin'], links: ['sqlanalytics', 'postgres', 'mysql'] },
  { id: 'c', name: 'C', cat: 1, desc: 'Systems-level programming.', usedIn: [], links: ['linux'] },
  { id: 'bash', name: 'Bash', cat: 1, desc: 'Scripting and automation on Linux servers.', usedIn: ['ThreatMapper'], links: ['linux', 'aws'] },
  { id: 'cypher', name: 'Cypher', cat: 1, desc: 'Graph queries for search, analytics and visualisation.', usedIn: ['ThreatMapper'], links: ['neo4j', 'graphanalytics'] },
  { id: 'solidity', name: 'Solidity', cat: 1, desc: 'Smart contract for immutable attendance records (Hardhat).', usedIn: ['LedgerAttendance'], links: ['node'] },
  { id: 'htmlcss', name: 'HTML / CSS', cat: 1, desc: 'Semantic markup and hand-written layouts.', usedIn: ['LedgerAttendance', 'Personal Digital Twin'], links: ['vite'] },

  // 02 Software development
  { id: 'react', name: 'React', cat: 2, desc: 'Component-driven UIs, dashboards and admin tools.', usedIn: ['ThreatMapper', 'Orbit', 'Payment Recovery Agent', 'Shoes Mart'], links: ['vite', 'framer', 'recharts', 'd3', 'javascript'] },
  { id: 'vite', name: 'Vite · Tailwind CSS', cat: 2, desc: 'Fast builds and a consistent, utility-first design scale.', usedIn: ['Orbit', 'Payment Recovery Agent'], links: ['react'] },
  { id: 'framer', name: 'Framer Motion', cat: 2, desc: 'Motion design for interface transitions.', usedIn: ['Orbit'], links: ['react'] },
  { id: 'node', name: 'Node.js', cat: 2, desc: 'JavaScript services and blockchain integration.', usedIn: ['Orbit', 'LedgerAttendance'], links: ['express', 'javascript'] },
  { id: 'express', name: 'Express', cat: 2, desc: 'REST API with middleware-guarded routes and Zod validation.', usedIn: ['Orbit'], links: ['node', 'jwt', 'postgres'] },
  { id: 'fastapi', name: 'FastAPI', cat: 2, desc: 'Async Python APIs — one runs behind nginx on AWS EC2.', usedIn: ['ThreatMapper', 'Payment Recovery Agent'], links: ['python', 'neo4j', 'gemini', 'nginx', 'aws', 'sqlalchemy'] },
  { id: 'spring', name: 'Spring Boot', cat: 2, desc: 'MVC with Spring Security, JPA and Thymeleaf templates.', usedIn: ['Personal Digital Twin'], links: ['java', 'mysql'] },
  { id: 'flask', name: 'Flask', cat: 2, desc: 'Lightweight API in front of block and object storage.', usedIn: ['MinIO & Ceph lab'], links: ['python', 'storage'] },
  { id: 'rest', name: 'REST APIs', cat: 2, desc: 'Graph, search, analytics and admin endpoints.', usedIn: ['ThreatMapper', 'Orbit', 'Payment Recovery Agent'], links: ['fastapi', 'express'] },
  { id: 'jwt', name: 'Auth · JWT + bcrypt', cat: 2, desc: 'Auth written from scratch: hashed passwords, pinned algorithms, expiring tokens.', usedIn: ['Orbit'], links: ['express'] },
  { id: 'webhooks', name: 'Webhooks (HMAC)', cat: 2, desc: 'Signature-verified, idempotent webhook handling.', usedIn: ['Payment Recovery Agent'], links: ['fastapi'] },

  // 03 Cloud computing
  { id: 'aws', name: 'AWS (EC2, S3)', cat: 3, desc: 'FastAPI behind nginx on EC2, with S3 for storage.', usedIn: ['ThreatMapper'], links: ['nginx', 'docker', 'linux'] },
  { id: 'azure', name: 'Microsoft Azure', cat: 3, desc: 'Certified: Microsoft Azure Data Fundamentals.', usedIn: ['Certification'], links: ['dataviz'] },
  { id: 'docker', name: 'Docker', cat: 3, desc: 'Containerised services, plus OpenCTI on Docker + WSL2.', usedIn: ['ThreatMapper', 'CCNCN Research Lab', 'MinIO & Ceph lab'], links: ['storage'] },
  { id: 'nginx', name: 'nginx', cat: 3, desc: 'Reverse proxy in front of a FastAPI backend.', usedIn: ['ThreatMapper'], links: [] },
  { id: 'linux', name: 'Linux', cat: 3, desc: 'Cloud servers and a FUSE filesystem.', usedIn: ['ThreatMapper', 'FUSE filesystem'], links: [] },
  { id: 'storage', name: 'Object & block storage', cat: 3, desc: 'MinIO vs Ceph, side by side, in a cloud computing lab.', usedIn: ['MinIO & Ceph lab'], links: [] },
  { id: 'deploy', name: 'Vercel + Render', cat: 3, desc: 'Frontend on Vercel, API on Render.', usedIn: ['Orbit', 'Payment Recovery Agent'], links: ['react', 'express'] },
  { id: 'actions', name: 'CI · GitHub Actions', cat: 3, desc: 'The full test suite runs on every push.', usedIn: ['Payment Recovery Agent'], links: ['pytest'] },

  // 04 Data analytics
  { id: 'pandas', name: 'Pandas', cat: 4, desc: 'Dataset merging, feature building and evaluation.', usedIn: ['ThreatMapper'], links: ['sklearn', 'python'] },
  { id: 'sqlanalytics', name: 'SQL analytics', cat: 4, desc: 'Revenue-analytics reports with stored procedures and complex queries.', usedIn: ['Movie booking & analytics'], links: ['mysql'] },
  { id: 'graphanalytics', name: 'Graph analytics', cat: 4, desc: '193 threat actors, 858 malware families and 3,522 IOCs analysed as one graph.', usedIn: ['ThreatMapper', 'VFL capstone'], links: ['neo4j', 'gnn'] },
  { id: 'dataviz', name: 'Dashboards · Recharts', cat: 4, desc: 'Sector-risk views and the honest split of recovery outcomes.', usedIn: ['ThreatMapper', 'Payment Recovery Agent'], links: ['react', 'd3'] },
  { id: 'd3', name: 'D3.js', cat: 4, desc: 'The graph view of ThreatMapper’s dashboard.', usedIn: ['ThreatMapper'], links: ['react'] },
  { id: 'streamlit', name: 'Streamlit', cat: 4, desc: 'Quick, data-driven app interfaces in Python.', usedIn: ['Movie booking & analytics'], links: ['python', 'mysql'] },
  { id: 'datascience', name: 'Data science', cat: 4, desc: 'Certified: Introduction to Data Science (Infosys Springboard).', usedIn: ['Certification'], links: ['pandas', 'sklearn'] },

  // 05 Databases
  { id: 'postgres', name: 'PostgreSQL · Supabase', cat: 5, desc: 'Supabase-hosted Postgres with row-level security.', usedIn: ['Orbit', 'Payment Recovery Agent'], links: ['sql'] },
  { id: 'mysql', name: 'MySQL', cat: 5, desc: 'Normalised schemas, stored procedures and triggers.', usedIn: ['Movie booking & analytics', 'Personal Digital Twin'], links: ['sql'] },
  { id: 'mongodb', name: 'MongoDB', cat: 5, desc: 'Document storage for an e-commerce app.', usedIn: ['Shoes Mart'], links: ['react'] },
  { id: 'neo4j', name: 'Neo4j · AuraDB', cat: 5, desc: 'A managed graph database in the cloud for threat intelligence.', usedIn: ['ThreatMapper'], links: ['cypher', 'aws'] },
  { id: 'sqlite', name: 'SQLite', cat: 5, desc: 'Embedded storage for demos and labs.', usedIn: ['Payment Recovery Agent', 'MinIO & Ceph lab'], links: [] },
  { id: 'sqlalchemy', name: 'SQLAlchemy', cat: 5, desc: 'ORM layer for Python services.', usedIn: ['Payment Recovery Agent', 'MinIO & Ceph lab'], links: ['sqlite', 'postgres'] },

  // 06 AI & machine learning
  { id: 'federated', name: 'Federated learning + zk-SNARKs', cat: 6, desc: 'Model updates verified with zk-SNARK proofs and recorded on a blockchain — the VFL capstone.', usedIn: ['VFL capstone'], links: ['gnn', 'python'] },
  { id: 'gnn', name: 'Graph attention (GAT)', cat: 6, desc: 'GAT-based edge weighting on temporal bipartite transaction graphs.', usedIn: ['VFL capstone'], links: ['federated', 'graphanalytics'] },
  { id: 'sklearn', name: 'scikit-learn', cat: 6, desc: 'Random Forest risk scoring for threat actors.', usedIn: ['ThreatMapper'], links: ['pandas', 'python'] },
  { id: 'gemini', name: 'Gemini API', cat: 6, desc: 'An LLM agent that works out why each payment failed.', usedIn: ['Payment Recovery Agent'], links: ['genai', 'fastapi'] },
  { id: 'genai', name: 'Generative AI & prompting', cat: 6, desc: 'Prompt engineering and LLM apps — seven certificates across generative AI, GPT models and prompting.', usedIn: ['Payment Recovery Agent', 'Certifications'], links: ['gemini', 'langgraph'] },
  { id: 'langgraph', name: 'LangGraph · LangChain', cat: 6, desc: 'Agent orchestration for question-answering over a knowledge graph.', usedIn: ['ThreatMapper'], links: ['neo4j'] },
  { id: 'deeplearning', name: 'Deep learning · NLP · CV', cat: 6, desc: 'Certified: Deep Learning for Developers, NLP and Computer Vision 101.', usedIn: ['Certifications'], links: ['genai'] },

  // 07 Tools & practices
  { id: 'git', name: 'Git & GitHub', cat: 7, desc: 'Version control for every project on this page.', usedIn: ['All projects'], links: ['actions'] },
  { id: 'pytest', name: 'Testing · pytest', cat: 7, desc: '74 tests covering compliance rules, webhooks and the kill switch.', usedIn: ['Payment Recovery Agent', 'Infosys Springboard internship'], links: ['actions'] },
  { id: 'agile', name: 'Agile / Scrum', cat: 7, desc: 'Worked in an Agile team from requirements to deployment; certified in Agile Scrum in Practice.', usedIn: ['Infosys Springboard internship'], links: [] },
  { id: 'dsa', name: 'DSA · LeetCode', cat: 7, desc: 'Regular data-structures-and-algorithms practice on LeetCode.', usedIn: ['Ongoing'], links: [] },
  { id: 'rpa', name: 'Process automation', cat: 7, desc: 'Automated manual threat-feed ingestion (about 40% less effort); certified in Robotic Process Automation.', usedIn: ['CCNCN Research Lab', 'Certification'], links: ['python'] },
]

// ── Journey (experience & achievements) ─────────────────────────────────────
export type JourneyKind = 'education' | 'experience' | 'project' | 'hackathon' | 'coursework' | 'activity'

export interface JourneyItem {
  date: string
  kind: JourneyKind
  title: string
  context: string
  body: string
  tags: string[]
  highlight?: boolean
}

export const journey: JourneyItem[] = [
  {
    date: '2023 – 2027',
    kind: 'education',
    title: 'B.Tech, Computer Science & Engineering',
    context: 'PES University, Bengaluru · expected 2027',
    body: 'Final-year student. Coursework includes Blockchain (consensus protocols: Paxos, Raft, PBFT) and Compiler Design.',
    tags: ['Education'],
  },
  {
    date: 'Final year',
    kind: 'project',
    title: 'Capstone: Verifiable Federated Intelligence (VFL)',
    context: 'Main project · team capstone · anti-money-laundering detection',
    body: 'Federated learning with zk-SNARK-verified model updates recorded on a blockchain. My part: GAT-based edge weighting, graph simplification, Temporal Bipartite Graph design and blockchain storage minimisation.',
    tags: ['Main project', 'Capstone', 'Data & ML'],
    highlight: true,
  },
  {
    date: 'Aug – Oct 2026',
    kind: 'experience',
    title: 'AI Intern',
    context: 'Infosys Springboard',
    body: 'Worked in an Agile team on an AI Skin Intelligence and personalised skincare planner app, from requirements to deployment — feature development, data handling, experiments, software testing and documentation. Presented the project in a meeting.',
    tags: ['Internship', 'AI', 'Agile'],
    highlight: true,
  },
  {
    date: 'Oct 2026',
    kind: 'project',
    title: 'Shipped Orbit',
    context: 'Full-stack EdTech inquiry desk',
    body: 'Designed, built and deployed a secure inquiry system — React on Vercel, Express on Render, Supabase PostgreSQL underneath.',
    tags: ['Live product', 'Full-stack'],
  },
  {
    date: 'Sep 2026',
    kind: 'hackathon',
    title: 'Razorpay AI buildathon',
    context: 'Track 3 — AI Revenue Recovery',
    body: 'Built the AI Payment Recovery Agent: Gemini works out why each payment failed, while rules cap retries and skip customers who have not consented. 74 automated tests, CI on every push.',
    tags: ['Buildathon', 'AI agent'],
    highlight: true,
  },
  {
    date: 'Jun – Aug 2026',
    kind: 'experience',
    title: 'Research Intern',
    context: 'CCNCN Research Lab, PES University · Cloud Computing & Cybersecurity',
    body: 'Hidden-link prediction for APT threat actors. Automated threat-feed ingestion that used to be done by hand (about 40% less manual effort), built ThreatMapper’s React dashboard and AWS setup with teammates, demoed APT28 analysis on OpenCTI, and presented at a technical review and at Project Mela.',
    tags: ['Internship', 'Research', 'AWS'],
    highlight: true,
  },
  {
    date: 'May 2026',
    kind: 'activity',
    title: 'Talk: the Canvas LMS data breach',
    context: 'Security talk',
    body: 'Gave a talk on the Canvas LMS data breach.',
    tags: ['Security', 'Speaking'],
  },
  {
    date: '2026',
    kind: 'activity',
    title: 'Campus Ambassador',
    context: 'Aspire Leaders Program 2026',
    body: 'Campus Ambassador for the Aspire Leaders Program, which I also completed.',
    tags: ['Leadership'],
  },
  {
    date: 'Mar – May 2026',
    kind: 'activity',
    title: '16 Infosys Springboard certifications',
    context: 'Data science · AI & deep learning · generative AI · Agile · automation',
    body: 'Completed Infosys Springboard courses from Introduction to Data Science to Deep Learning for Developers, Prompt Engineering and Agile Scrum in Practice.',
    tags: ['Certifications', 'Data', 'AI'],
  },
  {
    date: 'Apr 2026',
    kind: 'coursework',
    title: 'LedgerAttendance',
    context: 'Blockchain course · semester VI · team of three',
    body: 'Owned the ML + blockchain module of a tamper-proof attendance system built on a Solidity smart contract.',
    tags: ['Blockchain', 'Team'],
  },
  {
    date: 'Apr 2026',
    kind: 'project',
    title: 'Personal Digital Twin',
    context: 'Decision simulation · team of three',
    body: 'Spring Boot system that ranks real-life options with a Weighted Sum Model, designed with five classic design patterns and full UML.',
    tags: ['Java', 'OOAD'],
  },
  {
    date: 'Feb – Mar 2026',
    kind: 'coursework',
    title: 'Cloud computing labs',
    context: 'Coursework',
    body: 'Containerised services and a hands-on comparison of block and object storage with MinIO and Ceph.',
    tags: ['Docker', 'Storage'],
  },
  {
    date: 'Nov 2025',
    kind: 'coursework',
    title: 'Movie ticket booking & revenue analytics',
    context: 'DBMS mini project',
    body: 'A normalised MySQL schema with stored procedures, triggers and analytics queries, plus database-level controls that prevent double bookings.',
    tags: ['Databases'],
  },
]

/**
 * Infosys Springboard certificates are taken from the certificate PDFs (completion dates
 * as printed; verifiable at verify.onwingspan.com). The others are listed on the résumé.
 * Grouped by the focus areas: cloud & data first, then software practice, then AI.
 */
export interface Certification {
  title: string
  issuer: string
  date?: string
}

export const certificationGroups: { name: string; color: string; items: Certification[] }[] = [
  {
    name: 'Cloud & data',
    color: '#28BCE8',
    items: [
      { title: 'Microsoft Azure Data Fundamentals', issuer: 'Microsoft' },
      { title: 'Introduction to Data Science', issuer: 'Infosys Springboard', date: 'Mar 2026' },
    ],
  },
  {
    name: 'Software practice & automation',
    color: '#3478F6',
    items: [
      { title: 'Agile Scrum in Practice', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Introduction to Robotic Process Automation', issuer: 'Infosys Springboard', date: 'Mar 2026' },
    ],
  },
  {
    name: 'AI & machine learning',
    color: '#13B89A',
    items: [
      { title: 'Artificial Intelligence', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Artificial Intelligence Primer Certification', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Deep Learning for Developers', issuer: 'Infosys Springboard', date: 'Apr 2026' },
      { title: 'Introduction to Artificial Intelligence', issuer: 'Infosys Springboard', date: 'Mar 2026' },
      { title: 'Introduction to Deep Learning', issuer: 'Infosys Springboard', date: 'Mar 2026' },
      { title: 'Computer Vision 101', issuer: 'Infosys Springboard', date: 'Mar 2026' },
      { title: 'Introduction to Natural Language Processing', issuer: 'Infosys Springboard', date: 'Mar 2026' },
    ],
  },
  {
    name: 'Generative AI',
    color: '#8758FF',
    items: [
      { title: 'Principles of Generative AI Certification', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Generative AI Unleashing', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Prompt Engineering', issuer: 'Infosys Springboard', date: 'May 2026' },
      { title: 'Generative models for developers', issuer: 'Infosys Springboard', date: 'Apr 2026' },
      { title: 'OpenAI GPT-3 for developers', issuer: 'Infosys Springboard', date: 'Mar 2026' },
      { title: 'Introduction to OpenAI GPT Models', issuer: 'Infosys Springboard', date: 'Mar 2026' },
      { title: 'Career Essentials in Generative AI', issuer: 'Microsoft & LinkedIn' },
    ],
  },
  {
    name: 'Leadership',
    color: '#E84CB8',
    items: [{ title: 'Aspire Leaders Program', issuer: 'Harvard Business School' }],
  },
]

export const certificationCount = certificationGroups.reduce((n, g) => n + g.items.length, 0)

// ── AI Lab ──────────────────────────────────────────────────────────────────
export const labNotes = [
  {
    code: 'EXP-01',
    status: 'Capstone',
    title: 'Verifiable federated learning (VFL)',
    body: 'My main project. Model updates for AML detection are verified with zk-SNARK proofs and recorded on a blockchain, with GAT-based edge weighting on temporal bipartite transaction graphs.',
    source: 'Capstone · team project',
  },
  {
    code: 'EXP-02',
    status: 'Research',
    title: 'Hidden links between threat actors',
    body: 'A Neo4j graph of 193 threat actors, 858 malware families and 3,522 IOCs from four feeds, with a LangGraph agent and hidden-link detection on top.',
    source: 'ThreatMapper · research internship',
  },
  {
    code: 'EXP-03',
    status: 'Shipped',
    title: 'Rules first, LLM second',
    body: 'Known payment-failure codes are classified by deterministic rules; only ambiguous ones reach Gemini — and if the model is unavailable, the case is escalated conservatively.',
    source: 'AI Payment Recovery Agent',
  },
  {
    code: 'EXP-04',
    status: 'Experiment',
    title: 'Random Forest risk scores',
    body: 'A 100-tree scikit-learn Random Forest over CVE counts, IOC counts and OTX mentions to score each threat actor’s risk.',
    source: 'ThreatMapper repository',
  },
  {
    code: 'EXP-05',
    status: 'Concept',
    title: 'The Collective',
    body: 'This website: 150 simulated agents with individual physics, personalities and choreography, rendered on a single canvas in your browser.',
    source: 'This portfolio',
  },
]
