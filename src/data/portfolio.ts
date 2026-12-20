// Single source of truth for all static portfolio content.
// Everything comes from the owner's resume/brief. `null` = TODO (owner must supply).
import { getConfiguredSiteUrl } from '@/lib/seo';

export const site = {
  name: 'Gaurav Amol Mane',
  initials: 'GM',
  role: 'Computer Science & Engineering',
  college: 'Walchand College of Engineering, Sangli',
  tagline: 'Building intelligent products and high-performance systems.',
  email: 'gauravmane4566@gmail.com',
  phone: '+91-9763614566',
  resumeUrl: '/images/resume/Gaurav_mane_CSE1.pdf',
  // Configured via NEXT_PUBLIC_SITE_URL (returns null when unset or placeholder).
  url: getConfiguredSiteUrl(),
  profileImage: '/images/profile.webp' as string | null,
};

export type SocialKey = 'github' | 'linkedin' | 'codolio';
export type Social = { key: SocialKey; label: string; handle: string | null; href: string | null };

export const socials: Social[] = [
  { key: 'github', label: 'GitHub', handle: 'Gauravmane31', href: 'https://github.com/Gauravmane31' },
  { key: 'linkedin', label: 'LinkedIn', handle: 'gaurav-mane19', href: 'https://www.linkedin.com/in/gaurav-mane19' },
  { key: 'codolio', label: 'Codolio', handle: 'GauravMane19', href: 'https://codolio.com/profile/GauravMane19' },
];
export const getSocial = (key: SocialKey) => socials.find((s) => s.key === key)!;

export const navItems = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Work' },
  { id: 'education', label: 'Education' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'testimonials', label: 'Reviews' },
  { id: 'contact', label: 'Contact' },
] as const;

export const heroMetrics = [
  { value: 630, decimals: 0, suffix: '+', label: 'algorithmic problems solved' },
  { value: 6.55, decimals: 2, suffix: '×', label: 'speedup in ForgeSim' },
];

export const about = {
  paragraphs: [
    'I’m a B.Tech Computer Science and Engineering student at Walchand College of Engineering, Sangli.',
    'I’m interested in full-stack development, AI/ML, systems engineering, and competitive programming. I like turning ideas into working products, from AI-assisted assessment tooling to a parallel simulation engine in C++20.',
    'Beyond coursework I’ve delivered a paid client website, solved 630+ algorithmic problems, and helped run the CodeChef WCE chapter as Assistant Secretary.',
  ],
  interests: ['Full-stack development', 'AI / ML', 'Systems engineering', 'Competitive programming'],
};

export type SkillCategory = { name: string; icon: string; skills: string[] };
export const skillCategories: SkillCategory[] = [
  { name: 'Programming', icon: 'code', skills: ['C', 'C++', 'Java', 'JavaScript', 'Python', 'SQL'] },
  { name: 'Frontend', icon: 'layout', skills: ['HTML5', 'CSS3', 'React.js', 'Next.js', 'Tailwind CSS'] },
  { name: 'Backend', icon: 'server', skills: ['Node.js', 'Express.js', 'REST APIs'] },
  { name: 'Databases', icon: 'database', skills: ['PostgreSQL', 'MongoDB', 'Oracle'] },
  { name: 'Tools', icon: 'wrench', skills: ['Git', 'GitHub', 'Postman', 'Linux', 'CMake', 'GoogleTest'] },
  {
    name: 'Core CS',
    icon: 'cpu',
    skills: [
      'Data Structures & Algorithms (DSA)',
      'OOP',
      'DBMS',
      'Operating Systems (OS)',
      'Computer Networks (CN)',
    ],
  },
];

export interface ScreenshotItem {
  id: string;
  title: string;
  caption: string;
  src: string | null;
  alt: string;
  variant?: 'desktop' | 'mobile';
  expectedDir: string;
}

export type Project = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  bullets: string[];
  tech: string[];
  architecture: { label: string; detail: string }[];
  github: string | null;
  live: string | null;
  liveLabel: string;
  images: string[];
  screenshots: ScreenshotItem[];
};

export const projects: Project[] = [
  {
    slug: 'skill-lens',
    title: 'Skill Lens – AI-Powered Coding Assessment Platform',
    category: 'Full-stack + AI',
    summary:
      'Full-stack AI coding assessment platform built with React, Node.js, Express, and PostgreSQL for automated evaluation, integrity monitoring, and Gemini-powered feedback.',
    bullets: [
      'Architected a 37-endpoint REST API (Node.js/Express) backed by an 11-table relational PostgreSQL schema on Supabase covering assessments, submissions, analytics, and job matching.',
      'Built automated code evaluation and challenge scoring pipelines supporting timed multi-language coding assessments.',
      'Implemented multi-signal assessment integrity monitoring: face detection, tab-switch monitoring, plagiarism detection, and copy-paste tracking.',
      'Integrated Google Gemini AI for automated code reviews, skill-gap analysis, personalized recommendations, and ATS-oriented resume feedback.',
    ],
    tech: ['React.js', 'Node.js', 'Express.js', 'PostgreSQL', 'Supabase', 'Google Gemini AI'],
    architecture: [
      { label: 'React.js Client', detail: 'Assessment workspace, analytics, and job-matching UI' },
      { label: 'Express.js REST API', detail: '37 endpoints on Node.js for assessments & submissions' },
      { label: 'PostgreSQL (Supabase)', detail: '11-table schema for users, scores, analytics & roles' },
      { label: 'Gemini AI & Proctoring', detail: 'Code reviews, skill-gap analysis & integrity signals' },
    ],
    github: 'https://github.com/Gauravmane31/Skill_Lens_Project',
    live: 'https://skill-lens-xi-murex.vercel.app/',
    liveLabel: 'Live Demo',
    images: [],
    screenshots: [
      {
        id: 'skill-lens-landing',
        title: 'Landing Page',
        caption: 'Skill Lens hero page with readiness score preview, sample code evaluation card, and sign-in/onboarding actions.',
        src: '/images/projects/skill-lens/frontpic.png',
        alt: 'Skill Lens landing page showing hero copy and sample reverse_linked_list.py evaluation card',
        expectedDir: 'public/images/projects/skill-lens/',
      },
      {
        id: 'skill-lens-workspace',
        title: 'Proctored Coding Workspace',
        caption: 'Timed multi-language coding editor with Run Tests, Submit, Check Plagiarism, live integrity metrics, and webcam proctoring preview.',
        src: '/images/projects/skill-lens/internalpic4.png',
        alt: 'Skill Lens coding assessment workspace for Google SDE Screen Pair Sum with live metrics and webcam preview',
        expectedDir: 'public/images/projects/skill-lens/',
      },
      {
        id: 'skill-lens-challenges',
        title: 'Hiring Assessments Catalog',
        caption: 'Filterable catalog of 12 company hiring-round assessments with track/difficulty filters, XP rewards, and progress stats.',
        src: '/images/projects/skill-lens/Internalpic1.png',
        alt: 'Skill Lens challenges catalog displaying 12 hiring assessments with filters and summary counters',
        expectedDir: 'public/images/projects/skill-lens/',
      },
      {
        id: 'skill-lens-profile',
        title: 'AI Resume Parsing & Profile',
        caption: 'Career Profile view showing parsed resume confirmation, 70% profile completeness indicator, and editable personal information fields.',
        src: '/images/projects/skill-lens/internalpic2.png',
        alt: 'Skill Lens Career Profile page showing resume parsed confirmation and editable personal info form',
        expectedDir: 'public/images/projects/skill-lens/',
      },
      {
        id: 'skill-lens-job-board',
        title: 'Job Board & Matching',
        caption: 'Matched Opportunities page with role-type and match-score filters, summary counters, and empty-state prompt for uploading a resume.',
        src: '/images/projects/skill-lens/internalpic3.png',
        alt: 'Skill Lens Job Board showing match-score filters and no live jobs empty state',
        expectedDir: 'public/images/projects/skill-lens/',
      },
    ],
  },
  {
    slug: 'resume-screening-ranking',
    title: 'AI-Powered Resume Screening & Candidate Ranking System',
    category: 'ML / NLP + Full-Stack',
    summary:
      'Full-stack NLP screening app with a React/TypeScript frontend and FastAPI backend that parses PDF resumes and ranks candidates using hybrid TF-IDF and skill matching.',
    bullets: [
      'Designed a decoupled React + TypeScript frontend and FastAPI backend supporting PDF resume parsing, job-description matching, batch screening, and side-by-side candidate comparison.',
      'Implemented transparent hybrid ranking (70% TF-IDF similarity + 30% exact skill match) with section-aware evidence extraction separating required and preferred skills.',
      'Added alias-aware matching, explainable matched/missing-skill breakdowns, and CSV export so reviewers can audit every score before making decisions.',
      'Built a separate offline synthetic evaluation pipeline measuring extraction and ranking quality with Precision, Recall, F1-score, MRR, and NDCG (not real-world accuracy claims).',
    ],
    tech: ['React', 'TypeScript', 'FastAPI', 'Python', 'Scikit-learn', 'TF-IDF', 'NLP', 'Pandas', 'NumPy', 'pdfplumber'],
    architecture: [
      { label: 'React + TypeScript UI', detail: 'Dashboard, batch screening & candidate comparison' },
      { label: 'FastAPI Backend', detail: 'PDF text extraction, parsing & ranking API' },
      { label: 'NLP Skill Extraction', detail: 'Section-aware evidence; required vs. preferred skills' },
      { label: 'Hybrid Scoring Engine', detail: '70% TF-IDF similarity + 30% exact skill match' },
    ],
    github: 'https://github.com/Gauravmane31/AI-Resume-Screening',
    // TODO: set live demo URL once deployed
    live: null,
    liveLabel: 'Live Demo',
    images: [],
    screenshots: [
      {
        id: 'resume-dashboard',
        title: 'Recruitment Dashboard',
        caption: 'Session overview showing processed resumes, screened job descriptions, average match score (46.5%), score distribution chart, and most requested skills.',
        src: '/images/projects/resume-screening/frontpic.png',
        alt: 'Resume Intelligence recruitment dashboard displaying score distribution chart and most requested skills',
        expectedDir: 'public/images/projects/resume-screening/',
      },
      {
        id: 'resume-screening-workflow',
        title: 'Resume Screening Workflow',
        caption: 'Job description input and PDF resume uploader with ranked candidate results showing overall score, TF-IDF similarity, skill match, filters, and CSV export.',
        src: '/images/projects/resume-screening/Internalpic1.png',
        alt: 'Resume screening workflow interface with job description box, PDF upload, and ranked candidates list',
        expectedDir: 'public/images/projects/resume-screening/',
      },
      {
        id: 'resume-comparison',
        title: 'Candidate Comparison',
        caption: 'Side-by-side comparison of 3 ranked candidates breaking down overall score, TF-IDF similarity, skill match, matched/missing skills, and extracted evidence.',
        src: '/images/projects/resume-screening/internalpic2.png',
        alt: 'Candidate comparison table contrasting three resumes with required and preferred skill evidence',
        expectedDir: 'public/images/projects/resume-screening/',
      },
      {
        id: 'resume-model-info',
        title: 'About & Model Information',
        caption: 'Documentation panel detailing lexical-skill-match-1.0, the 70% TF-IDF + 30% exact skill match formula, local processing architecture, and limitations.',
        src: '/images/projects/resume-screening/internalpic3.png',
        alt: 'About and model information page showing lexical-skill-match-1.0 scoring formula and responsible-use notes',
        expectedDir: 'public/images/projects/resume-screening/',
      },
    ],
  },
  {
    slug: 'forgesim',
    title: 'ForgeSim – Incremental Parallel Simulation Engine',
    category: 'Systems + C++20',
    summary:
      'C++20 incremental parallel simulation engine modeling computations as a dependency DAG with cycle detection, result caching, and a custom 8-worker thread pool.',
    bullets: [
      'Modeled computations as a Directed Acyclic Graph (DAG) with forward/reverse dependency tracking, topological sorting, and cycle detection.',
      'Implemented a custom 8-worker C++20 thread pool using std::thread, mutexes, condition variables, futures, and packaged tasks to run independent DAG nodes concurrently without repeated thread creation overhead.',
      'Achieved a 6.55× speedup on a synthetic 1,000-node workload benchmark comparing parallel execution on 8 workers against sequential execution.',
      'Added cache invalidation and reverse-dependency impact analysis so incremental reruns recomputed only 2/1,000 affected nodes (99.80% cache reuse, 6.961 ms rerun in the synthetic benchmark), with core engine behavior verified using GoogleTest.',
    ],
    tech: ['C++20', 'STL', 'Multithreading', 'CMake', 'GoogleTest'],
    architecture: [
      { label: 'Dependency DAG', detail: 'Forward/reverse edges, topological sort & cycle check' },
      { label: 'Impact & Cache Layer', detail: 'Invalidation, 2/1,000 recomputed, 99.80% cache reuse' },
      { label: '8-Worker Thread Pool', detail: 'std::thread, mutexes, condition variables & futures' },
      { label: 'Tests & Benchmarks', detail: 'GoogleTest suite; 6.55× speedup on 1,000-node bench' },
    ],
    github: 'https://github.com/Gauravmane31/ForgeSim',
    live: null,
    liveLabel: 'Live Demo',
    images: [],
    screenshots: [
      {
        id: 'forgesim-dag-output',
        title: 'DAG Execution & Dependency Output',
        caption: 'C++20 DAG scheduling output showing topological dependency tracking across the 8-worker thread pool.',
        src: null,
        alt: 'ForgeSim DAG execution output screenshot',
        expectedDir: 'public/images/projects/forgesim/',
      },
      {
        id: 'forgesim-benchmarks',
        title: 'Benchmark & Incremental Cache Results',
        caption: '1,000-node workload benchmark demonstrating 6.55× speedup, 99.80% cache reuse, and 6.961 ms incremental rerun.',
        src: null,
        alt: 'ForgeSim benchmark and incremental cache output screenshot',
        expectedDir: 'public/images/projects/forgesim/',
      },
    ],
  },
];

export interface ClientExperience {
  slug: string;
  title: string;
  company: string;
  description: string;
  note: string;
  tech: string[];
  liveUrl: string | null;
  highlights: string[];
  screenshots: string[];
  desktopPreview: ScreenshotItem;
  mobilePreview: ScreenshotItem;
  gallery: ScreenshotItem[];
}

export const experience: ClientExperience = {
  slug: 'shree-balaji-bhel',
  title: 'Freelance Web Developer',
  company: 'Shree Balaji Bhel',
  description:
    'Paid freelance project: built and delivered a responsive business website for Shree Balaji Bhel using Next.js, React, Tailwind CSS, and reusable UI components.',
  note: 'Paid assignment for a real company.',
  tech: ['Next.js', 'React', 'Tailwind CSS', 'Framer Motion'],
  // TODO: add verified live Shree Balaji Bhel URL when ready
  liveUrl: null,
  highlights: [
    'Built a responsive multi-section business website with Next.js, React, and Tailwind CSS tailored for desktop and mobile viewports.',
    'Structured reusable UI components for the hero showcase, menu catalog, brand story, and food photography gallery to keep layout and styling maintainable.',
    'Integrated Framer Motion transitions and clean section navigation for smooth visual presentation.',
    'Delivered as a static informational storefront scoped strictly to brand and menu presentation (no ordering, checkout, payment, or WhatsApp ordering pipeline).',
  ],
  screenshots: [],
  desktopPreview: {
    id: 'balaji-desktop',
    title: 'Desktop Hero & Landing',
    caption: 'Shree Balaji Bhel desktop homepage featuring the hero headline, Marathi tagline, navigation bar, Balaji Special card (₹40), and evening hours.',
    src: '/images/projects/balaji-bhel/frontpic1.webp',
    alt: 'Shree Balaji Bhel desktop homepage hero with featured Balaji Special dish card',
    variant: 'desktop',
    expectedDir: 'public/images/projects/balaji-bhel/',
  },
  mobilePreview: {
    id: 'balaji-mobile',
    title: 'Mobile Hero View',
    caption: 'Responsive mobile homepage layout with compact menu button, brand headline, Marathi tagline, CTA buttons, and key store stats.',
    src: '/images/projects/balaji-bhel/mobile_preview.png',
    alt: 'Shree Balaji Bhel mobile homepage layout showing responsive navigation and hero section',
    variant: 'mobile',
    expectedDir: 'public/images/projects/balaji-bhel/',
  },
  gallery: [
    {
      id: 'balaji-gallery-hero',
      title: 'Desktop Hero & Landing',
      caption: 'Shree Balaji Bhel desktop homepage featuring the hero headline, Marathi tagline, navigation bar, Balaji Special card (₹40), and evening hours.',
      src: '/images/projects/balaji-bhel/frontpic1.webp',
      alt: 'Shree Balaji Bhel desktop homepage hero with featured Balaji Special dish card',
      variant: 'desktop',
      expectedDir: 'public/images/projects/balaji-bhel/',
    },
    {
      id: 'balaji-gallery-menu',
      title: 'Popular Menu Items',
      caption: 'Crowd Favourites menu section presenting Bhel (₹30), Pani Puri (₹20), Special Dahi Vada (₹35), and Papdi Chaat (₹35) with descriptions and pricing.',
      src: '/images/projects/balaji-bhel/image.webp',
      alt: 'Shree Balaji Bhel Crowd Favourites menu cards showing Bhel, Pani Puri, Special Dahi Vada, and Papdi Chaat',
      variant: 'desktop',
      expectedDir: 'public/images/projects/balaji-bhel/',
    },
    {
      id: 'balaji-gallery-story',
      title: 'Our Story Section',
      caption: 'Brand story section ("A Small Cart. A Big Love for Bhel.") highlighting the Shree Balaji Bhel journey in Ichalkaranji since 2006.',
      src: '/images/projects/balaji-bhel/image%20copy.webp',
      alt: 'Shree Balaji Bhel Our Story section in dark theme detailing the journey since 2006',
      variant: 'desktop',
      expectedDir: 'public/images/projects/balaji-bhel/',
    },
    {
      id: 'balaji-gallery-showcase',
      title: 'Photo Gallery Section',
      caption: 'Food showcase grid ("See the Flavour.") featuring Fresh & Flavorful bhel, Pani Puri, Balaji Special, and Street Food Vibes photography.',
      src: '/images/projects/balaji-bhel/image%20copy%202.webp',
      alt: 'Shree Balaji Bhel food photo gallery grid showcasing bhel, pani puri, and chaat dishes',
      variant: 'desktop',
      expectedDir: 'public/images/projects/balaji-bhel/',
    },
    {
      id: 'balaji-gallery-mobile',
      title: 'Mobile Hero View',
      caption: 'Responsive mobile homepage layout with compact menu button, brand headline, Marathi tagline, CTA buttons, and key store stats.',
      src: '/images/projects/balaji-bhel/mobile_preview.png',
      alt: 'Shree Balaji Bhel mobile homepage layout showing responsive navigation and hero section',
      variant: 'mobile',
      expectedDir: 'public/images/projects/balaji-bhel/',
    },
  ],
};

export const education = [
  {
    school: 'Walchand College of Engineering, Sangli',
    degree: 'B.Tech in Computer Science and Engineering',
    period: '2024 – 2028',
    score: 'CGPA: 8.42',
    icon: 'university',
  },
  {
    school: 'Sharad Science and Commerce College, Yadrav',
    degree: 'HSC',
    period: '2022 – 2024',
    score: '84.50%',
    icon: 'school',
  },
];

export const achievementStats = [
  { value: 630, decimals: 0, suffix: '+', label: 'Algorithmic problems solved', sub: 'LeetCode, CodeChef, Codeforces' },
  { value: 364, decimals: 0, suffix: '', label: 'Global Rank, Starters 216', sub: 'CodeChef' },
];

export const achievements = [
  { icon: 'star', title: 'CodeChef 2-Star Programmer', detail: 'Global Rank 364 in Starters 216' },
  { icon: 'trophy', title: 'Winner of CodeVision 2K26', detail: '' },
  { icon: 'trophy', title: 'Finalist — RIT Hackathon 2K26', detail: '' },
  { icon: 'medal', title: 'HackFusion 2026', detail: 'Participant, SPIT Mumbai' },
  {
    icon: 'git',
    title: 'Contributor — Elite Coders Summer of Code (ECSOC)',
    detail: 'Successfully contributed 7 commits merged into the project',
  },
];

export interface LeadershipEvent {
  id: string;
  title: string;
  subtitle?: string;
  detail: string;
  highlights?: string[];
  topics: string[];
  gallery: ScreenshotItem[];
}

export interface LeadershipRole {
  id: string;
  designation: string;
  organization: string;
  shortOrg: string;
  status: 'current' | 'previous';
  statusLabel: string;
  description: string;
  responsibilities: string[];
  stats: { value: number; suffix: string; label: string }[];
  events: LeadershipEvent[];
}

export const leadershipRoles: LeadershipRole[] = [
  {
    id: 'program-director-acses',
    designation: 'Program Director',
    organization: 'Association of Computer Science and Engineering Students (ACSES)',
    shortOrg: 'ACSES',
    status: 'current',
    statusLabel: 'Current role',
    description:
      'Currently serving as Program Director at ACSES, planning and leading technical educational initiatives, student bootcamps, and departmental developer programs.',
    responsibilities: [
      'Direct program design, scheduling, and execution for student technical initiatives.',
      'Coordinate inter-college and intra-college educational workshops and bootcamps.',
      'Mentor and collaborate with student teams to deliver practical coding sessions.',
    ],
    stats: [{ value: 170, suffix: '+', label: 'students taught in Java bootcamp' }],
    events: [
      {
        id: 'techumen-java-bootcamp',
        title: 'Techumen — Java Bootcamp',
        subtitle: 'Inter-college & intra-college technical bootcamp',
        detail:
          'Organized and conducted a hands-on Java bootcamp for both inter-college and intra-college students, successfully teaching 170+ students.',
        highlights: [
          'Organized the Techumen Java bootcamp for inter-college and intra-college participants.',
          'Successfully taught 170+ students across structured instructional sessions.',
          'Led Program Director responsibilities across planning, coordination, and technical instruction.',
        ],
        topics: ['Java Bootcamp', '170+ Students', 'Inter & Intra-College'],
        gallery: [
          {
            id: 'techumen-photo-1',
            title: 'Techumen — Java Bootcamp',
            caption: 'Bootcamp session delivering Java programming instruction to participating students.',
            src: null,
            alt: 'Techumen Java Bootcamp session photograph',
            expectedDir: 'public/images/leadership/program-director/techumen/',
          },
          {
            id: 'techumen-photo-2',
            title: 'Techumen — Student Cohort',
            caption: 'Inter-college and intra-college students participating in the Techumen Java Bootcamp.',
            src: null,
            alt: 'Techumen Java Bootcamp cohort photograph',
            expectedDir: 'public/images/leadership/program-director/techumen/',
          },
        ],
      },
    ],
  },
  {
    id: 'assistant-secretary-codechef-wce',
    designation: 'Assistant Secretary',
    organization: 'CodeChef WCE Chapter',
    shortOrg: 'CodeChef WCE Chapter',
    status: 'previous',
    statusLabel: 'Previous role',
    description:
      'Previously served as Assistant Secretary at the CodeChef WCE Chapter, coordinating student organizers and running competitive programming competitions and post-contest discussions.',
    responsibilities: [
      'Led 15+ student organizers to coordinate chapter programming initiatives.',
      'Engaged 200+ students across chapter contests and collaborative learning sessions.',
      'Organized intra-club problem-solving competitions and post-contest discussions.',
    ],
    stats: [
      { value: 15, suffix: '+', label: 'student organizers led' },
      { value: 3, suffix: '+', label: 'major activities' },
      { value: 200, suffix: '+', label: 'students engaged' },
    ],
    events: [
      {
        id: 'cookbook-3-0',
        title: 'Cookbook 3.0',
        subtitle: 'Competitive programming event',
        detail: 'Competitive programming event',
        topics: [],
        gallery: [
          {
            id: 'cookbook-photo-1',
            title: 'Cookbook 3.0',
            caption: 'Cookbook 3.0 competitive programming event.',
            src: null,
            alt: 'Cookbook 3.0 event photograph',
            expectedDir: 'public/images/leadership/assistant-secretary/cookbook-3.0/',
          },
        ],
      },
      {
        id: 'clash-of-code',
        title: 'Clash of Code',
        subtitle: 'Intra-Club Coding Competition',
        detail:
          'An intra-club coding battle conducted over four weeks to encourage consistent competitive programming practice and peer learning.',
        highlights: [
          'A new set of weekly coding questions is assigned each week across four weeks.',
          'Club members solve the assigned questions within that week.',
          'At the end of each week, an online discussion is conducted through Google Meet where members discuss different approaches and solutions.',
        ],
        topics: ['Four-Week Battle', 'Weekly Problem Sets', 'Google Meet Discussion'],
        gallery: [
          {
            id: 'clash-of-code-photo-1',
            title: 'Clash of Code',
            caption: 'Clash of Code weekly intra-club competitive programming competition and Google Meet discussion.',
            src: null,
            alt: 'Clash of Code intra-club competition photograph',
            expectedDir: 'public/images/leadership/assistant-secretary/clash-of-code/',
          },
        ],
      },
      {
        id: 'pcd',
        title: 'PCD — Post Contest Discussion',
        subtitle: 'Weekly CodeChef contest review',
        detail:
          'Conducted after weekly CodeChef contests and open to all students of Walchand College of Engineering to help students understand problem-solving techniques and alternative approaches.',
        highlights: [
          'Conducted after weekly CodeChef contests and open to all students of Walchand College of Engineering.',
          'Sessions are conducted online through Google Meet.',
          'Different approaches to as many contest questions as possible are explained and discussed.',
        ],
        topics: ['Post Contest Discussion', 'Open to WCE Students', 'Google Meet'],
        gallery: [
          {
            id: 'pcd-photo-1',
            title: 'PCD — Post Contest Discussion',
            caption: 'Post Contest Discussion session walking through CodeChef contest solutions on Google Meet.',
            src: null,
            alt: 'PCD Post Contest Discussion photograph',
            expectedDir: 'public/images/leadership/assistant-secretary/pcd/',
          },
        ],
      },
    ],
  },
];
