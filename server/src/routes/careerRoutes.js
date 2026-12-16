import express from 'express';
import { Career, Skill, Roadmap } from '../models/Career.js';
import { LearningProgress } from '../models/Catalog.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { generateCareerRecommendations, scoreCareerMatch } from '../services/aiService.js';
import { AI_EXPOSURE } from '../services/atsEngine.js';
import {
  averageSkillLevel,
  computeReadinessFromRecords,
} from '../services/progressScores.js';
import {
  getLiveMarket,
  enrichCareerWithLive,
  liveDemandIndexForCareer,
  getWorldBankSummary,
  JOBSPIQ_DATA_URL,
} from '../services/liveMarketService.js';

const router = express.Router();

// Helper: load careers enriched with live salary and live demand where the feed has data.
async function getLiveCareers(query = {}) {
  const [careers, market] = await Promise.all([query, getLiveMarket()]);
  const jobspiq = market.jobspiq?.data || null;
  return {
    careers: careers.map((c) => enrichCareerWithLive(c, jobspiq)),
    market,
    jobspiq,
  };
}

router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 24));
    const [rows, total, market] = await Promise.all([
      Career.find().sort({ demandScore: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Career.countDocuments(),
      getLiveMarket(),
    ]);
    const jobspiq = market.jobspiq?.data || null;
    const careers = rows.map((c) => enrichCareerWithLive(c, jobspiq)).sort((a, b) => b.demandScore - a.demandScore);
    res.json({
      careers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      liveData: { available: Boolean(jobspiq), stale: Boolean(market.jobspiq?.stale), fetchedAt: market.fetchedAt },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/recommendations', optionalAuth, async (req, res) => {
  try {
    const [careers, market] = await Promise.all([Career.find().lean(), getLiveMarket()]);
    const latestResume = req.user
      ? await ResumeSafe(req.user._id)
      : null;
    const jobspiq = market.jobspiq?.data || null;
    const enriched = careers.map((c) => enrichCareerWithLive(c, jobspiq));
    const recommendations = await generateCareerRecommendations(
      req.user || {},
      enriched,
      latestResume?.rawText || ''
    );
    res.json({
      recommendations,
      liveData: { available: Boolean(jobspiq), stale: Boolean(market.jobspiq?.stale), fetchedAt: market.fetchedAt },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

async function ResumeSafe(userId) {
  const { Resume } = await import('../models/Catalog.js');
  return Resume.findOne({ userId }).sort({ createdAt: -1 }).select('rawText').lean();
}

router.get('/roadmaps', async (_req, res) => {
  try {
    const roadmaps = await Roadmap.find().sort({ careerTitle: 1 }).lean();
    res.json({ roadmaps });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/skills', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const [skills, market] = await Promise.all([
      Skill.find().sort({ demandIndex: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      getLiveMarket(),
    ]);
    const liveSkills = market.jobspiq?.data?.skills || [];
    const { findLiveSkill } = await import('../services/liveMarketService.js');
    const maxJobs = liveSkills.length ? Math.max(...liveSkills.map((s) => s.activeJobs || 0)) : 0;
    const enriched = skills.map((sk) => {
      const live = findLiveSkill(sk.name, liveSkills);
      if (!live || !maxJobs) return sk;
      const index = Math.round(40 + (60 * Math.log1p(live.activeJobs)) / Math.log1p(maxJobs));
      return {
        ...sk,
        demandIndex: Math.max(0, Math.min(100, index)),
        liveActiveJobs: live.activeJobs,
        liveSharePct: live.sharePct,
        source: `Jobspiq live (${live.asOf})`,
      };
    });
    res.json({
      skills: enriched,
      liveData: { available: liveSkills.length > 0, fetchedAt: market.fetchedAt },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/skill-gap/:slug', optionalAuth, async (req, res) => {
  try {
    const [careerDoc, matchedRoadmap, market] = await Promise.all([
      Career.findOne({ slug: req.params.slug }).lean(),
      Roadmap.findOne({ careerSlug: req.params.slug }).lean(),
      getLiveMarket(),
    ]);
    if (!careerDoc) return res.status(404).json({ error: 'Career track not found.' });
    const career = enrichCareerWithLive(careerDoc, market.jobspiq?.data || null);

    const userSkills = req.user?.skills || [];
    const userSkillNames = new Set(userSkills.map((s) => s.name.toLowerCase()));

    const requiredSkills = career.requiredSkills || [];
    const currentSkills = requiredSkills.filter((r) =>
      [...userSkillNames].some((us) => us.includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(us))
    );
    const missingSkills = requiredSkills.filter((r) => !currentSkills.includes(r));
    const prioritySkills = missingSkills
      .slice()
      .sort((a, b) => (a.priority === 'Critical' ? -1 : b.priority === 'Critical' ? 1 : 0));

    // Never attach another career's curriculum when this role has no roadmap.
    const roadmap = matchedRoadmap || null;

    const suggestedLearningPath = prioritySkills.map((sk, idx) => ({
      step: idx + 1,
      skill: sk.name,
      priority: sk.priority,
      targetLevel: sk.targetLevel,
      recommendedAction: `Complete NPTEL / SWAYAM or applied lab modules for ${sk.name} and build 1 project feature.`,
    }));

    const match = scoreCareerMatch(req.user || {}, career);
    res.json({
      career,
      matchPercent: match.matchPercent,
      currentSkills,
      requiredSkills,
      missingSkills,
      prioritySkills,
      suggestedLearningPath,
      roadmap,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/roadmap/toggle', requireAuth, async (req, res) => {
  try {
    const { milestoneId, completed, topic } = req.body;
    if (!milestoneId) return res.status(400).json({ error: 'milestoneId is required.' });
    const prev = req.user.roadmapProgress.get(milestoneId);
    req.user.roadmapProgress.set(milestoneId, Boolean(completed));
    await req.user.save();

    if (!prev && completed) {
      const readiness = await computeReadinessFromRecords(req.user);
      await LearningProgress.create({
        userId: req.user._id,
        date: new Date().toISOString().slice(0, 10),
        // A completion checkbox is not evidence of a fixed amount of study time.
        hours: 0,
        topic: topic || `Roadmap Milestone: ${milestoneId}`,
        skillName: milestoneId.split('-')[0] || 'Roadmap',
        modulesCompleted: 1,
        modulesPlanned: 1,
        readinessScore: readiness.score,
        skillScore: averageSkillLevel(req.user),
        activityType: 'roadmap',
      });
    }

    res.json({ roadmapProgress: Object.fromEntries(req.user.roadmapProgress) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/compare', async (req, res) => {
  try {
    const { a = 'ai-engineer', b = 'data-scientist' } = req.query;
    const [careerA, careerB, market] = await Promise.all([
      Career.findOne({ slug: a }).lean(),
      Career.findOne({ slug: b }).lean(),
      getLiveMarket(),
    ]);
    if (!careerA || !careerB) {
      return res.status(404).json({ error: 'One or both careers not found.' });
    }
    const jobspiq = market.jobspiq?.data || null;
    res.json({
      careerA: enrichCareerWithLive(careerA, jobspiq),
      careerB: enrichCareerWithLive(careerB, jobspiq),
      liveData: { available: Boolean(jobspiq), fetchedAt: market.fetchedAt },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/galaxy', optionalAuth, async (req, res) => {
  try {
    const [careerDocs, topSkills, market] = await Promise.all([
      Career.find().sort({ demandScore: -1 }).lean(),
      Skill.find().sort({ demandIndex: -1 }).limit(18).lean(),
      getLiveMarket(),
    ]);
    const jobspiq = market.jobspiq?.data || null;
    const careers = careerDocs.map((c) => enrichCareerWithLive(c, jobspiq));

    const palette = ['#7C3AED', '#06B6D4', '#3B82F6', '#EC4899', '#10B981', '#8B5CF6'];
    const nodes = careers.map((c, idx) => {
      const match = scoreCareerMatch(req.user || {}, c);
      const angle = (idx / Math.max(1, careers.length)) * Math.PI * 2;
      const ring = 4.2 + (idx % 3) * 2.1;
      const y = ((idx % 4) - 1.5) * 1.15;
      return {
        id: c._id.toString(),
        slug: c.slug,
        title: c.title,
        category: c.category,
        avgSalaryLPA: c.avgSalaryLPA,
        salaryRangeINR: c.salaryRangeINR,
        demandScore: c.demandScore,
        growthRate: c.growthRate,
        matchPercent: match.matchPercent,
        requiredSkills: (c.requiredSkills || []).map((s) => s.name),
        topCitiesIndia: c.topCitiesIndia || ['Bengaluru', 'Hyderabad'],
        position: [
          Math.round(Math.cos(angle) * ring * 100) / 100,
          Math.round(y * 100) / 100,
          Math.round(Math.sin(angle) * ring * 100) / 100,
        ],
        color: palette[idx % palette.length],
        size: 0.34 + (match.matchPercent / 100) * 0.28,
      };
    });

    const skillSatellites = topSkills.map((sk, idx) => {
      const angle = (idx / Math.max(1, topSkills.length)) * Math.PI * 2 + 0.35;
      const ring = 7.4 + (idx % 2) * 1.4;
      const y = ((idx % 5) - 2) * 0.85;
      return {
        id: sk._id.toString(),
        name: sk.name,
        category: sk.category,
        demandIndex: sk.demandIndex,
        avgSalaryBoostLPA: sk.avgSalaryBoostLPA,
        position: [
          Math.round(Math.cos(angle) * ring * 100) / 100,
          Math.round(y * 100) / 100,
          Math.round(Math.sin(angle) * ring * 100) / 100,
        ],
      };
    });

    res.json({
      centerStar: {
        label: req.user?.name || 'You (Student Core)',
        targetRole: req.user?.preferences?.targetRole || 'AI Engineer',
        skillsCount: (req.user?.skills || []).length,
      },
      careers: nodes,
      skills: skillSatellites,
      liveData: { available: Boolean(jobspiq), fetchedAt: market.fetchedAt },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Demand forecast model (deterministic, no random values):
// 1. Base demand for 2026 comes from the live Jobspiq skill demand of the role's required skills.
//    If the live feed has no match, the stored demand score is used.
// 2. Reduce that base by the AI exposure weight (tasks AI tools can automate today).
// 3. Take the role's yearly growth estimate and reduce it by the same AI exposure.
// 4. Compound that net growth from 2026 to 2030. Result is capped to the 0-100 index.
router.get('/demand-forecast', async (_req, res) => {
  try {
    const [careerDocs, market] = await Promise.all([
      Career.find().sort({ demandScore: -1 }).limit(6).lean(),
      getLiveMarket(),
    ]);
    const jobspiq = market.jobspiq?.data || null;
    const enriched = careerDocs.map((c) => enrichCareerWithLive(c, jobspiq));
    const years = [2026, 2027, 2028, 2029, 2030];

    const rows = enriched.map((c) => {
      const growthNum = parseInt(String(c.growthRate).replace(/[^0-9]/g, ''), 10) || 0;
      const exposure = AI_EXPOSURE[c.slug] ?? 0.25;
      const exposurePct = Math.round(exposure * 100);
      const liveDemand = liveDemandIndexForCareer(c, jobspiq);
      const baseDemand = liveDemand !== null ? liveDemand : c.demandScore;
      const base2026 = Math.max(0, Math.round(baseDemand * (1 - exposure * 0.3) * 10) / 10);
      const netAnnualGrowthPct = Math.max(-25, Math.round(growthNum * (1 - 2.2 * exposure) * 10) / 10);
      const path = {};
      for (const yr of years) {
        const value = base2026 * Math.pow(1 + netAnnualGrowthPct / 100, yr - 2026);
        path[yr] = Math.max(0, Math.min(100, Math.round(value * 10) / 10));
      }
      return {
        slug: c.slug,
        title: c.title,
        category: c.category,
        demandScore: baseDemand,
        growthRate: c.growthRate,
        avgSalaryLPA: c.avgSalaryLPA,
        source: c.liveDemand ? `Jobspiq live demand (${jobspiq.asOf}) + AI exposure model` : c.source,
        liveDemandIndex: liveDemand,
        baseDemand2026: base2026,
        aiExposurePct: exposurePct,
        netAnnualGrowthPct,
        trend: netAnnualGrowthPct >= 0 ? 'Growing' : 'Declining',
        outlook2030: path[2030],
        path,
      };
    });

    const trajectories = years.map((yr) => {
      const row = { year: String(yr) };
      rows.forEach((r) => {
        row[r.title] = r.path[yr];
      });
      return row;
    });

    res.json({
      careers: rows.map(({ path, ...rest }) => rest),
      trajectories,
      liveData: {
        available: Boolean(jobspiq),
        stale: Boolean(market.jobspiq?.stale),
        fetchedAt: market.fetchedAt,
        source: jobspiq?.source || { name: 'Jobspiq', url: JOBSPIQ_DATA_URL },
      },
      method: {
        baseYear: 2026,
        horizonYear: 2030,
        formula: 'demand(year) = liveDemandIndex x (1 - 0.30 x AI exposure) x (1 + netAnnualGrowth)^(year - 2026)',
        netAnnualGrowth: 'role growth estimate x (1 - 2.2 x AI exposure)',
        aiExposure: AI_EXPOSURE,
        note: 'Base demand comes from live Jobspiq active job counts for the role skills. AI exposure lowers both the starting index and the yearly growth. This is a model estimate, not a guarantee.',
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Live India insights: World Bank India indicators + live Jobspiq skill demand and stated salaries.
router.get('/insights', async (_req, res) => {
  try {
    const [market, worldBank, careerDocs] = await Promise.all([
      getLiveMarket(),
      getWorldBankSummary(),
      Career.find().sort({ demandScore: -1 }).limit(8).lean(),
    ]);
    const jobspiq = market.jobspiq?.data || null;
    const topRoles = careerDocs.map((c) => enrichCareerWithLive(c, jobspiq));

    res.json({
      live: Boolean(jobspiq || worldBank.available),
      stale: Boolean(market.jobspiq?.stale || worldBank.stale),
      fetchedAt: market.fetchedAt,
      jobspiq: {
        available: Boolean(jobspiq),
        stale: Boolean(market.jobspiq?.stale),
        fetchedAt: market.jobspiq?.fetchedAt || null,
        error: market.jobspiq?.error || null,
        source: jobspiq?.source || { name: 'Jobspiq', url: JOBSPIQ_DATA_URL, license: 'CC BY 4.0' },
        asOf: jobspiq?.asOf || '',
        skills: (jobspiq?.skills || []).slice(0, 12).map((s) => ({
          rank: s.rank,
          skill: s.skill,
          activeJobs: s.activeJobs,
          sharePct: s.sharePct,
          pageUrl: s.pageUrl,
          windowDays: s.windowDays,
        })),
        allSkillsCount: jobspiq?.skills?.length || 0,
        salaryByRoleFamily: (jobspiq?.byRoleFamily || []).map((r) => ({
          group: r.group,
          statedSalaries: r.statedSalaries,
          q1LPA: r.q1Lpa,
          medianLPA: r.medianLpa,
          q3LPA: r.q3Lpa,
          asOf: r.asOf,
        })),
        salaryByExperience: (jobspiq?.byExperience || []).map((r) => ({
          group: r.group,
          statedSalaries: r.statedSalaries,
          q1LPA: r.q1Lpa,
          medianLPA: r.medianLpa,
          q3LPA: r.q3Lpa,
          asOf: r.asOf,
        })),
        salaryOverall: jobspiq?.overall
          ? {
              statedSalaries: jobspiq.overall.statedSalaries,
              q1LPA: jobspiq.overall.q1Lpa,
              medianLPA: jobspiq.overall.medianLpa,
              q3LPA: jobspiq.overall.q3Lpa,
              asOf: jobspiq.overall.asOf,
              windowDays: jobspiq.overall.windowDays,
            }
          : null,
        attribution: jobspiq?.attribution || '',
      },
      worldBank,
      topRoles: topRoles.map((c) => ({
        slug: c.slug,
        title: c.title,
        category: c.category,
        demandScore: c.demandScore,
        avgSalaryLPA: c.avgSalaryLPA,
        salaryRangeINR: c.salaryRangeINR,
        fresherSalaryLPA: c.fresherSalaryLPA,
        source: c.source,
        liveDemand: c.liveDemand || null,
        liveSalary: c.liveSalary || null,
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
