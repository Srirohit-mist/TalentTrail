import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import { exploreLiveSalaries } from './liveMarketService.js';

const geminiClient = env.geminiApiKey ? new GoogleGenerativeAI(env.geminiApiKey) : null;

const GEMINI_TIMEOUT_MS = 9000;

async function withTimeout(promise, ms, label = 'AI request') {
  let timerId;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timerId = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

async function callGemini(systemPrompt, userPrompt, { json = false, retries = 1 } = {}) {
  if (!geminiClient) return null;
  const model = geminiClient.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: json ? { responseMimeType: 'application/json' } : undefined,
  });

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await withTimeout(
        model.generateContent(`${systemPrompt}\n\n${userPrompt}`),
        GEMINI_TIMEOUT_MS,
        'Gemini API'
      );
      return { text: result.response.text(), provider: 'gemini' };
    } catch (error) {
      console.error(`Gemini API attempt ${attempt + 1} failed:`, error.message);
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  return null;
}

function safeParseJson(str) {
  try {
    const cleaned = str.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

export function scoreCareerMatch(user, career, latestResumeText = '') {
  const userSkills = new Set((user?.skills || []).map((s) => s.name.toLowerCase()));
  const userInterests = new Set((user?.interests || []).map((i) => i.toLowerCase()));
  const resumeLower = (latestResumeText || '').toLowerCase();
  const targetGoal = (user?.preferences?.targetRole || '').toLowerCase();

  const reqSkills = career.requiredSkills || [];
  let matchedWeight = 0;
  const matchedSkills = [];
  const missingSkills = [];

  for (const req of reqSkills) {
    const lower = req.name.toLowerCase();
    const hasSkill =
      userSkills.has(lower) ||
      [...userSkills].some((us) => us.includes(lower) || lower.includes(us)) ||
      resumeLower.includes(lower);
    const weight = req.priority === 'Critical' ? 1.4 : req.priority === 'High' ? 1.1 : 0.8;
    if (hasSkill) {
      matchedWeight += weight;
      matchedSkills.push(req.name);
    } else {
      missingSkills.push(req.name);
    }
  }

  const totalWeight = reqSkills.reduce(
    (acc, r) => acc + (r.priority === 'Critical' ? 1.4 : r.priority === 'High' ? 1.1 : 0.8),
    0
  ) || 1;
  const skillScore = (matchedWeight / totalWeight) * 65;

  const interestHits = (career.interests || []).filter((i) => userInterests.has(i.toLowerCase())).length;
  const interestScore = Math.min(20, interestHits * 8 + (career.category && userInterests.has(career.category.toLowerCase()) ? 6 : 0));

  const goalBoost =
    targetGoal && (career.title.toLowerCase().includes(targetGoal) || targetGoal.includes(career.title.toLowerCase()))
      ? 15
      : 0;

  // The percentage is only skills + interests. A matching target role is used for ordering,
  // never added as free points, so an empty profile cannot show a 15% "match".
  const matchPercent = Math.round(Math.min(98, Math.max(0, skillScore + interestScore)));
  return { matchPercent, matchedSkills, missingSkills, goalAligned: goalBoost > 0 };
}

export async function generateCareerRecommendations(user, careers, latestResumeText = '') {
  return careers
    .map((c) => {
      const obj = c.toObject ? c.toObject() : c;
      const evalRes = scoreCareerMatch(user, obj, latestResumeText);
      return {
        ...obj,
        matchPercent: evalRes.matchPercent,
        goalAligned: evalRes.goalAligned,
        matchedSkills: evalRes.matchedSkills,
        missingSkills: evalRes.missingSkills,
      };
    })
    .sort((a, b) => Number(b.goalAligned) - Number(a.goalAligned) || b.matchPercent - a.matchPercent);
}

// Shared, deterministic Career DNA formula. The client uses the same formula for live preview.
export function computeCareerDNA({ user, answers = {}, career = null }) {
  // 0-99: a trait with no evidence stays low instead of being lifted to a friendly floor.
  const clamp = (n) => Math.max(0, Math.min(99, Math.round(n)));
  const skills = user?.skills || [];
  const skillAvg = skills.length ? skills.reduce((a, b) => a + (b.level || 0), 0) / skills.length : null;
  const achievements = user?.achievements?.length || 0;
  const interests = user?.interests?.length || 0;

  // Real domain fit: how many of the target role's required skills the user has, with level.
  let domainFit = null;
  let matchedCount = 0;
  let requiredCount = 0;
  if (career?.requiredSkills?.length) {
    requiredCount = career.requiredSkills.length;
    const lookup = new Map(skills.map((s) => [String(s.name).toLowerCase(), s.level || 0]));
    for (const req of career.requiredSkills) {
      const key = String(req.name).toLowerCase();
      let level = lookup.get(key);
      if (level === undefined) {
        const hit = [...lookup.entries()].find(([n]) => n.includes(key) || key.includes(n));
        if (hit) level = hit[1];
      }
      if (level !== undefined) {
        matchedCount += 1;
        domainFit = (domainFit || 0) + (level / (req.targetLevel || 80)) * 100;
      }
    }
    // A role with requirements and zero matched skills is a 0% fit, not 30%.
    domainFit = matchedCount ? Math.min(99, Math.round(domainFit / matchedCount)) : 0;
  }

  // Only real profile data feeds the pre-filled values. Nothing is invented.
  const fallbackTechnical = skillAvg !== null ? Math.round(skillAvg) : 0;
  const fallbackAnalytical = skillAvg !== null ? Math.round(skillAvg * 0.92) : 0;
  const fallbackLeadership = Math.min(95, achievements * 15);
  const fallbackCreativity = Math.min(95, interests * 8);
  const fallbackCommunication = Math.min(95, matchedCount * 10);

  const aTech = Number.isFinite(Number(answers.technical)) && answers.technical !== undefined ? Number(answers.technical) : fallbackTechnical;
  const aAnal = Number.isFinite(Number(answers.analytical)) && answers.analytical !== undefined ? Number(answers.analytical) : fallbackAnalytical;
  const aLead = Number.isFinite(Number(answers.leadership)) && answers.leadership !== undefined ? Number(answers.leadership) : fallbackLeadership;
  const aCrea = Number.isFinite(Number(answers.creativity)) && answers.creativity !== undefined ? Number(answers.creativity) : fallbackCreativity;
  const aComm = Number.isFinite(Number(answers.communication)) && answers.communication !== undefined ? Number(answers.communication) : fallbackCommunication;

  const analytical = clamp(skillAvg !== null ? aAnal * 0.65 + skillAvg * 0.35 : aAnal);
  const technical = clamp(skillAvg !== null ? aTech * 0.55 + skillAvg * 0.45 : aTech);
  const leadership = clamp(aLead);
  const creativity = clamp(aCrea);
  const communication = clamp(aComm);
  const resolvedDomainFit = domainFit !== null ? domainFit : clamp((analytical + technical + communication) / 3);
  const overallCompatibility = clamp(
    (analytical + technical + leadership + creativity + communication + resolvedDomainFit) / 6
  );

  const hasEvidence =
    skills.length > 0 || achievements > 0 || interests > 0 || matchedCount > 0 ||
    Object.values(answers || {}).some((v) => Number(v) > 0);

  let archetype = hasEvidence ? 'Applied Systems Builder' : 'Not enough data yet';
  const sorted = Object.entries({ analytical, technical, leadership, creativity, communication, domainFit: resolvedDomainFit }).sort(
    (a, b) => b[1] - a[1]
  );
  if (hasEvidence) {
    if (technical >= 80 && analytical >= 80) archetype = 'Deep-Tech AI & Systems Builder';
    else if (creativity >= technical && creativity >= leadership) archetype = 'Product & Experience Crafter';
    else if (leadership >= analytical && leadership >= technical) archetype = 'Strategic Engineering Lead';
    else if (communication >= technical) archetype = 'Technical Communicator & Bridge Builder';
  }

  const labelMap = {
    analytical: 'Analytical Problem Solving',
    technical: 'Technical Depth',
    leadership: 'Team Ownership',
    creativity: 'Product Creativity',
    communication: 'Communication',
    domainFit: `Domain Fit (${career?.title || user?.preferences?.targetRole || 'Target Role'})`,
  };
  const strengths = sorted.slice(0, 3).map(([k, v]) => `${labelMap[k]} (${v}%)`);
  const weakest = sorted[sorted.length - 1];
  const weakestLabel = labelMap[weakest[0]];
  const targetRole = career?.title || user?.preferences?.targetRole || 'your target role';

  const summary = hasEvidence
    ? `Scores are calculated from your ${skills.length} saved skill${skills.length === 1 ? '' : 's'}${
        skillAvg !== null ? ` (average level ${Math.round(skillAvg)}%)` : ' (no skill levels saved yet)'
      }, ${achievements} achievement${achievements === 1 ? '' : 's'}, ${interests} interest${interests === 1 ? '' : 's'}${
        career?.requiredSkills?.length ? ` and ${matchedCount} of ${requiredCount} skills required for ${career.title}` : ''
      }. Your strongest area is ${strengths[0]}. Your lowest area is ${weakestLabel} (${weakest[1]}%). Overall compatibility with ${targetRole}: ${overallCompatibility}%.`
    : `Nothing to score yet. Add your skills (with levels), achievements and interests in your profile, or move the self-assessment sliders, and every number here is recalculated from that evidence.`;

  return {
    analytical,
    technical,
    leadership,
    creativity,
    communication,
    domainFit: resolvedDomainFit,
    overallCompatibility,
    archetype,
    strengths,
    summary,
    basis: {
      skillAvg: skillAvg !== null ? Math.round(skillAvg) : null,
      skillCount: skills.length,
      achievements,
      interests,
      matchedRequiredSkills: matchedCount,
      requiredSkills: requiredCount,
      targetRole,
      domainFitFromSkills: domainFit !== null,
    },
    weakestArea: { key: weakest[0], label: weakestLabel, value: weakest[1] },
    lastAnalyzed: new Date(),
  };
}

export async function analyzeCareerDNA(user, answers = {}, career = null) {
  return computeCareerDNA({ user, answers, career });
}

export async function chatWithCareerAssistant(user, message, contextData = {}) {
  const savedSkills = (user?.skills || []).map((s) => `${s.name} (${s.level}%)`);
  const skills = savedSkills.length ? savedSkills.join(', ') : 'none saved yet';
  const targetRole = user?.preferences?.targetRole || 'AI Engineer';
  const resumeSummary = contextData.latestResume
    ? `Latest ATS Score: ${contextData.latestResume.atsScore}/100, Missing Keywords: ${(contextData.latestResume.missingKeywords || []).join(', ') || 'none' }`
    : 'No resume uploaded yet';
  const progressSummary = `${contextData.totalHours || 0} study hours logged across ${contextData.sessionCount || 0} sessions`;
  const internshipsList = (contextData.matchingInternships || []).map((i) => `${i.title} at ${i.company} (${i.source}, ${i.stipendINR})`).join('; ');
  const missingKeywords = contextData.latestResume?.missingKeywords || [];

  const systemPrompt = `You are TalentTrail India AI Career Assistant.
Student Profile:
- Name: ${user?.name || 'Student'} (${user?.degree || 'B.Tech'} ${user?.branch || 'CSE'}, ${user?.college || ''}, ${user?.city || ''}, ${user?.state || ''})
- Target Role: ${targetRole}
- Skills: ${skills}
- Resume Status: ${resumeSummary}
- Progress History: ${progressSummary}
- Top Matching Indian Internships: ${internshipsList || 'none loaded'}
Only use facts that appear above. If the student has no saved skills or no resume audit, say so instead of inventing experience. Give concrete, India-relevant career guidance mentioning NPTEL/SWAYAM, Internshala/AICTE, Naukri/LinkedIn India, and Indian salary expectations in ₹ LPA when appropriate.`;

  const historyText = (user?.assistantHistory || [])
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Student' : 'Assistant'}: ${h.content}`)
    .join('\n');

  const llm = await callGemini(systemPrompt, `${historyText}\nStudent: ${message}`);
  if (llm?.text) return { reply: llm.text, provider: 'gemini' };

  const lower = message.toLowerCase();
  if (lower.includes('learn next')) {
    return {
      provider: 'talenttrail-india-engine',
      reply: `Based on your **${targetRole}** goal, **${progressSummary}**, and saved skills (${skills}):\n\n1. **Close High-Priority Gaps:** ${
        missingKeywords.length
          ? `Focus next on **${missingKeywords.slice(0, 2).join(' & ')}** (from your last ATS audit).`
          : 'Run a resume audit in Resume Lab first, then work on the highest-priority missing keywords it lists.'
      }\n2. **Recommended Indian Course:** Complete the *NPTEL / IIT Madras Deep Learning* or *SWAYAM* track to earn an AICTE-recognized credential.\n3. **Apply Proof of Work:** Ship 1 intermediate project from Project Recommender and log your study sessions in Analytics Center.`,
    };
  }
  if (lower.includes('internship')) {
    return {
      provider: 'talenttrail-india-engine',
      reply: `${
        (contextData.matchingInternships || []).length
          ? `Top live internships in the catalogue right now:\n\n${contextData.matchingInternships
              .map((i, idx) => `${idx + 1}. **${i.title}** — ${i.company} (${i.source} • ${i.stipendINR} • ${i.location})`)
              .join('\n')}`
          : 'No internship records are loaded right now, so I cannot list specific openings.'
      }\n\nVisit **Opportunity Hub** to see the live list and track your application status.`,
    };
  }
  if (lower.includes('data scientist')) {
    return {
      provider: 'talenttrail-india-engine',
      reply: `A standard **Data Scientist roadmap in India**:\n\n- **Month 1–2:** Master **SQL Window Functions**, **Python (Pandas/NumPy)**, and **Probability & Statistics** (NPTEL / Great Learning).\n- **Month 3–4:** Build **Scikit-Learn** classification/forecasting models + **Power BI** dashboards using Indian fintech/UPI or e-commerce datasets.\n- **Month 5–6:** Publish 2 projects on GitHub, target **80+ ATS** in Resume Lab, and apply to Internshala & AICTE Data Analytics internships.\n\nThis is a study plan, not a salary estimate — check Salary Explorer for live pay bands.`,
    };
  }
  if (lower.includes('resume')) {
    return {
      provider: 'talenttrail-india-engine',
      reply: `Resume Diagnostics (${resumeSummary}):\n\n1. **Add Missing Keywords:** ${
        missingKeywords.length
          ? missingKeywords.join(', ')
          : 'Upload your resume in Resume Lab — it will list the exact keywords your target role expects and which ones are missing.'
      }\n2. **Quantify Every Project Bullet:** State architecture, dataset scale, and measurable improvement (only if it is true for your project).\n3. **Highlight Indian Credentials:** Place NPTEL/SWAYAM ranks, Smart India Hackathon participation, and GitHub links cleanly near the top.`,
    };
  }

  return {
    provider: 'talenttrail-india-engine',
    reply: `Hello ${user?.name?.split(' ')[0] || 'Student'}! Looking at your **${targetRole}** trajectory (${progressSummary}, ${resumeSummary}):\n\n- ${
      savedSkills.length
        ? `Leverage your strongest skills: **${savedSkills.slice(0, 3).join(', ')}**.`
        : 'Add your skills in your profile so I can talk about your actual strengths instead of guessing.'
    }\n- Review your **1-Year Career Roadmap**, practice a **Domain Mock Interview**, and apply to matched **AICTE / Internshala** opportunities this week.`,
  };
}

export async function generateProjectRecommendations({ careerGoal = 'AI Engineer', skills = [], experience = 'Intermediate' }) {
  const skillList = skills.length ? skills.join(', ') : 'Python, React.js, Node.js, MongoDB';
  const llm = await callGemini(
    'You are a Principal Indian Tech Architect. Return JSON array of 3 projects (one Beginner, one Intermediate, one Advanced) with keys: title, difficulty, description, features (array), techStack (array), architecture (string), database (string), roadmap (array).',
    `Career Goal: ${careerGoal}\nCurrent Skills: ${skillList}\nExperience Level: ${experience}`,
    { json: true }
  );
  const parsed = llm ? safeParseJson(llm.text) : null;
  if (Array.isArray(parsed) && parsed.length >= 2) return parsed;

  return [
    {
      careerGoal,
      difficulty: 'Beginner',
      title: `${careerGoal} Foundation CLI & Analytics Tracker`,
      description: `Clean starter system for aspiring ${careerGoal}s in India to practice data modeling, validation, and REST workflows.`,
      features: ['Structured CRUD endpoints', 'Input validation & error handling', 'Summary metrics dashboard'],
      techStack: skills.slice(0, 3).length ? skills.slice(0, 3) : ['Python', 'SQL', 'React.js'],
      architecture: 'Client UI -> Express / FastAPI Validation Layer -> Database Schema',
      database: 'MongoDB Atlas or PostgreSQL with indexed queries',
      roadmap: ['Design schemas & validation', 'Build core REST endpoints', 'Create responsive UI & charts', 'Write unit tests'],
    },
    {
      careerGoal,
      difficulty: 'Intermediate',
      title: `India ${careerGoal} Intelligence Studio`,
      description: `Production-grade intermediate project solving Indian campus, fintech, or public-data workflows with ${skillList}.`,
      features: ['JWT authentication & RBAC', 'Real-time filtering & Recharts telemetry', 'Automated PDF / JSON export'],
      techStack: skills.slice(0, 4).length ? skills.slice(0, 4) : ['React 19', 'TypeScript', 'Node.js', 'MongoDB'],
      architecture: 'React SPA -> Express API Gateway -> Business Logic Services -> MongoDB Aggregations',
      database: 'MongoDB Atlas with compound indexes & schema validation',
      roadmap: ['Set up auth & core models', 'Implement domain API & filters', 'Build analytics dashboard', 'Deploy to Vercel & Railway'],
    },
    {
      careerGoal,
      difficulty: 'Advanced',
      title: `Scalable Multi-Service ${careerGoal} Platform`,
      description: `Enterprise-ready architecture demonstrating distributed caching, AI evaluation pipelines, and observability for ${careerGoal} interviews.`,
      features: ['Hybrid search / ML scoring pipeline', 'Automated evaluation & regression harness', 'Containerized cloud deployment'],
      techStack: [...new Set([...(skills.slice(0, 3)), 'Docker', 'AWS', 'Gemini API'])],
      architecture: 'Edge CDN -> API Gateway -> Async Worker Queue -> AI / ML Service -> MongoDB Atlas + Redis',
      database: 'MongoDB Atlas + Redis Caching & Telemetry Store',
      roadmap: ['Architect service boundaries', 'Build AI/ML evaluation pipeline', 'Add Docker & CI/CD checks', 'Load test & benchmark latency'],
    },
  ];
}

// ---------------------------------------------------------------------------
// Interview answer evaluation
// ---------------------------------------------------------------------------

// Frequent English words. Used only to tell real sentences apart from
// keyboard-mash input such as "bdbdde".
const COMMON_ENGLISH_WORDS = new Set(
  (
    'a about above after again all also am an and any are as at be because been before being below between both but by ' +
    'can could did do does doing down during each few for from further had has have having he her here hers him his how ' +
    'i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she ' +
    'should so some such than that the their them then there these they this those through to too under until up very ' +
    'was we were what when where which while who whom why will with would you your yours yes use used using make made ' +
    'get got give given take took work works worked want wanted need needed know knew think thought say said go went ' +
    'come came see seen look looked find found tell told ask asked try tried keep kept let put mean meant start started ' +
    'run ran build built create created design designed develop developed implement implemented lead led manage managed ' +
    'improve improved reduce reduced increase increased help helped show showed understand understood explain explained ' +
    'choose chose pick picked add added change changed move moved live lived believe believed hold held bring brought ' +
    'happen happened write wrote provide provided sit stand lose lost pay paid meet met include included continue ' +
    'set setting learn learned learnings real really actually basically also however therefore because since while ' +
    'first second third next finally then later before after during already still even much many lot little big small ' +
    'good better best bad worse worst problem solution result impact team project projects user users customer customers'
  ).split(/\s+/)
);

const TECHNICAL_WORDS = new Set(
  (
    'api apis database databases db server servers client clients cache caching cached queue queues redis sql nosql ' +
    'mongodb postgres postgresql mysql index indexes indexing latency throughput scalability scaling architecture ' +
    'microservice microservices docker kubernetes aws azure gcp cloud deployment deploy ci cd pipeline pipelines ' +
    'test tests testing unit integration algorithm algorithms complexity python java javascript typescript react node ' +
    'express tensorflow pytorch model models training inference feature features etl analysis analytics dashboard ' +
    'security authentication authorization jwt encryption rest restful graphql git monitoring logging performance ' +
    'optimization optimize memory cpu concurrency thread threads async asynchronous sharding replication consistency ' +
    'availability spark hadoop kafka ml ai llm llms prompt prompts vector vectors embedding embeddings classification ' +
    'regression clustering accuracy precision recall f1 validation overfitting bias variance numpy pandas statistics ' +
    'hypothesis kpi stakeholder deadline collaboration communication conflict priority tradeoff impact revenue cost ' +
    'smart aadhaar upi fintech healthcare ecommerce recommendation search ranking crawler scraping component state ' +
    'props hook hooks redux css html figma wireframe prototype usability accessibility responsive agile scrum sprint ' +
    'roadmap requirement documentation debugging refactor commit branch merge versioning typescript oop solid'
  ).split(/\s+/)
);

const TECHNICAL_PHRASES = [
  'machine learning', 'deep learning', 'data structure', 'data structures', 'system design', 'load balancer',
  'code review', 'unit test', 'unit tests', 'cross validation', 'cross-validation', 'a/b test', 'user research',
  'feature engineering', 'model training', 'neural network', 'design pattern', 'time complexity', 'space complexity',
  'rest api', 'api gateway', 'message queue', 'rate limit', 'rate limiting', 'database index', 'primary key',
  'foreign key', 'data pipeline', 'ci/cd', 'test coverage', 'root cause', 'trade off', 'trade-off', 'edge case',
  'edge cases', 'user story', 'user stories', 'product requirement', 'product requirements', 'design document',
  'p95 latency', 'p99 latency', 'error rate', 'cache invalidation', 'connection pool', 'memory leak', 'race condition',
];

const STRUCTURE_WORDS = new Set(
  'first then next finally because so therefore result impact learned however instead example approach reason conclusion while after before step steps problem solution action outcome'.split(/\s+/)
);

function tokenize(text) {
  return (String(text || '').toLowerCase().match(/[a-z][a-z0-9+#.-]*/g) || []).filter(Boolean);
}

// Light stemming so "index" matches "indexing"/"indexed" and "deploy" matches "deployed".
// Without this, a correct answer could be told it "never mentions" the question's terms.
function stem(word) {
  const w = String(word || '').toLowerCase();
  if (w.length <= 4) return w;
  if (w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

// Prompt scaffolding ("walk me through…") is not content, so it is not used for relevance.
const PROMPT_WORDS = new Set(
  'walk explain describe tell talk discuss share give show me us about your you would could should please question answer'.split(/\s+/)
);

function clampScore(value, min = 0, max = 100) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function trimTo(text, length) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}

/**
 * Reads only what is actually in the answer. Nothing here is generated, so a
 * gibberish answer cannot collect credit for strengths it never showed.
 */
function readInterviewEvidence({ answer, question, category }) {
  const tokens = tokenize(answer);
  const lower = ` ${String(answer).toLowerCase()} `;
  const questionTokens = tokenize(question).filter(
    (token) => token.length > 2 && !COMMON_ENGLISH_WORDS.has(token) && !PROMPT_WORDS.has(token)
  );
  const questionKeywords = new Set(questionTokens);
  const questionStems = new Set(questionTokens.map(stem));
  const answerStems = new Set(tokens.map(stem));

  const techHits = new Set(tokens.filter((token) => TECHNICAL_WORDS.has(token)));
  for (const phrase of TECHNICAL_PHRASES) {
    if (lower.includes(phrase)) techHits.add(phrase);
  }

  // Stem-level match: "index" in the answer covers "indexing" in the question.
  const questionHits = new Set([...questionStems].filter((keyword) => answerStems.has(keyword)));
  const structureHits = new Set(tokens.filter((token) => STRUCTURE_WORDS.has(token)));
  const recognised = tokens.filter(
    (token) => COMMON_ENGLISH_WORDS.has(token) || TECHNICAL_WORDS.has(token) || questionStems.has(stem(token))
  );
  const metrics = answer.match(
    /\b\d+(?:\.\d+)?\s*(?:%|percent|ms|milliseconds|seconds?|secs?|minutes?|hours?|k|m|million|billion|lakh|crore|users?|requests?|records?|rows?|x)\b/gi
  ) || [];
  const sentences = String(answer)
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.split(/\s+/).filter(Boolean).length >= 2);
  const hasOwnExample = /\b(i|we)\s+(built|led|designed|implemented|migrated|shipped|reduced|improved|created|deployed|fixed|optimised|optimized)\b/i.test(
    answer
  );

  const recognisedRatio = tokens.length ? recognised.length / tokens.length : 0;
  // Real prose: some words in common use, an actual sentence, not one long blob.
  const meaningful = tokens.length >= 5 && recognised.length >= 3 && recognisedRatio >= 0.2;

  return {
    tokens,
    questionKeywords,
    techHits,
    questionHits,
    structureHits,
    metrics: [...new Set(metrics.map((m) => m.trim()))],
    sentences,
    hasOwnExample,
    recognisedRatio,
    meaningful,
  };
}

/** Evidence-based score, 0–100, with a hard ceiling for thin answers. */
function scoreFromEvidence(signals) {
  const lengthPts = Math.min(20, Math.round(signals.tokens.length / 3)); // 60 words → full marks
  const relevancePts = Math.min(20, signals.questionHits.size * 4);
  const technicalPts = Math.min(20, signals.techHits.size * 4);
  const structurePts = Math.min(15, signals.structureHits.size * 3);
  const metricPts = Math.min(10, signals.metrics.length * 5);
  const clarityPts = signals.sentences.length >= 2 ? 10 : signals.sentences.length * 5;
  const examplePts = signals.hasOwnExample ? 5 : 0;

  const evidenceTotal = lengthPts + relevancePts + technicalPts + structurePts + metricPts + clarityPts + examplePts;

  let overall = signals.meaningful ? clampScore(evidenceTotal, 5, 95) : 4;
  // A 6-word answer cannot honestly be "good" even if the words are real.
  if (signals.meaningful && signals.tokens.length < 12) overall = Math.min(overall, 35);
  else if (signals.meaningful && signals.tokens.length < 25) overall = Math.min(overall, 55);

  const technical = signals.meaningful
    ? clampScore(technicalPts * 3 + relevancePts * 1.2 + lengthPts * 0.5 + examplePts + metricPts)
    : 2;
  const communication = signals.meaningful
    ? clampScore(clarityPts * 6 + lengthPts * 1.5 + structurePts * 0.5)
    : 3;
  const domain = signals.meaningful
    ? clampScore(
        signals.techHits.size * 16 +
          (signals.structureHits.size ? 8 : 0) +
          (signals.metrics.length ? 12 : 0) +
          Math.min(20, Math.round(signals.tokens.length / 4))
      )
    : 2;

  return {
    overall,
    technical: Math.min(technical, overall + 15, 97),
    communication: Math.min(communication, overall + 15, 96),
    domain: Math.min(domain, overall + 15, 96),
  };
}

function interviewVerdict(overall, meaningful) {
  if (!meaningful) return 'Not an assessable answer';
  if (overall >= 75) return 'Strong answer';
  if (overall >= 55) return 'Decent answer, needs specifics';
  return 'Too thin to judge — needs more detail';
}

function buildInterviewFeedback({ role, category, question, answer, signals, scores }) {
  const strengths = [];
  const improvements = [];

  if (!signals.meaningful) {
    improvements.push(
      'This answer has no readable, question-related content, so it could not be scored. Write plain sentences that answer the question.'
    );
    improvements.push(
      `You typed “${trimTo(answer, 40) || '(empty)'}”. A ${category} answer needs 60–120 words of real explanation.`
    );
  } else {
    if (signals.metrics.length) {
      strengths.push(`Quantified the impact with ${signals.metrics.slice(0, 3).join(', ')}.`);
    }
    if (signals.techHits.size >= 2) {
      strengths.push(`Used relevant technical detail: ${[...signals.techHits].slice(0, 3).join(', ')}.`);
    }
    if (signals.questionHits.size >= 2) {
      strengths.push(`Stayed on the asked topic (${[...signals.questionHits].slice(0, 3).join(', ')}).`);
    }
    if (signals.structureHits.size >= 2) {
      strengths.push('Explained the reasoning in an easy-to-follow order.');
    }
    if (signals.hasOwnExample) {
      strengths.push('Backed the answer with something you personally built or did.');
    }

    if (signals.tokens.length < 25) {
      improvements.push(
        `Only ${signals.tokens.length} words were given. Aim for 60–120 words so your reasoning is visible.`
      );
    }
    if (signals.questionHits.size === 0) {
      const asked = [...signals.questionKeywords].slice(0, 4).join(', ');
      improvements.push(
        asked
          ? `The answer does not pick up the question's key terms (${asked}). Tie your answer explicitly to what was asked.`
          : 'The answer does not address the specific question that was asked.'
      );
    }
    if (signals.techHits.size === 0) {
      improvements.push(
        `No technical specifics were found. For a ${category} question, name the tool, algorithm or step you would use and why.`
      );
    }
    if (signals.metrics.length === 0) {
      improvements.push('Add one measurable result (latency, accuracy, users, %, ₹) from your own work.');
    }
    if (signals.structureHits.size === 0) {
      improvements.push('Structure it as: situation → what you did → why → result.');
    }
    if (!improvements.length) {
      improvements.push('Every automated check passed. Rehearse it aloud once and keep it to about 90 seconds.');
    }
  }

  const idealAnswer = `A strong ${role} (${category}) answer to “${trimTo(question, 90)}” is 60–120 words: ` +
    '(1) one-line summary of your approach, (2) the exact tool, algorithm or step you used and why, ' +
    '(3) one trade-off or failure case you considered, (4) a measurable result.';

  return {
    overallScore: scores.overall,
    technicalScore: scores.technical,
    communicationScore: scores.communication,
    domainScore: scores.domain,
    strengths,
    improvements,
    idealAnswer,
    // Human-readable verdict used by the client when a score is too low to be meaningful.
    verdict: interviewVerdict(scores.overall, signals.meaningful),
    evidence: {
      wordCount: signals.tokens.length,
      relevantWords: signals.questionHits.size,
      technicalTerms: signals.techHits.size,
      metrics: signals.metrics.length,
      meaningful: signals.meaningful,
    },
  };
}

/**
 * Evaluates a mock-interview answer.
 *
 * Scores are derived from what the answer actually contains. A nonsense answer
 * such as "bdbdde" scores near zero instead of inheriting a friendly baseline,
 * and the LLM (when configured) can never push a thin answer above its
 * evidence ceiling.
 */
export async function evaluateInterviewResponse({ role, category, question, answer }) {
  const clean = String(answer || '').trim();
  const signals = readInterviewEvidence({ answer: clean, question, category });
  const scores = scoreFromEvidence(signals);
  const fallback = buildInterviewFeedback({ role, category, question, answer: clean, signals, scores });

  // Do not spend an LLM call on input that contains no answer at all.
  if (!signals.meaningful) return fallback;

  const llm = await callGemini(
    'You are a Senior Engineering Manager at an Indian product company. Evaluate the interview answer only on what it actually says. ' +
      'Return JSON: { overallScore, technicalScore, communicationScore, domainScore, strengths: string[], improvements: string[], idealAnswer: string }. ' +
      'Scores must be 0-100 integers and must drop sharply when the answer is short, vague, or off-topic. Do not invent achievements.',
    `Role: ${role}\nCategory: ${category}\nQuestion: ${question}\nCandidate Answer: ${clean}`,
    { json: true }
  );
  const parsed = llm ? safeParseJson(llm.text) : null;
  if (!parsed?.overallScore) return fallback;

  const evidenceCeiling = signals.tokens.length < 12 ? 35 : signals.tokens.length < 25 ? 55 : 100;
  const cap = (value, max) => Math.min(clampScore(value, 0, max), evidenceCeiling, max);
  const finalOverall = cap(parsed.overallScore, 95);

  return {
    ...fallback,
    overallScore: finalOverall,
    technicalScore: cap(parsed.technicalScore ?? fallback.technicalScore, 97),
    communicationScore: cap(parsed.communicationScore ?? fallback.communicationScore, 96),
    domainScore: cap(parsed.domainScore ?? fallback.domainScore, 96),
    // The verdict follows the final (capped) score, not the pre-cap fallback.
    verdict: interviewVerdict(finalOverall, signals.meaningful),
    // A thin answer cannot earn LLM praise: below 45 the evidence-based list is used.
    strengths: finalOverall >= 45 && Array.isArray(parsed.strengths) && parsed.strengths.length
      ? parsed.strengths.filter(Boolean).slice(0, 5)
      : fallback.strengths,
    improvements: Array.isArray(parsed.improvements) && parsed.improvements.length
      ? parsed.improvements.filter(Boolean).slice(0, 5)
      : fallback.improvements,
    idealAnswer: trimTo(parsed.idealAnswer, 1200) || fallback.idealAnswer,
  };
}

export async function generateIndiaSalaryBenchmark(user, { role = 'AI Engineer', offeredLPA = 10, city = 'Bengaluru', experience = '0–1 years' }) {
  // Live India salary data from the Jobspiq feed (no hardcoded salary table).
  const live = await exploreLiveSalaries({ role, experience });
  if (!live.live) {
    // Never invent a market range when the live source is down. Keep the offer
    // tools usable and explicitly mark the result as unavailable instead.
    const offer = Number(offeredLPA) || 0;
    const estMonthlyInHandINR = Math.round((offer * 100000 * 0.84) / 12);
    return {
      percentiles: offer > 0 ? [{ label: 'Your Offer', lpa: offer }] : [],
      targetLPA: offer,
      estMonthlyInHandINR,
      source: live.source || { name: 'Jobspiq' },
      roleFamily: null,
      experienceBand: experience,
      live: false,
      stale: true,
      summary: `Live salary data for ${role} is temporarily unavailable. Your offer is shown, but no market percentile or negotiation target is being claimed until Jobspiq refreshes.`,
      negotiationEmail: `Dear Hiring Team,\n\nThank you for extending the offer for the ${role} position${city ? ` in ${city}` : ''}. I am excited about the opportunity. Could you please share the compensation structure, including fixed pay, variable pay, benefits, and the next appraisal cycle?\n\nBest regards,\n${user?.name || 'Candidate'}`,
      tips: [
        'Compare fixed base, variable pay, ESOPs, benefits, and the appraisal cycle before accepting an offer.',
        'Retry later to load the live Jobspiq market benchmark; the platform does not substitute a made-up salary range.',
      ],
      error: live.error || 'Live salary data is not available right now.',
    };
  }
  const { p25, p50, p75, p90 } = live.bands;
  const offer = Number(offeredLPA) || 0;
  const targetLPA = Math.max(Math.round(offer * 1.15 * 10) / 10, p75);
  const estMonthlyInHandINR = Math.round((offer * 100000 * 0.84) / 12);
  const asOf = live.source?.asOf || '';

  const llm = await callGemini(
    'You are an Indian Tech Compensation Advisor. Return JSON: { summary: string, negotiationEmail: string, tips: string[] }.',
    `Role: ${role}, City: ${city}, Experience: ${live.query.experience}, Offered CTC: ₹${offeredLPA} LPA, Live India P50: ₹${p50} LPA (Jobspiq ${asOf}), Target: ₹${targetLPA} LPA`,
    { json: true }
  );
  const parsed = llm ? safeParseJson(llm.text) : null;

  return {
    percentiles: [
      { label: 'P25', lpa: p25 },
      { label: 'Your Offer', lpa: offer },
      { label: 'P50 Median', lpa: p50 },
      { label: 'P75 Target', lpa: p75 },
      { label: 'P90 Top', lpa: p90 },
    ],
    targetLPA,
    estMonthlyInHandINR,
    source: live.source,
    roleFamily: live.roleFamily,
    experienceBand: live.query.experience,
    live: true,
    summary:
      parsed?.summary ||
      `Live Jobspiq data (${asOf}) puts ${role} (${live.query.experience}, ${live.roleFamily}) at a median of ₹${p50} LPA. Employers who state pay list ₹${p25}–₹${p75} LPA for this group. City is not split in this free feed. An anchor near ₹${targetLPA} LPA is realistic when your projects and certifications support it.`,
    negotiationEmail:
      parsed?.negotiationEmail ||
      `Dear Hiring Team,\n\nThank you for extending the offer for the ${role} position${city ? ` in ${city}` : ''}. I am very excited about the team and roadmap.\n\nBased on live Indian job-posting pay data for ${role} (${live.query.experience}) and my hands-on projects in ${(user?.skills || []).slice(0, 3).map((s) => s.name).join(', ') || 'the skills listed in my resume'}, would there be flexibility to revise the fixed CTC closer to ₹${targetLPA} LPA (or include a joining bonus)?\n\nLooking forward to joining and contributing from day one.\n\nBest regards,\n${user?.name || 'Candidate'}`,
    tips: parsed?.tips || [
      'Clarify Fixed Base vs Variable Bonus vs ESOPs before comparing two Indian offers.',
      'Ask for a 6-month appraisal cycle or joining/relocation bonus if the base band is fixed.',
      'Highlight NPTEL/IIT certifications, hackathon wins, and production deployments as proof of ramp speed.',
    ],
  };
}

export async function generateIndiaCoverLetter(user, { company = 'Razorpay', role = 'Software Engineer', notes = '' }) {
  const skills = (user?.skills || []).slice(0, 5).map((s) => s.name).join(', ') || 'the skills listed on my resume';
  const llm = await callGemini(
    'You are an Indian Tech Career Coach. Return JSON: { coverLetter: string, linkedinNote: string }.',
    `Student: ${user?.name}, College: ${user?.college}, Degree: ${user?.degree} ${user?.branch}, City: ${user?.city}, Skills: ${skills}, Target Company: ${company}, Role: ${role}, Extra: ${notes}`,
    { json: true }
  );
  const parsed = llm ? safeParseJson(llm.text) : null;

  return {
    coverLetter:
      parsed?.coverLetter ||
      `Dear ${company} Hiring Team,\n\nI am writing to express my strong interest in the ${role} opening at ${company}. ${
        user?.degree || user?.college
          ? `I am pursuing ${user?.degree || 'my degree'}${user?.branch ? ` in ${user.branch}` : ''}${user?.college ? ` at ${user.college}` : ''}${user?.city ? ` (${user.city})` : ''}.`
          : ''
      } I bring hands-on experience in ${skills}.\n\nThrough my academic projects and technical certifications, I have focused on building reliable, measurable software architectures. ${notes ? `Specifically, ${notes}` : 'I am eager to bring strong ownership and fast execution to your engineering team.'}\n\nThank you for your time and consideration.\n\nSincerely,\n${user?.name || 'Candidate'}`,
    linkedinNote:
      parsed?.linkedinNote ||
      `Hi [Name], I’m ${user?.name || 'a CS student'} (${user?.college || 'India'}) skilled in ${skills.split(',').slice(0, 3).join(', ')}. I recently applied for the ${role} role at ${company} and would love to connect and share my project work!`,
  };
}

export async function simulateCareerTwin(
  user,
  { extraSkills = [], addedCerts = 0, atsBoost = 0, targetMonths = 6, interviewCount = 0, baseline = {} } = {}
) {
  const dna = user?.careerDNA || {};
  const existingSkills = (user?.skills || []).map((s) => s.name);
  const combinedSkills = [...new Set([...existingSkills, ...extraSkills])];

  // Real measured inputs only. `baseline.readiness` is null when the user has no evidence yet.
  const hasReadinessValue = baseline.readiness !== null && baseline.readiness !== undefined && baseline.readiness !== '';
  const measuredReadiness = hasReadinessValue && Number.isFinite(Number(baseline.readiness))
    ? Math.round(Number(baseline.readiness))
    : null;
  const baseReadiness = measuredReadiness ?? 0;
  const hasMeasuredReadiness = measuredReadiness !== null;
  const measuredAts = Number(baseline.atsScore) || 0;
  const measuredInterviewAvg = Number(baseline.interviewAvg) || 0;

  const skillGain = Math.min(18, extraSkills.length * 4);
  const certGain = Math.min(10, Number(addedCerts) * 3);
  const atsGain = Math.min(8, Math.round(Number(atsBoost) * 0.35));
  const mockGain = Math.min(8, Number(interviewCount) * 2);
  const projectedReadiness = Math.min(99, Math.round(baseReadiness + skillGain + certGain + atsGain + mockGain));

  const targetRole = user?.preferences?.targetRole || 'AI Engineer';
  // Salary reference: the user's own target, then the catalogue benchmark for their role. Never a guess.
  const targetSalary = Number(user?.preferences?.targetSalaryLPA) || 0;
  const marketLPA = Number(baseline.marketLPA) > 0 ? Number(baseline.marketLPA) : null;
  const baseLPA = targetSalary > 0 ? targetSalary : marketLPA;
  const ctcBasis = targetSalary > 0 ? 'your target salary' : marketLPA !== null ? 'the market benchmark for your target role' : null;
  const boostFactor = 1 + (projectedReadiness - baseReadiness) * 0.018 + (Number(targetMonths) >= 12 ? 0.14 : 0.06);
  const projectedLPA = baseLPA !== null ? Math.round(baseLPA * boostFactor * 10) / 10 : null;

  const currentVector = [
    { axis: 'Technical Depth', current: dna.technical ?? 0, future: Math.min(99, (dna.technical ?? 0) + skillGain + 4) },
    { axis: 'Applied AI & Systems', current: dna.analytical ?? 0, future: Math.min(99, (dna.analytical ?? 0) + skillGain + certGain) },
    { axis: 'Resume & ATS Signal', current: measuredAts, future: Math.min(98, measuredAts + atsGain + 10) },
    { axis: 'Interview Poise', current: dna.communication ?? measuredInterviewAvg, future: Math.min(97, (dna.communication ?? measuredInterviewAvg) + mockGain + 6) },
    { axis: 'Market Fit', current: dna.domainFit ?? 0, future: Math.min(99, (dna.domainFit ?? 0) + skillGain + 5) },
    { axis: 'Execution Velocity', current: dna.leadership ?? 0, future: Math.min(96, (dna.leadership ?? 0) + certGain + 6) },
  ];

  const timelineProjection = [0, 2, 4, 6, 9, 12].map((m) => ({
    month: m === 0 ? 'Now' : `+${m}M`,
    readiness: Math.min(99, Math.round(baseReadiness + ((projectedReadiness - baseReadiness) * Math.min(1, m / Math.max(3, Number(targetMonths)))))),
    projectedCTC:
      baseLPA !== null && projectedLPA !== null
        ? Math.round((baseLPA + (projectedLPA - baseLPA) * Math.min(1, m / Math.max(3, Number(targetMonths)))) * 10) / 10
        : null,
  }));

  const llm = await callGemini(
    'You are an AI Career Twin Simulator for Indian engineering students. Return JSON: { twinSummary: string, highestLeverageAction: string }.',
    `Target Role: ${targetRole}, Current Skills: ${existingSkills.join(', ')}, What-If Added Skills: ${extraSkills.join(', ')}, Certs Added: ${addedCerts}, Measured Readiness: ${hasMeasuredReadiness ? `${baseReadiness}%` : 'not measured yet'}, Simulated Readiness: ${projectedReadiness}%, Projected CTC: ${projectedLPA !== null ? `₹${projectedLPA} LPA` : 'no salary reference set'}`,
    { json: true }
  );
  const parsed = llm ? safeParseJson(llm.text) : null;

  const summaryPrefix = hasMeasuredReadiness
    ? `Simulating +${extraSkills.length} strategic skills and +${addedCerts} Indian certifications lifts your ${targetRole} readiness from ${baseReadiness}% to ${projectedReadiness}%`
    : `Your readiness is not measured yet (add skills, a resume audit or a mock interview to get a real baseline). This what-if run models a starting point of 0% and would reach ${projectedReadiness}% after adding ${extraSkills.length} skills and ${addedCerts} certifications`;

  const salaryLine =
    projectedLPA !== null && ctcBasis
      ? ` Projected salary band: ₹${projectedLPA} LPA, derived from ₹${baseLPA} LPA (${ctcBasis}).`
      : ' No salary figure is shown because neither a target salary nor a catalogue benchmark exists for this role.';

  return {
    twinIdentity: `${user?.name || 'Student'} • ${targetRole} Twin`,
    archetype: dna.archetype || 'Not enough data yet',
    dataBasis: {
      hasMeasuredReadiness,
      skillsMeasured: existingSkills.length,
      resumeAudited: measuredAts > 0,
      mockInterviews: Number(interviewCount) || 0,
      salaryBasis: ctcBasis,
    },
    currentState: {
      readiness: baseReadiness,
      jobMatch: hasMeasuredReadiness ? Math.min(96, Math.max(0, baseReadiness - 2)) : 0,
      estCTC_LPA: baseLPA,
      skillCount: existingSkills.length,
    },
    futureState: {
      horizonMonths: Number(targetMonths),
      readiness: projectedReadiness,
      jobMatch: Math.min(99, Math.max(0, projectedReadiness - 1)),
      estCTC_LPA: projectedLPA,
      skillCount: combinedSkills.length,
    },
    radarComparison: currentVector,
    timelineProjection,
    recommendations: {
      twinSummary: parsed?.twinSummary || `${summaryPrefix}.${salaryLine}`,
      highestLeverageAction:
        parsed?.highestLeverageAction ||
        (extraSkills.length
          ? `Prioritize ${extraSkills[0]} in a production-grade portfolio build plus an NPTEL/IIT certification to lock in top-quartile Indian shortlist rates.`
          : 'Toggle 2–3 high-demand skills like PyTorch, System Design, or Kubernetes to simulate your salary & shortlist jump.'),
    },
  };
}

// Live salary explorer. Every salary figure is fetched from the Jobspiq India feed and cached.
export async function exploreIndiaSalaries({ role = 'AI Engineer', city = '', experience = '', companyType = '', category = '' } = {}) {
  return exploreLiveSalaries({ role, category, experience });
}
