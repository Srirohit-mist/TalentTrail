import { LiveCache } from '../models/Catalog.js';

// Live, free and public data sources. No API key is needed.
// - Jobspiq (https://jobspiq.in/data), CC BY 4.0: India tech skill demand and employer-stated salaries.
// - World Bank Open Data (https://data.worldbank.org): India labour market indicators.
const JOBSPIQ_SALARIES_URL = 'https://jobspiq.in/data/tech-salaries-stated-india.csv';
const JOBSPIQ_SKILLS_URL = 'https://jobspiq.in/data/skills-demand-india.csv';
const JOBSPIQ_DATA_URL = 'https://jobspiq.in/data';

const JOBSPIQ_TTL_MS = 6 * 60 * 60 * 1000;
const WORLDBANK_TTL_MS = 24 * 60 * 60 * 1000;

const WORLD_BANK_INDICATORS = [
  { code: 'SL.UEM.TOTL.ZS', label: 'Unemployment rate', unit: '% of labour force' },
  { code: 'SL.TLF.CACT.ZS', label: 'Labour force participation', unit: '% of age 15+' },
  { code: 'NY.GDP.MKTP.KD.ZG', label: 'GDP growth', unit: '% per year' },
  { code: 'FP.CPI.TOTL.ZG', label: 'Inflation', unit: '% per year' },
  { code: 'SE.TER.ENRR', label: 'Tertiary school enrollment', unit: '% gross' },
  { code: 'IT.NET.USER.ZS', label: 'Internet users', unit: '% of population' },
  { code: 'GB.XPD.RSDV.GD.ZS', label: 'R&D expenditure', unit: '% of GDP' },
  { code: 'SP.POP.TOTL', label: 'Population', unit: 'people' },
];

const roleFamilyRules = [
  { family: 'Data Science, ML & AI', match: /(\bai\b|artificial|machine learning|\bml\b|data scien|deep learning|nlp|computer vision|generative)/i },
  { family: 'Data Engineering & Analytics', match: /(data analyst|data engineer|business analyst|analytics|bi\b|power bi|big data)/i },
  { family: 'DevOps, SRE & Cloud', match: /(devops|\bsre\b|cloud|site reliability|platform engineer|security|cyber|network)/i },
  { family: 'Frontend', match: /(frontend|front-end|ui\/ux|ui designer|ux designer|web designer|react)/i },
  { family: 'Mobile', match: /(mobile|android|ios|flutter|react native)/i },
  { family: 'QA & Test Automation', match: /(\bqa\b|quality assurance|test automation|tester|sdet)/i },
  { family: 'Software Development (backend & full-stack)', match: /(software|full stack|full-stack|backend|back-end|developer|programmer|engineer|architect)/i },
];

const SKILL_ALIASES = {
  'react.js': 'react',
  'reactjs': 'react',
  'node.js': 'node.js',
  'nodejs': 'node.js',
  'llms & generative ai': 'llms (large language models)',
  'llms': 'llms (large language models)',
  'generative ai': 'generative ai',
  'machine learning': 'machine learning',
  'power bi': 'power bi',
  'data structures & algorithms': 'data structures',
  'cyber security & vapt': 'cybersecurity',
  'system design': 'microservices',
  'mongodb': 'mongodb',
  'statistics': 'statistics',
  'pandas': 'pandas',
  'scikit-learn': 'scikit-learn',
  'aws': 'aws',
  'gcp': 'google cloud (gcp)',
  'google cloud': 'google cloud (gcp)',
  'microsoft azure': 'microsoft azure',
  'azure': 'microsoft azure',
  'rest apis': 'rest apis',
  'ci/cd': 'ci/cd',
  'llms & generative ai ': 'llms (large language models)',
};

const inFlight = new Map();

function fetchWithTimeout(url, timeoutMs = 15000, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'TalentTrailIndia/1.0 (+https://talenttrail.in)', ...headers } })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res.text();
    })
    .finally(() => clearTimeout(timer));
}

// Small CSV parser that handles quoted fields with commas and escaped quotes.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = (r[idx] ?? '').trim();
    });
    return obj;
  });
}

function num(v) {
  const n = Number(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function normalizeSkillKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9+#./ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^llms and generative ai$/, 'llms and generative ai');
}

function buildJobspiqSnapshot(salaryCsv, skillCsv) {
  const salaryRows = parseCsv(salaryCsv);
  const skillRows = parseCsv(skillCsv);

  const mapSalary = (r) => ({
    groupType: r.group_type,
    group: r.group,
    statedSalaries: num(r.stated_salaries) ?? 0,
    q1Lpa: num(r.lower_quartile_lpa),
    medianLpa: num(r.median_lpa),
    q3Lpa: num(r.upper_quartile_lpa),
    asOf: r.as_of,
    windowDays: num(r.window_days),
    attribution: r.attribution,
  });

  const salaryRowsMapped = salaryRows.map(mapSalary);
  const overall = salaryRowsMapped.find((r) => r.groupType === 'overall') || null;
  const byExperience = salaryRowsMapped.filter((r) => r.groupType === 'experience');
  const byRoleFamily = salaryRowsMapped.filter((r) => r.groupType === 'role_family');
  const bySkill = salaryRowsMapped.filter((r) => r.groupType === 'skill');

  const skills = skillRows
    .map((r, idx) => ({
      rank: num(r.rank) ?? idx + 1,
      skill: r.skill,
      activeJobs: num(r.active_jobs) ?? 0,
      sharePct: num(r.share_of_tech_jobs_pct) ?? 0,
      pageUrl: r.page_url || '',
      asOf: r.as_of || '',
      windowDays: num(r.window_days) ?? 0,
      attribution: r.attribution || '',
    }))
    .sort((a, b) => b.activeJobs - a.activeJobs);

  if (!overall && skills.length === 0) {
    throw new Error('Jobspiq returned an empty snapshot');
  }

  return {
    overall,
    byExperience,
    byRoleFamily,
    bySkill,
    skills,
    asOf: overall?.asOf || skills[0]?.asOf || new Date().toISOString().slice(0, 10),
    attribution: overall?.attribution || skills[0]?.attribution || 'Jobspiq (https://jobspiq.in/data), CC BY 4.0',
    source: {
      name: 'Jobspiq',
      url: JOBSPIQ_DATA_URL,
      license: 'CC BY 4.0',
      asOf: overall?.asOf || skills[0]?.asOf || '',
      description: 'Employer-stated salaries and active job counts for Indian tech roles.',
    },
  };
}

async function fetchJobspiqSnapshot() {
  const [salaryCsv, skillCsv] = await Promise.all([
    fetchWithTimeout(JOBSPIQ_SALARIES_URL, 15000),
    fetchWithTimeout(JOBSPIQ_SKILLS_URL, 15000),
  ]);
  return buildJobspiqSnapshot(salaryCsv, skillCsv);
}

async function fetchWorldBankSnapshot() {
  const results = await Promise.allSettled(
    WORLD_BANK_INDICATORS.map(async (ind) => {
      const url = `https://api.worldbank.org/v2/country/IND/indicator/${ind.code}?format=json&per_page=1&mrnev=1`;
      const text = await fetchWithTimeout(url, 20000);
      const json = JSON.parse(text);
      const row = Array.isArray(json?.[1]) ? json[1][0] : null;
      if (!row || row.value === null || row.value === undefined) return null;
      return {
        code: ind.code,
        label: ind.label,
        unit: ind.unit,
        value: Number(row.value),
        year: String(row.date),
        source: 'World Bank Open Data',
        indicatorName: row.indicator?.value || ind.label,
      };
    })
  );
  const indicators = results
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value);
  if (indicators.length === 0) {
    const firstError = results.find((r) => r.status === 'rejected');
    throw new Error(firstError?.reason?.message || 'World Bank did not return India data');
  }
  return {
    country: 'India',
    indicators,
    source: {
      name: 'World Bank Open Data',
      url: 'https://data.worldbank.org/country/india',
      license: 'CC BY 4.0',
      description: 'India labour market and economy indicators.',
    },
  };
}

async function loadSnapshot(key, ttlMs, fetcher, force = false) {
  const cached = await LiveCache.findOne({ key }).lean();
  const isFresh = cached?.payload && cached.fetchedAt && Date.now() - new Date(cached.fetchedAt).getTime() < ttlMs;

  if (!force && isFresh) {
    return { data: cached.payload, fetchedAt: cached.fetchedAt, stale: false, source: cached.source };
  }

  if (!force && inFlight.has(key)) return inFlight.get(key);

  const run = (async () => {
    try {
      const data = await fetcher();
      const fetchedAt = new Date();
      const source = data?.source?.name || key;
      await LiveCache.updateOne(
        { key },
        { $set: { payload: data, source, fetchedAt } },
        { upsert: true }
      );
      return { data, fetchedAt, stale: false, source };
    } catch (error) {
      if (cached?.payload) {
        return {
          data: cached.payload,
          fetchedAt: cached.fetchedAt,
          stale: true,
          source: cached.source,
          error: error.message,
        };
      }
      return { data: null, fetchedAt: null, stale: true, source: key, error: error.message };
    }
  })();

  inFlight.set(key, run);
  try {
    return await run;
  } finally {
    inFlight.delete(key);
  }
}

export async function getLiveMarket({ force = false } = {}) {
  const [jobspiq, worldBank] = await Promise.all([
    loadSnapshot('jobspiq', JOBSPIQ_TTL_MS, fetchJobspiqSnapshot, force),
    loadSnapshot('worldbank_india', WORLDBANK_TTL_MS, fetchWorldBankSnapshot, force),
  ]);
  return {
    jobspiq,
    worldBank,
    available: Boolean(jobspiq.data),
    fetchedAt: jobspiq.fetchedAt,
    stale: Boolean(jobspiq.stale || worldBank.stale),
  };
}

export function findLiveSkill(name, skills = []) {
  const raw = String(name || '').toLowerCase().trim();
  if (!raw) return null;
  const normalized = raw.replace(/\s*\(.*?\)\s*/g, '').replace(/[^a-z0-9+#./ ]/g, '').replace(/\s+/g, ' ').trim();
  const alias = SKILL_ALIASES[raw] || SKILL_ALIASES[normalized] || normalized;
  const tryKeys = [raw, normalized, alias].filter(Boolean);

  for (const key of tryKeys) {
    const exact = skills.find((s) => normalizeSkillKey(s.skill) === key);
    if (exact) return exact;
  }
  for (const key of tryKeys) {
    if (key.length < 2) continue;
    const partial = skills.find((s) => {
      const sk = normalizeSkillKey(s.skill);
      return sk.includes(key) || key.includes(sk);
    });
    if (partial) return partial;
  }
  return null;
}

export function roleFamilyFor(title = '', category = '') {
  const text = `${title} ${category}`;
  for (const rule of roleFamilyRules) {
    if (rule.match.test(text)) return rule.family;
  }
  return 'Software Development (backend & full-stack)';
}

export function experienceRowFor(band = '', byExperience = []) {
  const text = String(band || '').toLowerCase().trim();
  if (!byExperience.length) return null;
  // Empty band means "all experience": use the overall median, no experience scaling.
  if (!text) return null;
  const exact = byExperience.find((r) => r.group.toLowerCase() === text.trim());
  if (exact) return exact;
  if (/fresher|0\s*[-–]?\s*1|entry/.test(text)) return byExperience[0] || null;
  if (/2\s*[-–]\s*4|1\s*[-–]\s*3/.test(text)) return byExperience[1] || null;
  if (/5\s*[-–]\s*8|3\s*[-–]\s*5/.test(text)) return byExperience[2] || null;
  if (/9\+|9\+|5\+|lead|senior/.test(text)) return byExperience[3] || null;
  return byExperience[0] || null;
}

const round1 = (n) => Math.round(Number(n) * 10) / 10;

export function liveDemandIndexForCareer(career, jobspiq) {
  const skills = jobspiq?.skills || [];
  if (!skills.length || !career) return null;
  const maxJobs = Math.max(...skills.map((s) => s.activeJobs || 0));
  if (!maxJobs) return null;
  const matched = [];
  for (const req of career.requiredSkills || []) {
    const hit = findLiveSkill(req.name, skills);
    if (hit) matched.push(hit);
  }
  if (!matched.length) return null;
  const avgJobs = matched.reduce((a, s) => a + (s.activeJobs || 0), 0) / matched.length;
  // Log scale maps active job counts to a 0-100 index. The top skill maps to 100.
  const index = Math.round(40 + (60 * Math.log1p(avgJobs)) / Math.log1p(maxJobs));
  return Math.max(0, Math.min(100, index));
}

export function liveSalaryFor(jobspiq, { title = '', category = '', experience = '' } = {}) {
  if (!jobspiq?.byRoleFamily?.length || !jobspiq.overall?.medianLpa) return null;
  const family = roleFamilyFor(title, category);
  const famRow =
    jobspiq.byRoleFamily.find((r) => r.group === family) ||
    jobspiq.byRoleFamily.find((r) => r.group.toLowerCase().includes(family.toLowerCase().split(' ')[0])) ||
    null;
  if (!famRow || !famRow.medianLpa) return null;

  const expRow = experienceRowFor(experience, jobspiq.byExperience);
  const ratio = expRow && expRow.medianLpa ? expRow.medianLpa / jobspiq.overall.medianLpa : 1;

  const p25 = round1((famRow.q1Lpa ?? famRow.medianLpa * 0.7) * ratio);
  const p50 = round1(famRow.medianLpa * ratio);
  const p75 = round1((famRow.q3Lpa ?? famRow.medianLpa * 1.35) * ratio);
  const p90 = round1(p75 * 1.25);

  return {
    family: famRow.group,
    experienceBand: expRow?.group || 'All experience',
    experienceRatio: Math.round(ratio * 100) / 100,
    p25,
    p50,
    p75,
    p90,
    starterSalary: round1(
      (jobspiq.byExperience?.[0]?.medianLpa && jobspiq.overall.medianLpa
        ? famRow.medianLpa * (jobspiq.byExperience[0].medianLpa / jobspiq.overall.medianLpa)
        : famRow.medianLpa) * 1
    ),
    roleFamilySample: famRow.statedSalaries,
    experienceSample: expRow?.statedSalaries || 0,
    asOf: jobspiq.asOf,
  };
}

// Attach live salary, live demand and a clear source label to a career document.
export function enrichCareerWithLive(career, jobspiq) {
  const obj = career.toObject ? career.toObject() : { ...career };
  if (!jobspiq) return obj;

  const demandIndex = liveDemandIndexForCareer(obj, jobspiq);
  const starterExp = jobspiq.byExperience?.[0]?.group || '0–1 years';
  const starter = liveSalaryFor(jobspiq, { title: obj.title, category: obj.category, experience: starterExp });

  if (demandIndex !== null) {
    const matched = (obj.requiredSkills || [])
      .map((r) => findLiveSkill(r.name, jobspiq.skills))
      .filter(Boolean);
    obj.demandScore = demandIndex;
    obj.liveDemand = {
      index: demandIndex,
      matchedSkills: matched.map((s) => ({ skill: s.skill, activeJobs: s.activeJobs, sharePct: s.sharePct })),
      source: jobspiq.source?.name || 'Jobspiq',
      asOf: jobspiq.asOf,
    };
  }

  if (starter) {
    const allExp = liveSalaryFor(jobspiq, { title: obj.title, category: obj.category, experience: '' });
    obj.avgSalaryLPA = allExp?.p50 ?? obj.avgSalaryLPA;
    obj.salaryRangeINR = `₹${starter.p25} - ₹${allExp?.p75 ?? starter.p75} LPA`;
    obj.fresherSalaryLPA = `₹${starter.p25} - ₹${starter.p75} LPA`;
    obj.liveSalary = {
      family: starter.family,
      medianLPA: allExp?.p50 ?? starter.p50,
      fresherMedianLPA: starter.p50,
      fresherRangeLPA: `₹${starter.p25} - ₹${starter.p75} LPA`,
      rangeLPA: `₹${starter.p25} - ₹${allExp?.p75 ?? starter.p75} LPA`,
      source: jobspiq.source?.name || 'Jobspiq',
      asOf: jobspiq.asOf,
    };
    obj.source = `Jobspiq live data (${starter.asOf})`;
  }
  return obj;
}

export function buildExperienceProgression(jobspiq, role) {
  if (!jobspiq?.byExperience?.length || !jobspiq.overall?.medianLpa) return [];
  const family = roleFamilyFor(role?.title || role || '', role?.category || '');
  const famRow = jobspiq.byRoleFamily.find((r) => r.group === family) || jobspiq.byRoleFamily[0];
  if (!famRow?.medianLpa) return [];
  const famRatio = famRow.medianLpa / jobspiq.overall.medianLpa;
  return jobspiq.byExperience.map((exp) => ({
    band: exp.group,
    medianLPA: round1((exp.medianLpa || 0) * famRatio),
    p75LPA: round1((exp.q3Lpa || exp.medianLpa || 0) * famRatio),
    statedSalaries: exp.statedSalaries,
  }));
}

export function buildSkillPremiums(jobspiq, roleRequiredSkills = []) {
  if (!jobspiq?.bySkill?.length || !jobspiq.overall?.medianLpa) return [];
  const rows = [];
  for (const sk of jobspiq.bySkill) {
    const isRoleSkill = roleRequiredSkills.some((r) => {
      const hit = findLiveSkill(r.name || r, [sk]);
      return Boolean(hit);
    });
    rows.push({
      skill: sk.group || sk.skill || '',
      medianLPA: sk.medianLpa,
      q3LPA: sk.q3Lpa,
      statedSalaries: sk.statedSalaries,
      boostLPA: round1((sk.medianLpa || 0) - jobspiq.overall.medianLpa),
      relevantToRole: isRoleSkill,
    });
  }
  rows.sort((a, b) => {
    if (a.relevantToRole !== b.relevantToRole) return a.relevantToRole ? -1 : 1;
    return (b.boostLPA || 0) - (a.boostLPA || 0);
  });
  return rows.slice(0, 8);
}

// Main salary explorer used by the Offer Lab page. All numbers come from the live Jobspiq feed.
export async function exploreLiveSalaries({ role = 'AI Engineer', category = '', experience = '', jobspiqInput = null } = {}) {
  const market = jobspiqInput ? { jobspiq: { data: jobspiqInput } } : await getLiveMarket();
  const jobspiq = market.jobspiq?.data;
  if (!jobspiq) {
    return {
      live: false,
      error: 'Live salary data is not available right now. Check your internet connection and retry.',
      source: { name: 'Jobspiq', url: JOBSPIQ_DATA_URL, license: 'CC BY 4.0' },
    };
  }

  const bandsAll = liveSalaryFor(jobspiq, { title: role, category, experience: '' });
  const quote = liveSalaryFor(jobspiq, { title: role, category, experience });
  if (!bandsAll || !quote) {
    return { live: false, error: 'No live salary group matched this role.', source: jobspiq.source };
  }

  return {
    live: true,
    stale: Boolean(market.jobspiq?.stale),
    fetchedAt: market.jobspiq?.fetchedAt || null,
    query: { role, experience: quote.experienceBand },
    bands: { p25: quote.p25, p50: quote.p50, p75: quote.p75, p90: quote.p90 },
    allExperienceBands: { p25: bandsAll.p25, p50: bandsAll.p50, p75: bandsAll.p75, p90: bandsAll.p90 },
    monthlyInHandMedianINR: Math.round(((quote.p50 || 0) * 100000 * 0.84) / 12),
    roleFamily: quote.family,
    experienceBands: jobspiq.byExperience.map((e) => ({
      band: e.group,
      medianLPA: e.medianLpa,
      q1LPA: e.q1Lpa,
      q3LPA: e.q3Lpa,
      statedSalaries: e.statedSalaries,
    })),
    experienceProgression: buildExperienceProgression(jobspiq, { title: role, category }),
    skillPremiums: buildSkillPremiums(jobspiq, []),
    overall: jobspiq.overall
      ? {
          medianLPA: jobspiq.overall.medianLpa,
          q1LPA: jobspiq.overall.q1Lpa,
          q3LPA: jobspiq.overall.q3Lpa,
          statedSalaries: jobspiq.overall.statedSalaries,
        }
      : null,
    source: jobspiq.source,
    note: `Live figures from Jobspiq (${jobspiq.source?.asOf || jobspiq.asOf}), based on ${jobspiq.overall?.statedSalaries || 0} Indian tech job postings that state pay. City or company splits are not part of this free feed.`,
  };
}

export async function getWorldBankSummary() {
  const market = await getLiveMarket();
  const wb = market.worldBank;
  return {
    available: Boolean(wb.data),
    stale: Boolean(wb.stale),
    fetchedAt: wb.fetchedAt,
    indicators: wb.data?.indicators || [],
    source: wb.data?.source || { name: 'World Bank Open Data', url: 'https://data.worldbank.org/country/india' },
    error: wb.error || null,
  };
}

export { JOBSPIQ_DATA_URL };
