// Deterministic ATS engine for TalentTrail.
// No random numbers, no LLM guesses. Every point comes from a check on the real resume text
// and on the required skills of the chosen career track from MongoDB.

const SKILL_ALIASES = {
  python: ['python'],
  sql: ['sql', 'mysql', 'postgres', 'postgresql', 'pl/sql'],
  pytorch: ['pytorch'],
  tensorflow: ['tensorflow', 'keras'],
  'llms & generative ai': ['llm', 'large language model', 'generative ai', 'genai', 'rag', 'retrieval augmented', 'langchain', 'prompt engineering', 'gpt', 'transformer', 'fine-tun*'],
  llms: ['llm', 'large language model', 'generative ai', 'rag', 'langchain'],
  rag: ['rag', 'retrieval augmented', 'langchain'],
  'react.js': ['react'],
  react: ['react'],
  typescript: ['typescript'],
  javascript: ['javascript'],
  'node.js': ['node.js', 'nodejs', 'node js'],
  express: ['express'],
  mongodb: ['mongodb', 'mongo'],
  docker: ['docker', 'container*'],
  kubernetes: ['kubernetes', 'k8s'],
  aws: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'],
  linux: ['linux', 'ubuntu', 'unix', 'bash'],
  terraform: ['terraform', 'infrastructure as code', 'iac'],
  pandas: ['pandas', 'numpy'],
  'scikit-learn': ['scikit', 'sklearn'],
  'power bi': ['power bi', 'powerbi', 'power-bi'],
  tableau: ['tableau'],
  figma: ['figma', 'wireframe*', 'prototyp*'],
  'system design': ['system design', 'distributed system*', 'microservic*', 'high level design', 'low level design', 'scalab*'],
  'data structures & algorithms': ['data structure*', 'algorithm*', 'dsa', 'leetcode'],
  statistics: ['statistic*', 'probability', 'hypothesis', 'a/b test*', 'regression'],
  java: ['java'],
  'c++': ['c++', 'cpp'],
  git: ['git', 'github', 'gitlab', 'version control'],
  networking: ['network*', 'tcp/ip', 'dns', 'http'],
  vapt: ['vapt', 'penetration test*', 'vulnerabilit*', 'owasp', 'burp'],
  siem: ['siem', 'splunk', 'soc', 'incident response'],
  'ci/cd': ['ci/cd', 'cicd', 'jenkins', 'github actions', 'pipeline*'],
  'rest api': ['rest api*', 'restful', 'api'],
  'user research': ['user research', 'user interview*', 'persona*', 'survey*'],
  roadmap: ['roadmap*', 'prd', 'product requirement*', 'prioriti*'],
  metrics: ['metric*', 'kpi*', 'funnel', 'retention'],
  excel: ['excel', 'spreadsheet*', 'google sheets'],
  mlflow: ['mlflow', 'mlops', 'model deployment'],
  mlops: ['mlops', 'mlflow', 'model deployment'],
  fastapi: ['fastapi'],
  'next.js': ['next.js', 'nextjs'],
  tailwind: ['tailwind'],
  'machine learning': ['machine learning', 'ml model*', 'supervised learning', 'deep learning'],
  'deep learning': ['deep learning', 'neural network*', 'cnn', 'rnn', 'transformer*'],
  'data visualization': ['data visuali*', 'dashboard*', 'chart*'],
  'a/b testing': ['a/b test*', 'ab test*', 'experiment*'],
  'financial modeling': ['financial model*', 'valuation', 'forecast*'],
  'brd': ['brd', 'business requirement*', 'functional spec*'],
  'gtm': ['gtm', 'go-to-market', 'go to market', 'launch plan'],
  'security': ['security', 'hardening', 'encryption'],
  'cloud': ['cloud', 'aws', 'azure', 'gcp', 'google cloud'],
};

// Skills the engine can detect in resume text even when they are not in the target career list.
const EXTRA_KNOWN_SKILLS = [
  'HTML', 'CSS', 'Tailwind', 'Next.js', 'Redux', 'GraphQL', 'Django', 'Flask', 'FastAPI', 'Spring Boot',
  'C', 'C#', 'Kotlin', 'Swift', 'R', 'MATLAB', 'Firebase', 'Redis', 'Kafka', 'RabbitMQ', 'Spark', 'Hadoop',
  'Airflow', 'NLTK', 'OpenCV', 'NLP', 'Power BI', 'Tableau', 'Excel', 'Figma', 'Canva', 'Jira', 'Postman',
  'Azure', 'GCP', 'Google Cloud', 'Jenkins', 'GitHub Actions', 'Nginx', 'Bash', 'Selenium', 'Jest', 'Playwright',
];

const DOMAIN_SIGNALS = {
  'Artificial Intelligence': ['machine learning', 'deep learning', 'pytorch', 'tensorflow', 'llm', 'generative ai', 'rag', 'nlp', 'computer vision', 'ai engineer', 'data scientist', 'model training', 'neural'],
  'Data & Analytics': ['data analyst', 'data scientist', 'pandas', 'power bi', 'tableau', 'statistics', 'dashboard', 'a/b testing', 'excel', 'data visualization', 'business intelligence'],
  'Software Engineering': ['software engineer', 'full stack', 'react', 'node.js', 'typescript', 'javascript', 'backend', 'frontend', 'express', 'rest api', 'data structures', 'system design', 'web developer'],
  'Cloud & Infrastructure': ['aws', 'azure', 'gcp', 'cloud engineer', 'kubernetes', 'terraform', 'devops', 'linux server', 'ci/cd', 'jenkins', 'infrastructure'],
  'Cyber Security': ['cyber security', 'cybersecurity', 'penetration', 'vapt', 'owasp', 'siem', 'firewall', 'vulnerability', 'incident response', 'ethical hacking', 'threat'],
  'Product & Management': ['product manager', 'product management', 'roadmap', 'prd', 'stakeholder', 'user research', 'business analyst', 'brd', 'go-to-market', 'kpi'],
  Design: ['ui/ux', 'ui ux', 'figma', 'wireframe', 'prototype', 'user experience', 'design system', 'ux research', 'interaction design'],
};

const RELATED_DOMAINS = {
  'Artificial Intelligence': ['Data & Analytics', 'Software Engineering'],
  'Data & Analytics': ['Artificial Intelligence', 'Product & Management'],
  'Software Engineering': ['Cloud & Infrastructure', 'Artificial Intelligence'],
  'Cloud & Infrastructure': ['Software Engineering', 'Cyber Security'],
  'Cyber Security': ['Cloud & Infrastructure', 'Software Engineering'],
  'Product & Management': ['Data & Analytics', 'Design'],
  Design: ['Product & Management', 'Software Engineering'],
};

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function aliasRegex(alias) {
  const prefix = alias.endsWith('*');
  const core = prefix ? alias.slice(0, -1) : alias;
  const esc = escapeRegex(core);
  const left = '(^|[^a-z0-9])';
  const right = prefix ? '' : '([^a-z0-9]|$)';
  return new RegExp(left + esc + right, 'i');
}

function aliasesFor(keyword) {
  const key = String(keyword).toLowerCase().trim();
  if (SKILL_ALIASES[key]) return SKILL_ALIASES[key];
  const generated = new Set([key]);
  const stripped = key.replace(/\.js$/, '');
  if (stripped !== key) generated.add(stripped);
  if (key.includes(' & ')) key.split(' & ').forEach((p) => generated.add(p.trim()));
  if (key.includes('/')) key.split('/').forEach((p) => generated.add(p.trim()));
  return [...generated].filter(Boolean);
}

export function hasKeyword(lowerText, keyword) {
  return aliasesFor(keyword).some((alias) => aliasRegex(alias).test(lowerText));
}

function detectDomain(lowerText, targetCategory) {
  const scores = {};
  for (const [domain, signals] of Object.entries(DOMAIN_SIGNALS)) {
    scores[domain] = signals.reduce((acc, sig) => acc + (lowerText.includes(sig) ? 1 : 0), 0);
  }
  let best = targetCategory && scores[targetCategory] !== undefined ? targetCategory : Object.keys(scores)[0];
  let bestScore = -1;
  for (const [domain, score] of Object.entries(scores)) {
    if (score > bestScore) {
      best = domain;
      bestScore = score;
    }
  }
  return { domain: bestScore > 0 ? best : 'Unknown', scores, hits: bestScore };
}

/**
 * Analyze resume text against a target role and (optionally) a Career document from MongoDB.
 * Returns a 100-point score split into 6 transparent checks.
 */
export function analyzeResumeContent(resumeText, targetRole = 'AI Engineer', user = null, career = null) {
  const text = (resumeText || '').replace(/\\n/g, '\n').replace(/\\t/g, ' ').trim();
  const lower = text.toLowerCase();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const requiredSkills = career?.requiredSkills?.length
    ? career.requiredSkills
    : [
        { name: 'Communication', priority: 'High', targetLevel: 70 },
      ];

  // ---------- A. Contact & links (10) ----------
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = text.match(/(?:\+?91[\s-]?)?[6-9]\d{9}\b|\+?\d[\d\s-]{8,13}\d/);
  const linkedinMatch = /linkedin\.com\/[a-z0-9/-]+/i.test(text);
  const githubMatch = /github\.com\/[a-z0-9_-]+|github:\s*\S+/i.test(text);
  const contactScore = (emailMatch ? 4 : 0) + (phoneMatch ? 3 : 0) + (linkedinMatch || githubMatch ? 3 : 0);
  const contactDetail = [
    emailMatch ? `Email found (${emailMatch[0]})` : 'No email address found',
    phoneMatch ? 'Phone number found' : 'No phone number found',
    linkedinMatch ? 'LinkedIn link found' : null,
    githubMatch ? 'GitHub link found' : null,
  ]
    .filter(Boolean)
    .join('. ');

  // ---------- B. Sections (20) ----------
  const sectionChecks = [
    { key: 'summary', label: 'Summary / Objective heading', re: /\b(summary|objective|profile|about me)\b/i, points: 3 },
    { key: 'skills', label: 'Skills section', re: /\b(skills|technical skills|technologies|tech stack|competencies)\b/i, points: 4 },
    { key: 'education', label: 'Education section', re: /\b(education|academic|qualification|b\.tech|b\.e\b|mca|b\.sc|m\.tech)\b/i, points: 4 },
    { key: 'projects', label: 'Projects section', re: /\b(projects?|portfolio)\b/i, points: 4 },
    { key: 'experience', label: 'Experience / Internship section', re: /\b(experience|internship|intern\b|work history|employment|freelance)\b/i, points: 3 },
    { key: 'certifications', label: 'Certifications / Achievements section', re: /\b(certificat\w*|nptel|swayam|coursera|udemy|achievement\w*|award\w*)\b/i, points: 2 },
  ];
  const sectionResults = sectionChecks.map((s) => ({ key: s.key, label: s.label, points: s.points, found: s.re.test(text) }));
  const sectionScore = sectionResults.reduce((acc, s) => acc + (s.found ? s.points : 0), 0);
  const missingSections = sectionResults.filter((s) => !s.found).map((s) => s.label);

  // ---------- C. Role keyword match (30) ----------
  const weightOf = (p) => (p === 'Critical' ? 1.4 : p === 'High' ? 1.1 : 0.8);
  const totalWeight = requiredSkills.reduce((acc, r) => acc + weightOf(r.priority), 0) || 1;
  const matchedKeywords = [];
  const missingKeywords = [];
  let matchedWeight = 0;
  for (const req of requiredSkills) {
    if (hasKeyword(lower, req.name)) {
      matchedWeight += weightOf(req.priority);
      matchedKeywords.push(req.name);
    } else {
      missingKeywords.push(req.name);
    }
  }
  const keywordCoverage = matchedWeight / totalWeight;
  const keywordScore = Math.round(keywordCoverage * 30 * 100) / 100;

  // ---------- D. Domain verification (15) ----------
  const targetTitle = (career?.title || targetRole || '').trim();
  const titleWords = targetTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const titlePresent = titleWords.length > 0 && titleWords.some((w) => lower.includes(w));
  const targetCategory = career?.category || null;
  const detected = detectDomain(lower, targetCategory);
  const categoryKnown = targetCategory && DOMAIN_SIGNALS[targetCategory];
  const directMatch = targetCategory && detected.domain === targetCategory;
  const relatedMatch = targetCategory && (RELATED_DOMAINS[targetCategory] || []).includes(detected.domain);
  const domainMatch =
    Boolean(directMatch) ||
    Boolean(relatedMatch && (keywordCoverage >= 0.4 || titlePresent)) ||
    Boolean(!categoryKnown && (titlePresent || keywordCoverage >= 0.5)) ||
    keywordCoverage >= 0.66;
  const domainScore =
    Math.round(((keywordCoverage >= 0.4 ? 6 : keywordCoverage * 15) + (domainMatch ? 6 : 0) + (titlePresent ? 3 : 0)) * 100) / 100;
  const domainNote = domainMatch
    ? `Resume domain matches "${targetTitle}"${career?.category ? ` (${career.category})` : ''}.`
    : `Domain mismatch: this resume looks like "${detected.domain}"${detected.domain !== 'Unknown' ? '' : ' (no clear domain found)'}, but you are auditing it for "${targetTitle}"${career?.category ? ` (${career.category})` : ''}.`;

  // ---------- E. Quantified impact (15) ----------
  const metricRegex = /(?:\d+(?:,\d+)*(?:\.\d+)?\s?%|(?:₹|rs\.?\s?)\s?\d[\d,]*|\b\d+(?:\.\d+)?\s?(?:percent|users?|lakh|crore|million|hours?|days?|months?|ms|sec|secs|seconds|x)\b)/gi;
  const metricMatches = [...new Set((text.match(metricRegex) || []).map((m) => m.toLowerCase().trim()))];
  const metricCount = metricMatches.length;
  const impactScore = metricCount === 0 ? 0 : metricCount === 1 ? 6 : metricCount === 2 ? 10 : metricCount === 3 ? 13 : 15;

  // ---------- F. Length & readability (10) ----------
  const bulletLines = lines.filter((l) => /^([•\-*▪◦]|\d+[.)])\s+/.test(l)).length;
  let lengthScore = 0;
  if (wordCount >= 250 && wordCount <= 850) lengthScore = 10;
  else if (wordCount >= 150 && wordCount < 250) lengthScore = 7;
  else if (wordCount > 850 && wordCount <= 1100) lengthScore = 6;
  else if (wordCount >= 80) lengthScore = 4;
  else if (wordCount > 0) lengthScore = 2;
  if (lengthScore > 0 && bulletLines === 0 && wordCount >= 150) lengthScore = Math.max(0, lengthScore - 2);

  const breakdown = [
    { key: 'contact', label: 'Contact & Links', score: contactScore, max: 10, detail: contactDetail },
    {
      key: 'sections',
      label: 'Resume Sections',
      score: sectionScore,
      max: 20,
      detail: missingSections.length ? `Missing: ${missingSections.join(', ')}` : 'All 6 standard sections found',
    },
    {
      key: 'keywords',
      label: 'Role Keyword Match',
      score: keywordScore,
      max: 30,
      detail: `${matchedKeywords.length} of ${requiredSkills.length} required skills found for ${targetTitle} (${Math.round(keywordCoverage * 100)}% weighted coverage)`,
    },
    { key: 'domain', label: 'Domain Verification', score: domainScore, max: 15, detail: domainNote },
    {
      key: 'impact',
      label: 'Quantified Impact',
      score: impactScore,
      max: 15,
      detail: metricCount ? `${metricCount} measurable result${metricCount > 1 ? 's' : ''} found (${metricMatches.slice(0, 4).join(', ')})` : 'No numbers or measurable results found',
    },
    {
      key: 'length',
      label: 'Length & Format',
      score: lengthScore,
      max: 10,
      detail: `${wordCount} words, ${lines.length} lines, ${bulletLines} bullet point${bulletLines === 1 ? '' : 's'}`,
    },
  ];

  const total = breakdown.reduce((acc, b) => acc + b.score, 0);
  const atsScore = Math.max(0, Math.min(100, Math.round(total * 10) / 10));

  // ---------- Extraction (real text only) ----------
  const skillDict = [...new Set([...requiredSkills.map((r) => r.name), ...EXTRA_KNOWN_SKILLS])];
  const extractedSkills = skillDict.filter((sk) => hasKeyword(lower, sk));
  const extractedEducation = lines
    .filter((l) => /b\.tech|b\.e\b|mca|b\.sc|m\.tech|bachelor|master|college|university|institute|iit\b|nit\b|vtu\b|cgpa|gpa/i.test(l))
    .slice(0, 4);
  const extractedProjects = lines
    .filter((l) => /project|built|developed|created|designed|implemented|architected|deployed|engineered/i.test(l) && l.length > 15)
    .slice(0, 6);
  const extractedExperience = lines
    .filter((l) => /intern|experience|worked|hackathon|finalist|winner|freelanc|contributor|volunteer|lead\b/i.test(l) && l.length > 12)
    .slice(0, 6);
  const extractedCertifications = lines
    .filter((l) => /certif|nptel|swayam|coursera|udemy|great learning|iit|course|award|achievement/i.test(l) && l.length > 8)
    .slice(0, 6);

  // ---------- Strength label ----------
  let resumeStrength = 'Weak — Low ATS Match';
  if (atsScore >= 90) resumeStrength = 'Excellent — Recruiter Ready';
  else if (atsScore >= 80) resumeStrength = 'Strong — Recruiter Ready';
  else if (atsScore >= 65) resumeStrength = 'Good — Needs Small Fixes';
  else if (atsScore >= 45) resumeStrength = 'Average — Needs Work';
  else if (atsScore > 0) resumeStrength = 'Weak — Low ATS Match';
  else resumeStrength = 'Empty — Nothing to Score';

  // ---------- Data sufficiency ----------
  const hasCore = sectionResults.find((s) => s.key === 'education').found && sectionResults.find((s) => s.key === 'projects').found;
  let dataSufficiency = 'Low';
  if (wordCount >= 220 && hasCore && matchedKeywords.length >= Math.ceil(requiredSkills.length / 2) && metricCount >= 1) dataSufficiency = 'High';
  else if (wordCount >= 100 && (hasCore || matchedKeywords.length >= 2)) dataSufficiency = 'Medium';

  // ---------- Gaps to 90 and actions ----------
  const gapsTo90 = [];
  if (atsScore < 90) {
    for (const b of breakdown) {
      const lost = Math.round((b.max - b.score) * 10) / 10;
      if (lost <= 0.5) continue;
      const actionMap = {
        contact: 'Add your email, mobile number and LinkedIn/GitHub links in the header.',
        sections: `Add the missing sections with clear headings: ${missingSections.join(', ')}.`,
        keywords: `Show real evidence of these role keywords: ${missingKeywords.join(', ')}.`,
        domain: `Make the resume clearly target "${targetTitle}". Mention the role and use its core tools and terms.`,
        impact: 'Add numbers to your work, e.g. "reduced response time by 40%" or "handled 10,000 records".',
        length: 'Write 250 to 850 words in a simple single-column layout with bullet points.',
      };
      gapsTo90.push({ area: b.label, points: lost, action: actionMap[b.key] || b.detail });
    }
  }

  // ---------- Required details to ask the user for ----------
  const requiredDetails = [];
  if (!emailMatch) requiredDetails.push({ field: 'Email address', why: 'Recruiters and ATS systems need a contact email.', example: 'name@email.com' });
  if (!phoneMatch) requiredDetails.push({ field: 'Mobile number', why: 'A contact number is checked in almost every screening.', example: '+91 98XXXXXX10' });
  if (!linkedinMatch && !githubMatch) requiredDetails.push({ field: 'LinkedIn or GitHub link', why: 'Proof of work and a verified profile link raise shortlist rates.', example: 'github.com/yourname' });
  if (missingKeywords.length) {
    requiredDetails.push({
      field: `Evidence for: ${missingKeywords.join(', ')}`,
      why: 'These skills are required for the chosen role but are not in your resume. Do not add a skill you do not have. Add a project, course or internship line that shows it.',
      example: `Project: Built a small app using ${missingKeywords[0]} and measured the result.`,
    });
  }
  if (metricCount < 2) requiredDetails.push({ field: 'Project outcomes with numbers', why: 'ATS and recruiters look for measurable results.', example: '"Reduced page load time by 35%" or "Processed 5,000 rows"' });
  if (!sectionResults.find((s) => s.key === 'projects').found) requiredDetails.push({ field: 'Project details', why: 'Projects are the main proof for freshers.', example: 'Title, tools used, what it does, result' });
  if (!sectionResults.find((s) => s.key === 'experience').found) requiredDetails.push({ field: 'Internship, hackathon or freelance experience', why: 'Shows real-world work. Internships, hackathons and open-source work all count.', example: 'Web Intern, XYZ Pvt Ltd, Jun–Aug 2026: built ...' });
  if (!sectionResults.find((s) => s.key === 'certifications').found) requiredDetails.push({ field: 'Certifications or awards', why: 'NPTEL, SWAYAM and similar certificates add verified proof.', example: 'NPTEL Deep Learning (Elite), 2026' });
  if (wordCount < 250) requiredDetails.push({ field: 'More detail in each section', why: 'Short resumes score low on keywords and context.', example: '2 to 3 bullet points per project and one line per role' });

  // ---------- Suggestions ----------
  const suggestions = [];
  if (missingKeywords.length) suggestions.push(`For ${targetTitle}, your resume does not show: ${missingKeywords.join(', ')}. Add real proof (project, course or work) where you used them.`);
  if (!domainMatch) suggestions.push(domainNote);
  if (metricCount < 2) suggestions.push('Quantify at least 2 results with numbers, like "reduced API latency by 41%" or "accuracy 92%".');
  if (missingSections.length) suggestions.push(`Add clear section headings: ${missingSections.join(', ')}.`);
  if (wordCount < 250) suggestions.push('Add more real detail so the resume reaches 250 to 850 words.');
  if (wordCount > 850) suggestions.push('Trim the resume to 850 words or fewer. Keep the strongest projects.');
  if (bulletLines === 0 && wordCount > 80) suggestions.push('Use bullet points with action verbs for projects and experience.');
  if (atsScore >= 90) suggestions.push('Strong resume. Keep it single-column and re-check after every change.');

  return {
    atsScore,
    resumeStrength,
    breakdown,
    matchedKeywords,
    missingKeywords,
    keywordCoverage: Math.round(keywordCoverage * 1000) / 10,
    detectedDomain: detected.domain,
    targetDomain: career?.category || targetTitle,
    targetRole: targetTitle,
    domainMatch,
    domainNote,
    gapsTo90,
    requiredDetails,
    dataSufficiency,
    extractedSkills,
    extractedProjects,
    extractedEducation,
    extractedExperience,
    extractedCertifications,
    stats: {
      wordCount,
      lineCount: lines.length,
      bulletLines,
      metricCount,
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0] : '',
      linkedin: linkedinMatch,
      github: githubMatch,
    },
    suggestions: suggestions.slice(0, 8),
    analyzedAt: new Date(),
  };
}

/**
 * Build a clean, ATS-friendly resume using ONLY data that really exists:
 * the user's profile, saved skills, projects, certificates, achievements and the parsed resume text.
 * Missing keywords are NOT added. They are returned as missingInputs so the user can supply proof.
 */
export function buildImprovedResume({ user, resumeText = '', analysis, career = null, targetRole = 'AI Engineer', projects = [], certificates = [] }) {
  const stats = analysis?.stats || {};
  const name = user?.name || 'Candidate';
  const role = career?.title || targetRole || 'Software Engineer';
  const required = career?.requiredSkills || [];

  // Skills the user really has: saved profile skills + skills detected in the uploaded resume + skills in saved projects.
  const skillSet = new Set();
  for (const s of user?.skills || []) skillSet.add(s.name);
  for (const s of analysis?.extractedSkills || []) skillSet.add(s);
  for (const p of projects) for (const t of p.techStack || []) skillSet.add(t);
  const skillList = [...skillSet];

  const cleanSource = (resumeText || '').replace(/\\n/g, '\n').replace(/\\t/g, ' ');
  const rawLines = cleanSource.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const oldEmail = stats.email || '';
  const oldPhone = stats.phone || '';
  const linkLine = rawLines.filter((l) => /linkedin\.com|github\.com/i.test(l)).slice(0, 2);

  const header = [
    name.toUpperCase(),
    role,
    [oldEmail, oldPhone, [user?.city, user?.state].filter(Boolean).join(', ')].filter(Boolean).join(' | '),
    ...linkLine,
  ].filter(Boolean);

  const summary = [
    `${user?.degree || 'Student'}${user?.branch ? ` in ${user.branch}` : ''}${user?.college ? `, ${user.college}` : ''}${user?.graduationYear ? ` (Class of ${user.graduationYear})` : ''}.`,
    user?.headline ? `${user.headline}.` : '',
    `Target role: ${role}. Core skills: ${skillList.slice(0, 8).join(', ') || 'not added yet'}.`,
  ]
    .filter(Boolean)
    .join(' ');

  const educationLines = [];
  if (user?.degree || user?.college) {
    educationLines.push(
      `${user?.degree || 'Degree'}${user?.branch ? ` in ${user.branch}` : ''} — ${user?.college || 'Institution'}${user?.university ? `, ${user.university}` : ''}${user?.graduationYear ? ` | Graduating ${user.graduationYear}` : ''}`
    );
  }
  for (const l of analysis?.extractedEducation || []) if (!educationLines.some((e) => e.toLowerCase().includes(l.toLowerCase()))) educationLines.push(l);

  const projectEntries = [];
  if (projects.length) {
    for (const p of projects) {
      const tech = (p.techStack || []).length ? `Tools: ${p.techStack.join(', ')}.` : '';
      const feats = (p.features || []).slice(0, 3).join('; ');
      projectEntries.push(`${p.title}${tech ? ` — ${tech}` : ''} ${p.description || ''}${feats ? ` Key work: ${feats}.` : ''}`.replace(/\s+/g, ' ').trim());
    }
  }
  for (const l of analysis?.extractedProjects || []) {
    if (!projectEntries.some((p) => p.toLowerCase().includes(l.toLowerCase().slice(0, 25)))) projectEntries.push(l);
  }

  const experienceEntries = [
    ...(user?.achievements || []).map((a) => `${a.title}${a.issuer ? ` — ${a.issuer}` : ''}${a.date ? ` (${a.date})` : ''}${a.description ? `: ${a.description}` : ''}`),
    ...(analysis?.extractedExperience || []),
  ].filter((v, i, arr) => arr.findIndex((x) => x.toLowerCase().trim() === v.toLowerCase().trim()) === i).slice(0, 6);

  const certEntries = [];
  for (const c of certificates) certEntries.push(`${c.title} — ${c.provider}${c.issueDate ? ` (${c.issueDate})` : ''}${c.credentialId ? `, ID ${c.credentialId}` : ''}`);
  for (const l of analysis?.extractedCertifications || []) {
    if (!certEntries.some((c) => c.toLowerCase().includes(l.toLowerCase().slice(0, 20)))) certEntries.push(l);
  }

  const sections = [
    header.join('\n'),
    `SUMMARY\n${summary}`,
    `TECHNICAL SKILLS\n${skillList.join(', ') || 'Not added yet'}`,
    projectEntries.length ? `PROJECTS\n${projectEntries.map((p) => `- ${p}`).join('\n')}` : '',
    educationLines.length ? `EDUCATION\n${educationLines.map((e) => `- ${e}`).join('\n')}` : '',
    experienceEntries.length ? `EXPERIENCE & ACHIEVEMENTS\n${experienceEntries.map((e) => `- ${e}`).join('\n')}` : '',
    certEntries.length ? `CERTIFICATIONS\n${certEntries.map((c) => `- ${c}`).join('\n')}` : '',
  ].filter(Boolean);

  const improvedText = sections.join('\n\n');

  // Which required skills still have no real evidence in the user's data?
  const improvedLower = improvedText.toLowerCase();
  const missingInputs = required
    .filter((r) => !hasKeyword(improvedLower, r.name))
    .map((r) => ({
      field: r.name,
      priority: r.priority,
      why: `Required for ${role} (${r.priority}). It is not in your profile or resume, so it was not added.`,
      example: `Add a project or course where you used ${r.name}, then save it in your profile or paste the new line in the resume text.`,
    }));

  return { improvedText, skillList, projectCount: projectEntries.length, educationCount: educationLines.length, certCount: certEntries.length, missingInputs };
}

/**
 * AI exposure weights (0 to 1) per career slug, used by the demand forecast.
 * Higher value = more tasks that AI tools can automate, so job growth is reduced.
 */
export const AI_EXPOSURE = {
  'ai-engineer': 0.12,
  'machine-learning-engineer': 0.15,
  'data-scientist': 0.22,
  'software-engineer': 0.28,
  'full-stack-developer': 0.25,
  'cyber-security-analyst': 0.15,
  'cloud-engineer': 0.2,
  'devops-engineer': 0.26,
  'product-manager': 0.18,
  'ui-ux-designer': 0.34,
  'data-analyst': 0.48,
  'business-analyst': 0.5,
};
