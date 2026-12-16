import express from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { Resume, Project, InterviewReport, LearningProgress, Notification } from '../models/Catalog.js';
import { Career } from '../models/Career.js';
import { Internship } from '../models/Opportunity.js';
import {
  averageSkillLevel,
  computeReadiness,
  computeReadinessFromRecords,
} from '../services/progressScores.js';
import {
  chatWithCareerAssistant,
  generateProjectRecommendations,
  evaluateInterviewResponse,
  generateIndiaSalaryBenchmark,
  generateIndiaCoverLetter,
  simulateCareerTwin,
  exploreIndiaSalaries,
} from '../services/aiService.js';

const router = express.Router();

router.post('/assistant', requireAuth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const [latestResume, progressDocs, internships] = await Promise.all([
      Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).select('atsScore missingKeywords').lean(),
      LearningProgress.find({ userId: req.user._id }).select('hours').lean(),
      Internship.find().limit(4).select('title company source stipendINR location').lean(),
    ]);

    const totalHours = progressDocs.reduce((acc, p) => acc + (p.hours || 0), 0);
    const result = await chatWithCareerAssistant(req.user, message.trim(), {
      latestResume,
      totalHours: Math.round(totalHours * 10) / 10,
      sessionCount: progressDocs.length,
      matchingInternships: internships,
    });

    req.user.assistantHistory.push({ role: 'user', content: message.trim() });
    req.user.assistantHistory.push({ role: 'assistant', content: result.reply });
    if (req.user.assistantHistory.length > 40) {
      req.user.assistantHistory = req.user.assistantHistory.slice(-40);
    }
    await req.user.save();

    res.json({
      reply: result.reply,
      provider: result.provider,
      history: req.user.assistantHistory,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/projects', optionalAuth, async (req, res) => {
  try {
    const [catalog, saved] = await Promise.all([
      Project.find({ userId: null }).sort({ createdAt: -1 }).limit(20).lean(),
      req.user ? Project.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(25).lean() : [],
    ]);
    res.json({ catalog, saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/projects/recommend', optionalAuth, async (req, res) => {
  try {
    const {
      careerGoal = req.user?.preferences?.targetRole || 'AI Engineer',
      skills = (req.user?.skills || []).map((s) => s.name),
      experience = 'Intermediate',
    } = req.body;
    const recommendations = await generateProjectRecommendations({ careerGoal, skills, experience });
    res.json({ recommendations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/projects/save', requireAuth, async (req, res) => {
  try {
    const { title, careerGoal, difficulty, description, features, techStack, architecture, database, roadmap } = req.body;
    if (!title || !description) return res.status(400).json({ error: 'Project title and description are required.' });
    const project = await Project.create({
      userId: req.user._id,
      careerGoal: careerGoal || req.user.preferences?.targetRole || 'AI Engineer',
      title,
      difficulty: difficulty || 'Intermediate',
      description,
      features: features || [],
      techStack: techStack || [],
      architecture: architecture || 'Client -> API -> MongoDB Atlas',
      database: database || 'MongoDB Atlas',
      roadmap: roadmap || [],
      status: 'Planned',
    });

    const readiness = await computeReadinessFromRecords(req.user);

    await LearningProgress.create({
      userId: req.user._id,
      date: new Date().toISOString().slice(0, 10),
      // Planning a project does not fabricate two hours of study.
      hours: 0,
      topic: `Planned Project: ${title}`,
      skillName: techStack?.[0] || 'Engineering',
      modulesCompleted: 0,
      modulesPlanned: 3,
      readinessScore: readiness.score,
      skillScore: averageSkillLevel(req.user),
      activityType: 'project',
    });

    res.status(201).json({ project });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/interview/questions', (req, res) => {
  const role = req.query.role || 'AI Engineer';
  const category = req.query.category || 'Technical';

  const bank = {
    Technical: [
      `Design a scalable production architecture for a ${role} serving 1 Lakh+ Indian student users concurrently.`,
      `Walk through a complex performance or database indexing bottleneck you resolved in a recent ${role} project.`,
      `How do you design automated testing, error recovery, and observability for production APIs or ML pipelines?`,
    ],
    HR: [
      `Tell me about a time you collaborated across a college team or hackathon under a strict deadline.`,
      `Why are you targeting a ${role} trajectory, and what recent project best demonstrates your ownership?`,
      `Describe a technical disagreement or critical feedback you received and how you adapted.`,
    ],
    Domain: [
      `For ${role} systems in India (e.g., UPI scale, Indic NLP, or enterprise SaaS), what key domain constraints drive design choices?`,
      `Compare two core architectural or algorithmic approaches commonly tested in ${role} interviews.`,
      `How do you evaluate accuracy, reliability, and cost trade-offs in real-world ${role} deployments?`,
    ],
  };

  res.json({ role, category, questions: bank[category] || bank.Technical });
});

router.get('/interview/reports', requireAuth, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 20));
    const reports = await InterviewReport.find({ userId: req.user._id, scoringVersion: 2 })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    res.json({ reports });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/interview/evaluate', requireAuth, async (req, res) => {
  try {
    const { role = 'AI Engineer', category = 'Technical', question, answer } = req.body;
    if (!question || !answer) return res.status(400).json({ error: 'Question and answer are required.' });

    const evaluation = await evaluateInterviewResponse({ role, category, question, answer });
    const report = await InterviewReport.create({
      userId: req.user._id,
      role,
      category,
      question,
      answer,
      ...evaluation,
    });

    // The logged readiness is measured from the report just saved plus the user's other evidence.
    const readiness = await computeReadinessFromRecords(req.user);

    await LearningProgress.create({
      userId: req.user._id,
      date: new Date().toISOString().slice(0, 10),
      // Save the scored activity without inventing a study duration.
      hours: 0,
      topic: `${category} Mock Interview (${role})`,
      skillName: role,
      modulesCompleted: 1,
      modulesPlanned: 1,
      readinessScore: readiness.score,
      skillScore: averageSkillLevel(req.user),
      activityType: 'interview',
    });

    await Notification.create({
      userId: req.user._id,
      title: `Interview Report Saved (${evaluation.overallScore}%)`,
      message: `Completed ${category} mock round for ${role}.`,
      type: 'info',
      link: '/interviews',
    });

    res.status(201).json({ report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/salary-benchmark', requireAuth, async (req, res) => {
  try {
    const {
      role = req.user.preferences?.targetRole || 'AI Engineer',
      offeredLPA = 10,
      city = req.user.city || 'Bengaluru',
      experience = '0–1 years',
    } = req.body;
    const data = await generateIndiaSalaryBenchmark(req.user, { role, offeredLPA, city, experience });
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/cover-letter', requireAuth, async (req, res) => {
  try {
    const { company = 'Razorpay', role = req.user.preferences?.targetRole || 'Software Engineer', notes = '' } = req.body;
    const data = await generateIndiaCoverLetter(req.user, { company, role, notes });
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/career-twin', requireAuth, async (req, res) => {
  try {
    const { extraSkills = [], addedCerts = 0, atsBoost = 0, targetMonths = 6, interviewCount = 0 } = req.body;
    const [readiness, targetCareer] = await Promise.all([
      computeReadinessFromRecords(req.user),
      Career.findOne({ title: (req.user.preferences?.targetRole || '').trim() })
        .select('avgSalaryLPA')
        .collation({ locale: 'en', strength: 2 })
        .lean(),
    ]);
    const simulation = await simulateCareerTwin(req.user, {
      extraSkills,
      addedCerts,
      atsBoost,
      targetMonths,
      interviewCount,
      baseline: {
        readiness: readiness.score,
        atsScore: readiness.atsScore,
        interviewAvg: readiness.interviewAvg,
        marketLPA: targetCareer?.avgSalaryLPA ?? null,
      },
    });
    res.json(simulation);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/salary-explorer', optionalAuth, async (req, res) => {
  try {
    const {
      role = req.user?.preferences?.targetRole || 'AI Engineer',
      city = req.user?.city || 'Bengaluru',
      experience = '',
      companyType = '',
    } = req.query;
    const explorer = await exploreIndiaSalaries({
      role: String(role),
      city: String(city),
      experience: String(experience),
      companyType: String(companyType),
    });
    res.json(explorer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
