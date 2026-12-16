import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Career, Skill, Roadmap } from '../models/Career.js';
import { Application, Internship, Job, Opportunity } from '../models/Opportunity.js';
import {
  Resume,
  InterviewReport,
  LearningProgress,
  IndustryInsight,
  Project,
  Course,
  Certificate,
} from '../models/Catalog.js';
import { averageSkillLevel, computeReadiness } from '../services/progressScores.js';

const router = express.Router();

router.get('/center', requireAuth, async (req, res) => {
  try {
    const user = req.user;
    const [
      progressLogs,
      resumes,
      interviews,
      applications,
      careers,
      courses,
      projects,
      certificates,
      insights,
      internships,
      roadmaps,
    ] = await Promise.all([
      LearningProgress.find({ userId: user._id }).sort({ date: 1, createdAt: 1 }).limit(200).lean(),
      Resume.find({ userId: user._id }).select('-rawText').sort({ createdAt: 1 }).limit(30).lean(),
      InterviewReport.find({ userId: user._id, scoringVersion: 2 }).select('-answer -idealAnswer').sort({ createdAt: 1 }).limit(40).lean(),
      Application.find({ userId: user._id }).select('status targetType source').lean(),
      Career.find().select('title slug avgSalaryLPA demandScore requiredSkills').lean(),
      Course.find().select('provider').lean(),
      Project.find({ userId: user._id }).select('_id').lean(),
      Certificate.find({ userId: user._id }).select('_id').lean(),
      IndustryInsight.find().limit(50).lean(),
      Internship.find().select('source').lean(),
      Roadmap.find().select('weeklyPlan monthlyPlan').lean(),
    ]);

    const latestResume = resumes[resumes.length - 1];
    const latestInterview = interviews[interviews.length - 1];
    const avgSkill = averageSkillLevel(user);
    const atsScore = latestResume?.atsScore || 0;
    const interviewScores = interviews.map((i) => i.overallScore);
    const interviewAvg = interviewScores.length
      ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length)
      : 0;
    // Renormalised over the evidence the user actually has; null when there is none at all.
    const readiness = computeReadiness({ user, atsScore, interviewScores });
    const careerReadiness = readiness.score ?? 0;

    // 2. Skill Growth Line Chart (from real LearningProgress logs)
    const skillGrowthLine = progressLogs.map((l) => ({
      date: l.date,
      skillScore: l.skillScore,
      topic: l.topic,
    }));

    // 3. Learning Heatmap (Day of Week x Activity Intensity from real dates)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayMap = new Map(dayNames.map((d) => [d, { day: d, sessions: 0, hours: 0 }]));
    for (const log of progressLogs) {
      const d = new Date(log.date);
      const dayName = dayNames[d.getDay()] || 'Mon';
      const entry = dayMap.get(dayName);
      entry.sessions += 1;
      entry.hours = Math.round((entry.hours + log.hours) * 10) / 10;
    }
    const learningHeatmap = Array.from(dayMap.values());

    // 4. Weekly Learning Graph (grouped by ISO week buckets from real dates)
    const weekMap = new Map();
    for (const log of progressLogs) {
      const d = new Date(log.date);
      const monthDay = `${d.toLocaleString('en-IN', { month: 'short' })} W${Math.ceil(d.getDate() / 7)}`;
      const cur = weekMap.get(monthDay) || { week: monthDay, hours: 0, completed: 0, planned: 0 };
      cur.hours = Math.round((cur.hours + log.hours) * 10) / 10;
      cur.completed += log.modulesCompleted || 1;
      cur.planned += log.modulesPlanned || 1;
      weekMap.set(monthDay, cur);
    }
    const weeklyLearning = Array.from(weekMap.values());

    // 5. Monthly Learning Graph
    const monthMap = new Map();
    for (const log of progressLogs) {
      const d = new Date(log.date);
      const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const cur = monthMap.get(key) || { month: key, hours: 0, modules: 0 };
      cur.hours = Math.round((cur.hours + log.hours) * 10) / 10;
      cur.modules += log.modulesCompleted || 1;
      monthMap.set(key, cur);
    }
    const monthlyLearning = Array.from(monthMap.values());

    // 6. Resume Improvement Trend
    const resumeTrend = resumes.map((r, i) => ({
      version: `Audit #${i + 1}`,
      date: new Date(r.createdAt).toISOString().slice(0, 10),
      atsScore: r.atsScore,
      skillsDetected: r.extractedSkills?.length || 0,
    }));

    // 7. Interview Performance Trend
    const interviewTrend = interviews.map((ir, i) => ({
      session: `#${i + 1} ${ir.category}`,
      date: new Date(ir.createdAt).toISOString().slice(0, 10),
      overall: ir.overallScore,
      technical: ir.technicalScore,
      communication: ir.communicationScore,
    }));

    // 8. Career Readiness Timeline
    const readinessTimeline = progressLogs.map((l) => ({
      date: l.date,
      readiness: l.readinessScore,
      skillScore: l.skillScore,
    }));

    // 9. Skill Radar Chart (User vs Target Role). No fallback to another role:
    // a custom target role must not be rendered with a catalog role's data.
    const targetCareer =
      careers.find((c) => c.title.toLowerCase() === (user.preferences?.targetRole || '').trim().toLowerCase()) || null;
    const userSkillLookup = new Map((user.skills || []).map((s) => [s.name.toLowerCase(), s.level]));
    const skillRadar = (targetCareer?.requiredSkills || []).map((req) => ({
      skill: req.name,
      // A skill the user has not saved is 0%, not a flattering 35%.
      current: userSkillLookup.get(req.name.toLowerCase()) ?? 0,
      required: req.targetLevel,
    }));

    // 10. Course Completion Graph (by Indian & Global Provider)
    const providers = ['NPTEL', 'SWAYAM', 'IIT Courses', 'Great Learning', 'Coursera', 'Udemy'];
    const completedCourseIds = new Set((user.completedCourses || []).map((id) => id.toString()));
    const courseCompletion = providers.map((prov) => {
      const total = courses.filter((c) => c.provider === prov).length;
      const completedByUser = courses.filter((c) => c.provider === prov && completedCourseIds.has(c._id.toString())).length;
      const loggedSessions = progressLogs.filter((l) => l.courseProvider === prov).length;
      return {
        provider: prov,
        available: total,
        completed: completedByUser + (loggedSessions > 0 && completedByUser === 0 ? 1 : 0),
      };
    });

    // 11. Application Funnel
    const stages = ['Saved', 'Applied', 'Shortlisted', 'Interviewing', 'Offer'];
    const applicationFunnel = stages.map((st) => ({
      stage: st,
      count: applications.filter((a) => a.status === st).length,
    }));

    // 12. Opportunity Tracking Graph (by Target Type)
    const oppTypes = ['Job', 'Internship', 'Opportunity'];
    const opportunityTracking = oppTypes.map((t) => ({
      type: t,
      count: applications.filter((a) => a.targetType === t).length,
    }));

    // 13. Internship Application Statistics (Internshala vs AICTE & Status)
    const internshipSources = ['Internshala', 'AICTE Internships'];
    const internshipStats = internshipSources.map((src) => ({
      source: src,
      appliedCount: applications.filter((a) => a.targetType === 'Internship' && a.source === src).length,
      availableCount: internships.filter((i) => i.source === src).length,
    }));

    // 14. Learning Progress Chart (Completed vs Planned modules)
    const learningProgressChart = weeklyLearning.map((w) => ({
      period: w.week,
      completed: w.completed,
      planned: w.planned,
    }));

    // 15. Goal Achievement Tracker
    const roadmapTotal =
      (roadmaps[0]?.weeklyPlan?.length || 0) + (roadmaps[0]?.monthlyPlan?.length || 0);
    const roadmapDone = Array.from(user.roadmapProgress?.values() || []).filter(Boolean).length;
    const goalTracker = [
      { goal: 'Target ATS Score (85%)', progress: Math.min(100, Math.round((atsScore / 85) * 100)) },
      { goal: 'Mock Interviews (4 Rounds)', progress: Math.min(100, Math.round((interviews.length / 4) * 100)) },
      { goal: 'Portfolio Projects (3 Built)', progress: Math.min(100, Math.round((projects.length / 3) * 100)) },
      { goal: 'Certificates (3 Verified)', progress: Math.min(100, Math.round((certificates.length / 3) * 100)) },
      {
        goal: 'Roadmap Milestones',
        progress: roadmapTotal ? Math.min(100, Math.round((roadmapDone / roadmapTotal) * 100)) : 0,
      },
    ];

    // 16. Industry Demand Treemap
    const industryTreemap = careers.map((c) => ({
      name: c.title,
      size: c.demandScore * Math.round(c.avgSalaryLPA),
      demand: c.demandScore,
      salaryLPA: c.avgSalaryLPA,
    }));

    // 17. Skill Distribution Donut Chart
    const catMap = new Map();
    for (const sk of user.skills || []) {
      catMap.set(sk.category || 'Technical', (catMap.get(sk.category || 'Technical') || 0) + 1);
    }
    const skillDistribution = Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));

    // 18. Activity Calendar Heatmap (Last 90 days built from real LearningProgress dates)
    const dateHoursMap = new Map();
    for (const log of progressLogs) {
      dateHoursMap.set(log.date, (dateHoursMap.get(log.date) || 0) + log.hours);
    }
    const activityCalendar = [];
    for (let i = 89; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      activityCalendar.push({ date: iso, hours: Math.round((dateHoursMap.get(iso) || 0) * 10) / 10 });
    }

    // 19. Employability Forecast — extrapolated from the user's own logged readiness trend.
    // With no improving trend (or no logs) the line stays flat rather than inventing +4/+8/+12.
    const trendPoints = readinessTimeline
      .map((p) => ({ value: Number(p.readiness), date: Date.parse(p.date) }))
      .filter((p) => Number.isFinite(p.value) && Number.isFinite(p.date));
    let readinessPerMonth = 0;
    if (trendPoints.length >= 2) {
      const first = trendPoints[0];
      const last = trendPoints[trendPoints.length - 1];
      const months = Math.max(1 / 30, (last.date - first.date) / (1000 * 60 * 60 * 24 * 30));
      readinessPerMonth = (last.value - first.value) / months;
    }
    const project = (months) => Math.max(0, Math.min(99, Math.round(careerReadiness + readinessPerMonth * months)));
    const employabilityForecast = [
      { period: 'Current', score: careerReadiness },
      { period: '+1 Month', score: project(1) },
      { period: '+3 Months', score: project(3) },
      { period: '+6 Months', score: project(6) },
    ];

    // 20. Career Growth Projection Chart (₹ LPA Indian market curve for the matched target role)
    const baseLPA = targetCareer?.avgSalaryLPA || 0;
    const careerGrowthProjection = [
      { year: 'Fresher (Yr 0-1)', salaryLPA: Math.round(baseLPA * 0.55 * 10) / 10 },
      { year: 'Year 2', salaryLPA: Math.round(baseLPA * 0.8 * 10) / 10 },
      { year: 'Year 3', salaryLPA: baseLPA },
      { year: 'Year 4', salaryLPA: Math.round(baseLPA * 1.35 * 10) / 10 },
      { year: 'Year 5+', salaryLPA: Math.round(baseLPA * 1.75 * 10) / 10 },
    ];

    res.json({
      summary: {
        careerReadiness,
        readinessBasis: readiness.basis,
        atsScore,
        interviewAvg,
        avgSkill: avgSkill ?? 0,
        avgSkillMeasured: avgSkill !== null,
        totalHours: Math.round(progressLogs.reduce((a, b) => a + b.hours, 0) * 10) / 10,
        applicationsCount: applications.length,
        projectsCount: projects.length,
        certificatesCount: certificates.length,
        latestInterviewScore: latestInterview?.overallScore || 0,
      },
      charts: {
        careerReadinessGauge: [{ name: 'Readiness', value: careerReadiness }],
        skillGrowthLine,
        learningHeatmap,
        weeklyLearning,
        monthlyLearning,
        resumeTrend,
        interviewTrend,
        readinessTimeline,
        skillRadar,
        courseCompletion,
        applicationFunnel,
        opportunityTracking,
        internshipStats,
        learningProgressChart,
        goalTracker,
        industryTreemap,
        skillDistribution,
        activityCalendar,
        employabilityForecast,
        careerGrowthProjection,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const user = req.user;
    const [
      careers,
      allSkills,
      courses,
      jobs,
      internships,
      opportunities,
      resumes,
      interviews,
      progressLogs,
      certificates,
      applications,
    ] = await Promise.all([
      Career.find().select('title slug salaryRangeINR avgSalaryLPA topCitiesIndia demandScore requiredSkills').lean(),
      Skill.find().sort({ demandIndex: -1 }).limit(20).lean(),
      Course.find().sort({ rating: -1 }).limit(20).lean(),
      Job.find().sort({ createdAt: -1 }).limit(15).lean(),
      Internship.find().sort({ createdAt: -1 }).limit(15).lean(),
      Opportunity.find().sort({ createdAt: -1 }).limit(15).lean(),
      Resume.find({ userId: user._id }).select('-rawText').sort({ createdAt: -1 }).limit(10).lean(),
      InterviewReport.find({ userId: user._id, scoringVersion: 2 }).select('-answer -idealAnswer').sort({ createdAt: -1 }).limit(20).lean(),
      LearningProgress.find({ userId: user._id }).sort({ date: -1, createdAt: -1 }).limit(100).lean(),
      Certificate.find({ userId: user._id }).select('title').lean(),
      Application.find({ userId: user._id }).select('_id').lean(),
    ]);

    const targetRoleTitle = (user.preferences?.targetRole || '').trim();
    // Only use catalog data when the user's own target role actually matches a catalog role.
    const targetCareer =
      careers.find((c) => c.title.toLowerCase() === targetRoleTitle.toLowerCase()) || null;

    const userSkillMap = new Map((user.skills || []).map((s) => [s.name.toLowerCase(), s.level]));
    const avgSkill = averageSkillLevel(user);
    const latestResume = resumes[0] || null;
    const atsScore = latestResume?.atsScore || 0;
    const interviewScores = interviews.map((i) => i.overallScore);
    const interviewAvg = interviewScores.length
      ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length)
      : 0;
    const readiness = computeReadiness({ user, atsScore, interviewScores });
    const careerReadinessScore = readiness.score ?? 0;

    // 1. Current Career Goal (always the signed-in user's own data)
    const currentCareerGoal = {
      targetRole: targetRoleTitle || 'Career goal not set',
      slug: targetCareer?.slug || '',
      salaryRangeINR: targetCareer?.salaryRangeINR || '',
      targetSalaryLPA: user.preferences?.targetSalaryLPA || 0,
      timelineMonths: user.preferences?.timelineMonths || 0,
      topCitiesIndia: targetCareer?.topCitiesIndia || [],
      workMode: user.preferences?.workMode || 'Not set',
      demandScore: targetCareer?.demandScore || 0,
    };

    // 2. Career Readiness Score breakdown
    const careerReadiness = {
      overall: careerReadinessScore,
      // False when the user has no skills, resume audit, interview or saved DNA to measure from.
      measured: readiness.score !== null,
      skillAverage: avgSkill ?? 0,
      atsScore,
      interviewScore: interviewAvg,
      dnaCompatibility: user.careerDNA?.overallCompatibility || 0,
    };

    // 3. Skill Gaps (User vs Target Career requiredSkills)
    const reqSkills = targetCareer?.requiredSkills || [];
    const skillGaps = reqSkills
      .map((req) => {
        const current = userSkillMap.get(req.name.toLowerCase()) || 0;
        const gap = Math.max(0, req.targetLevel - current);
        return {
          name: req.name,
          priority: req.priority,
          currentLevel: current,
          targetLevel: req.targetLevel,
          gap,
        };
      })
      .filter((s) => s.gap > 0)
      .sort((a, b) => b.gap - a.gap);

    // 4. Recommended Skills (from India Skills collection matching gaps or high demand)
    const gapNames = new Set(skillGaps.map((g) => g.name.toLowerCase()));
    const recommendedSkills = allSkills
      .filter((sk) => !userSkillMap.has(sk.name.toLowerCase()) || gapNames.has(sk.name.toLowerCase()))
      .slice(0, 6)
      .map((sk) => ({
        name: sk.name,
        category: sk.category,
        demandIndex: sk.demandIndex,
        growthPercent: sk.growthPercent,
        avgSalaryBoostLPA: sk.avgSalaryBoostLPA,
        source: sk.source,
      }));

    // 5. Recommended Certifications (NPTEL / SWAYAM / IIT / Great Learning / Coursera / Udemy)
    const completedIds = new Set((user.completedCourses || []).map((id) => id.toString()));
    const earnedTitles = new Set(certificates.map((c) => c.title.toLowerCase()));
    const recommendedCertifications = courses
      .filter((c) => !completedIds.has(c._id.toString()) && !earnedTitles.has(c.title.toLowerCase()))
      .slice(0, 5)
      .map((c) => ({
        _id: c._id,
        title: c.title,
        provider: c.provider,
        category: c.category,
        durationHours: c.durationHours,
        costINR: c.costINR,
        rating: c.rating,
        skills: c.skills,
        url: c.url,
      }));

    // 6. Trending Opportunities (Live Jobs + Internships + Govt/Hackathons)
    const matchScore = (sks = []) => {
      if (!sks.length) return 0;
      // Share of the posting's listed skills the user actually has. No baseline points.
      const hits = sks.filter((s) => {
        const skill = String(s).toLowerCase();
        return [...userSkillMap.keys()].some((us) => us === skill || us.includes(skill) || skill.includes(us));
      }).length;
      return Math.round((hits / sks.length) * 100);
    };
    const allUnified = [
      ...internships.map((i) => ({
        _id: i._id,
        type: 'Internship',
        title: i.title,
        organization: i.company,
        source: i.source,
        location: i.location,
        compensation: i.stipendINR,
        deadline: i.deadline,
        matchPercent: matchScore(i.skills),
        applyUrl: i.applyUrl,
      })),
      ...jobs.map((j) => ({
        _id: j._id,
        type: 'Job',
        title: j.title,
        organization: j.company,
        source: j.source,
        location: j.location,
        compensation: j.salaryLPA,
        deadline: j.deadline,
        matchPercent: matchScore(j.skills),
        applyUrl: j.applyUrl,
      })),
      ...opportunities.map((o) => ({
        _id: o._id,
        type: o.category,
        title: o.title,
        organization: o.organizer,
        source: o.programSource,
        location: o.location,
        compensation: o.benefit,
        deadline: o.deadline,
        matchPercent: matchScore(o.skills),
        applyUrl: o.applyUrl,
      })),
    ];

    const trendingOpportunities = allUnified
      .slice()
      .sort((a, b) => b.matchPercent - a.matchPercent)
      .slice(0, 5);

    // 7. Upcoming Deadlines (sorted chronologically by nearest deadline)
    const now = new Date();
    const upcomingDeadlines = allUnified
      .filter((item) => item.deadline && !Number.isNaN(Date.parse(item.deadline)))
      .map((item) => {
        const daysLeft = Math.ceil((new Date(item.deadline).getTime() - now.getTime()) / 86400000);
        return { ...item, daysLeft };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5);

    // 8. Resume Strength
    const resumeStrength = {
      atsScore: latestResume?.atsScore || 0,
      strengthLabel: latestResume?.resumeStrength || 'Not Audited Yet',
      fileName: latestResume?.fileName || 'No resume uploaded',
      extractedSkillsCount: latestResume?.extractedSkills?.length || 0,
      missingKeywords: latestResume?.missingKeywords || [],
      auditsCount: resumes.length,
      lastAuditedAt: latestResume?.createdAt || null,
    };

    // 9. Interview Readiness
    const latestInterview = interviews[0] || null;
    const byCategory = ['Technical', 'HR', 'Domain'].map((cat) => {
      const subset = interviews.filter((i) => i.category === cat);
      const avg = subset.length ? Math.round(subset.reduce((a, b) => a + b.overallScore, 0) / subset.length) : 0;
      return { category: cat, avgScore: avg, count: subset.length };
    });
    const interviewReadiness = {
      averageScore: interviewAvg,
      latestScore: latestInterview?.overallScore || 0,
      latestCategory: latestInterview?.category || 'N/A',
      sessionsCompleted: interviews.length,
      byCategory,
    };

    // 10. Weekly Insights (last 7 days vs prior 7 days from LearningProgress)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    const sevenIso = sevenDaysAgo.toISOString().slice(0, 10);
    const fourteenIso = fourteenDaysAgo.toISOString().slice(0, 10);

    const thisWeekLogs = progressLogs.filter((l) => l.date >= sevenIso);
    const prevWeekLogs = progressLogs.filter((l) => l.date >= fourteenIso && l.date < sevenIso);
    const thisWeekHours = Math.round(thisWeekLogs.reduce((a, b) => a + (b.hours || 0), 0) * 10) / 10;
    const prevWeekHours = Math.round(prevWeekLogs.reduce((a, b) => a + (b.hours || 0), 0) * 10) / 10;
    const totalHours = Math.round(progressLogs.reduce((a, b) => a + (b.hours || 0), 0) * 10) / 10;

    const weeklyInsights = {
      thisWeekHours,
      prevWeekHours,
      deltaHours: Math.round((thisWeekHours - prevWeekHours) * 10) / 10,
      thisWeekSessions: thisWeekLogs.length,
      totalHours,
      applicationsTracked: applications.length,
      recentTopics: thisWeekLogs.slice(0, 3).map((l) => ({ date: l.date, topic: l.topic, hours: l.hours })),
      focusRecommendation: !targetCareer
        ? `${currentCareerGoal.targetRole} is not in the catalog yet. Pick a catalog role in your profile to unlock a personalised roadmap and skill-gap plan.`
        : skillGaps.length > 0
          ? `Prioritize ${skillGaps[0].name} (${skillGaps[0].gap}% gap) and apply to ${upcomingDeadlines[0]?.title || 'top AICTE/Internshala roles'}.`
          : `Strong alignment with ${currentCareerGoal.targetRole} — complete 1 mock interview and track new applications.`,
    };

    res.json({
      currentCareerGoal,
      careerReadiness,
      skillGaps,
      recommendedSkills,
      recommendedCertifications,
      trendingOpportunities,
      upcomingDeadlines,
      resumeStrength,
      interviewReadiness,
      weeklyInsights,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
