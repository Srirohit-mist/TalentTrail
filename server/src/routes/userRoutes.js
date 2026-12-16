import express from 'express';
import multer from 'multer';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { Certificate, Project, Resume, LearningProgress, Notification, InterviewReport } from '../models/Catalog.js';
import { Application } from '../models/Opportunity.js';
import { requireAuth } from '../middleware/auth.js';
import { analyzeCareerDNA } from '../services/aiService.js';
import { analyzeResumeContent, buildImprovedResume } from '../services/atsEngine.js';
import { Career } from '../models/Career.js';
import { uploadBufferAsset } from '../services/cloudinaryService.js';
import {
  averageSkillLevel,
  computeReadiness,
  computeReadinessFromRecords,
} from '../services/progressScores.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

async function findCareerForRole(role) {
  const clean = String(role || '').trim();
  if (!clean) return null;
  const rx = new RegExp(clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const slug = clean.toLowerCase().replace(/\s+/g, '-');
  let career = await Career.findOne({ $or: [{ title: rx }, { slug }] }).lean();
  if (career) return career;
  const careers = await Career.find().lean();
  const words = clean.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  career = careers.find((c) => words.some((w) => c.title.toLowerCase().includes(w)));
  return career || null;
}

async function readResumeInput(req) {
  let rawText = (req.body.resumeText || '').trim();
  let fileUrl = req.user.resumeUrl || '';
  let fileName = req.body.fileName || 'resume_paste.txt';
  if (req.file) {
    fileName = req.file.originalname;
    const uploaded = await uploadBufferAsset(req.file.buffer, {
      folder: 'talenttrail-india/resumes',
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
    });
    fileUrl = uploaded.url;
    if (req.file.mimetype === 'application/pdf') {
      try {
        const parsedPdf = await pdfParse(req.file.buffer);
        if (parsedPdf?.text?.trim()) rawText = parsedPdf.text.trim();
      } catch (pdfErr) {
        console.warn('PDF parse fallback:', pdfErr.message);
      }
    } else {
      rawText = req.file.buffer.toString('utf8').trim();
    }
  }
  return { rawText, fileUrl, fileName };
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.verificationToken;
  delete obj.resetPasswordToken;
  return obj;
}

router.get('/profile-bundle', requireAuth, async (req, res) => {
  try {
    const [certificates, projects, resumes] = await Promise.all([
      Certificate.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(25).lean(),
      Project.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(25).lean(),
      Resume.find({ userId: req.user._id }).select('-rawText').sort({ createdAt: -1 }).limit(5).lean(),
    ]);
    res.json({ user: sanitizeUser(req.user), certificates, projects, resumes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const PROFILE_FIELDS = [
  'name', 'headline', 'bio', 'college', 'university', 'degree', 'branch',
  'graduationYear', 'state', 'city', 'skills', 'interests', 'achievements', 'preferences',
];
const PREFERENCE_FIELDS = ['targetRole', 'targetSalaryLPA', 'timelineMonths', 'preferredStates', 'workMode', 'preferredDomains'];

function cleanSkills(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && String(s.name || '').trim())
    .map((s) => ({
      name: String(s.name).trim(),
      level: Math.max(10, Math.min(100, Number(s.level) || 65)),
      category: String(s.category || 'Technical'),
      verified: Boolean(s.verified),
    }));
}

function applyProfileData(user, data) {
  if (!data || typeof data !== 'object') return;
  for (const key of PROFILE_FIELDS) {
    if (data[key] === undefined) continue;
    if (key === 'skills') user.skills = cleanSkills(data.skills);
    else if (key === 'interests') user.interests = Array.isArray(data.interests) ? data.interests.map((x) => String(x).trim()).filter(Boolean) : [];
    else if (key === 'achievements') user.achievements = Array.isArray(data.achievements) ? data.achievements : [];
    else if (key === 'preferences' && data.preferences && typeof data.preferences === 'object') {
      const current = user.preferences?.toObject ? user.preferences.toObject() : (user.preferences || {});
      const next = { ...current };
      for (const field of PREFERENCE_FIELDS) {
        if (data.preferences[field] !== undefined) next[field] = data.preferences[field];
      }
      user.preferences = next;
    } else if (key === 'graduationYear') user.graduationYear = Number(data.graduationYear) || undefined;
    else user[key] = data[key];
  }
}

function missingProfileFields(user) {
  const missing = [];
  const text = (v) => String(v || '').trim();
  const prefs = user.preferences || {};
  if (text(user.name).length < 2) missing.push('Full name');
  if (!text(user.college)) missing.push('College');
  if (!text(user.degree)) missing.push('Degree');
  if (!text(user.branch)) missing.push('Branch');
  const year = Number(user.graduationYear);
  if (!Number.isInteger(year) || year < 2015 || year > 2040) missing.push('Graduation year (2015 to 2040)');
  if (!text(user.state)) missing.push('State');
  if (!text(user.city)) missing.push('City');
  if (!text(prefs.targetRole)) missing.push('Target career role');
  if (!(Number(prefs.targetSalaryLPA) > 0)) missing.push('Target salary (LPA)');
  if (!(Number(prefs.timelineMonths) > 0)) missing.push('Target timeline (months)');
  if (!text(prefs.workMode)) missing.push('Work mode');
  if (!Array.isArray(user.skills) || user.skills.length === 0) missing.push('At least one skill');
  return missing;
}

// Saves a profile setup step. On complete=true the server checks that all required data is present.
router.put('/onboarding', requireAuth, async (req, res) => {
  try {
    const data = req.body?.data || {};
    const step = Math.max(1, Math.min(3, Number(req.body?.step) || 1));
    applyProfileData(req.user, data);
    req.user.onboardingStep = step;
    if (req.body?.complete) {
      const missing = missingProfileFields(req.user);
      if (missing.length > 0) {
        return res.status(400).json({ error: `Please fill: ${missing.join(', ')}.`, missing });
      }
      req.user.profileCompleted = true;
    }
    await req.user.save();
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/profile', requireAuth, async (req, res) => {
  try {
    applyProfileData(req.user, req.body);
    const missing = missingProfileFields(req.user);
    if (req.user.profileCompleted && missing.length > 0) {
      return res.status(400).json({ error: `Please fill: ${missing.join(', ')}.`, missing });
    }
    if (missing.length === 0) req.user.profileCompleted = true;
    await req.user.save();
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/certificates', requireAuth, async (req, res) => {
  try {
    const { title, provider, credentialId, issueDate, credentialUrl, skills } = req.body;
    if (!title || !provider) return res.status(400).json({ error: 'Title and provider are required.' });
    const cert = await Certificate.create({
      userId: req.user._id,
      title,
      provider,
      credentialId: credentialId || '',
      issueDate: issueDate || '',
      credentialUrl: credentialUrl || '',
      skills: skills || [],
    });
    res.status(201).json({ certificate: cert });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/certificates/:id', requireAuth, async (req, res) => {
  try {
    await Certificate.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/career-dna', requireAuth, async (req, res) => {
  try {
    const role = req.body.targetRole || req.user.preferences?.targetRole || 'AI Engineer';
    const career = await findCareerForRole(role);
    const dna = await analyzeCareerDNA(req.user, req.body.answers || {}, career);
    req.user.careerDNA = dna;
    await req.user.save();
    res.json({ careerDNA: dna, user: sanitizeUser(req.user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Live ATS preview: same engine as the saved audit, but saves nothing.
router.post('/resume/preview', requireAuth, upload.single('resume'), async (req, res) => {
  try {
    const { rawText } = await readResumeInput(req);
    const targetRole = req.body.targetRole || req.user.preferences?.targetRole || 'AI Engineer';
    const career = await findCareerForRole(targetRole);
    if (!rawText) {
      return res.json({ analysis: { atsScore: 0, resumeStrength: 'Empty — Nothing to Score', breakdown: [], missingKeywords: [], matchedKeywords: [], domainMatch: false, domainNote: 'No resume text yet.', gapsTo90: [], requiredDetails: [], dataSufficiency: 'Low', suggestions: ['Upload a PDF or paste your resume text to get a live ATS score.'], extractedSkills: [], extractedProjects: [], extractedEducation: [], extractedExperience: [], extractedCertifications: [], targetRole } });
    }
    const analysis = analyzeResumeContent(rawText, targetRole, req.user, career);
    res.json({ analysis, rawText });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/resumes', requireAuth, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 15));
    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    res.json({ resumes, pagination: { page, limit } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/resume/analyze', requireAuth, upload.single('resume'), async (req, res) => {
  try {
    const { rawText, fileUrl, fileName } = await readResumeInput(req);
    if (!rawText) {
      return res.status(400).json({ error: 'No resume text found. Upload a text-based PDF or paste your resume text.' });
    }

    const targetRole = req.body.targetRole || req.user.preferences?.targetRole || 'AI Engineer';
    const career = await findCareerForRole(targetRole);
    const analysis = analyzeResumeContent(rawText, targetRole, req.user, career);

    const savedResume = await Resume.create({
      userId: req.user._id,
      fileName,
      fileUrl,
      rawText,
      targetRole,
      source: 'upload',
      ...analysis,
    });

    req.user.resumeUrl = fileUrl;
    await req.user.save();

    const readiness = computeReadiness({
      user: req.user,
      atsScore: analysis.atsScore,
      interviewScores: (
        await InterviewReport.find({ userId: req.user._id, scoringVersion: 2 }).select('overallScore').lean()
      ).map((i) => i.overallScore),
    });

    await LearningProgress.create({
      userId: req.user._id,
      date: new Date().toISOString().slice(0, 10),
      // Audits are activity events; only the user's study form records study hours.
      hours: 0,
      topic: `Resume ATS Audit (${targetRole})`,
      skillName: analysis.extractedSkills[0] || 'Resume',
      modulesCompleted: 1,
      modulesPlanned: 1,
      readinessScore: readiness.score,
      skillScore: averageSkillLevel(req.user),
      activityType: 'resume',
    });

    await Notification.create({
      userId: req.user._id,
      title: `Resume Audited (${analysis.atsScore}/100 ATS)`,
      message: `Evaluated ${fileName} for ${targetRole}. Strength: ${analysis.resumeStrength}.`,
      type: 'success',
      link: '/resume-lab',
    });

    res.json({ resume: savedResume, analysis, user: sanitizeUser(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Build an improved ATS-friendly resume from real profile data, re-score it with the same engine,
// and report what is still missing instead of inventing details.
router.post('/resume/improve', requireAuth, async (req, res) => {
  try {
    const targetRole = req.body.targetRole || req.user.preferences?.targetRole || 'AI Engineer';
    const career = await findCareerForRole(targetRole);
    const [latest, projects, certificates] = await Promise.all([
      Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).select('-breakdown').lean(),
      Project.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(8).lean(),
      Certificate.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    const sourceText = (req.body.resumeText || latest?.rawText || '').trim();
    if (!sourceText) {
      return res.status(400).json({ error: 'Upload or paste your current resume first, so the improved version is built from your real data.' });
    }

    const before = latest && latest.rawText && latest.rawText.trim() === sourceText ? latest : analyzeResumeContent(sourceText, targetRole, req.user, career);
    const built = buildImprovedResume({ user: req.user, resumeText: sourceText, analysis: analyzeResumeContent(sourceText, targetRole, req.user, career), career, targetRole, projects, certificates });
    const after = analyzeResumeContent(built.improvedText, targetRole, req.user, career);

    const savedResume = await Resume.create({
      userId: req.user._id,
      fileName: `${(req.user.name || 'resume').replace(/\s+/g, '_')}_ATS_Improved.txt`,
      fileUrl: req.user.resumeUrl || '',
      rawText: built.improvedText,
      targetRole,
      source: 'improved',
      ...after,
    });

    await Notification.create({
      userId: req.user._id,
      title: `Improved Resume Generated (${after.atsScore}/100 ATS)`,
      message: after.atsScore >= 90 ? `Your improved resume scores ${after.atsScore}/100.` : `Your improved resume scores ${after.atsScore}/100. Add the missing details to reach 90+.`,
      type: after.atsScore >= 90 ? 'success' : 'info',
      link: '/resume-lab',
    });

    res.json({
      improvedText: built.improvedText,
      beforeScore: before.atsScore,
      afterScore: after.atsScore,
      targetScore: 90,
      reachedTarget: after.atsScore >= 90,
      analysis: after,
      gapsTo90: after.atsScore >= 90 ? [] : after.gapsTo90,
      missingInputs: built.missingInputs,
      requiredDetails: after.atsScore >= 90 ? [] : [...built.missingInputs, ...after.requiredDetails].filter(
        (item, idx, arr) => arr.findIndex((x) => x.field === item.field) === idx
      ),
      resume: savedResume,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/learning-log', requireAuth, async (req, res) => {
  try {
    const { topic, skillName, hours = 1.5, modulesCompleted = 1, modulesPlanned = 1, date } = req.body;
    const cleanTopic = String(topic || '').trim();
    if (!cleanTopic) return res.status(400).json({ error: 'Topic is required.' });

    const parsedHours = Number(hours);
    if (!Number.isFinite(parsedHours) || parsedHours <= 0 || parsedHours > 24) {
      return res.status(400).json({ error: 'Hours must be greater than 0 and no more than 24.' });
    }
    const completed = Number(modulesCompleted);
    const planned = Number(modulesPlanned);
    if (!Number.isInteger(completed) || !Number.isInteger(planned) || completed < 0 || planned < 0) {
      return res.status(400).json({ error: 'Module counts must be non-negative whole numbers.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    const entryDate = String(date || today);
    const parsedDate = new Date(`${entryDate}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(entryDate) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== entryDate
    ) {
      return res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' });
    }
    if (entryDate > today) return res.status(400).json({ error: 'Study hours cannot be logged for a future date.' });

    const readiness = await computeReadinessFromRecords(req.user);
    const entry = await LearningProgress.create({
      userId: req.user._id,
      date: entryDate,
      hours: parsedHours,
      topic: cleanTopic,
      skillName: String(skillName || 'General').trim() || 'General',
      modulesCompleted: completed,
      modulesPlanned: planned,
      // Measured from the user's own skills, resume audits and mock interviews — not "+1 per log".
      readinessScore: readiness.score,
      skillScore: averageSkillLevel(req.user),
      activityType: 'study',
    });
    res.status(201).json({ entry });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/notifications', requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ notifications });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/notifications/:id/read', requireAuth, async (req, res) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { read: true },
      { new: true }
    ).lean();
    res.json({ notification: n });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const DAILY_MISSION_TOPICS = {
  'dna-calibration': 'Daily Mission: Verify and sharpen one target-role skill',
  'mock-interview-round': 'Daily Mission: Complete a structured mock-interview question',
  'ats-bullet-audit': 'Daily Mission: Quantify a project bullet and audit resume ATS',
  'opportunity-shortlist': 'Daily Mission: Save or apply to one relevant opportunity',
};

function missionStreakFromCompleted(completedMap, today) {
  const activeDates = new Set(
    Object.entries(completedMap || {})
      .filter(([, completed]) => Boolean(completed))
      .map(([key]) => key.slice(0, 10))
  );
  const cursor = new Date(`${today}T00:00:00.000Z`);
  let streak = 0;
  while (activeDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function buildDailyMissionsAndBadges({ user, resumes, interviews, applications, progressLogs, certs }) {
  const today = new Date().toISOString().slice(0, 10);
  const completedMap = user.completedMissions instanceof Map
    ? Object.fromEntries(user.completedMissions)
    : user.completedMissions || {};
  const bestAts = resumes.reduce((m, r) => Math.max(m, r.atsScore || 0), 0);
  const topInterview = interviews.reduce((m, i) => Math.max(m, i.overallScore || 0), 0);
  const totalHours = Math.round(progressLogs.reduce((acc, l) => acc + (l.hours || 0), 0) * 10) / 10;

  const targetRole = user.preferences?.targetRole || 'AI Engineer';
  const primarySkill = (user.skills || [])[0]?.name || 'Python';

  const missions = [
    {
      id: 'dna-calibration',
      title: `Verify & sharpen one ${primarySkill} / ${targetRole} skill`,
      category: 'Skill Growth',
      durationMins: 25,
      actionLink: '/skill-gap',
      impact: 'Skill development checkpoint',
      completed: Boolean(completedMap[`${today}:dna-calibration`]),
    },
    {
      id: 'mock-interview-round',
      title: `Complete 1 STAR / Technical Mock question for ${targetRole}`,
      category: 'Interview Prep',
      durationMins: 15,
      actionLink: '/interviews',
      impact: 'Interview practice checkpoint',
      completed: Boolean(completedMap[`${today}:mock-interview-round`]),
    },
    {
      id: 'ats-bullet-audit',
      title: 'Quantify 1 project impact metric & check Resume ATS',
      category: 'Resume Lab',
      durationMins: 15,
      actionLink: '/resume-lab',
      impact: 'Resume quality checkpoint',
      completed: Boolean(completedMap[`${today}:ats-bullet-audit`]),
    },
    {
      id: 'opportunity-shortlist',
      title: 'Save or apply to 1 high-match Indian Internship / Scholarship',
      category: 'Applications',
      durationMins: 10,
      actionLink: '/opportunities',
      impact: 'Application pipeline checkpoint',
      completed: Boolean(completedMap[`${today}:opportunity-shortlist`]),
    },
  ];

  const badgeCatalog = [
    {
      id: 'dna-decoded',
      title: 'Career DNA Decoded',
      description: 'Generated multi-axis Career DNA intelligence & target archetype.',
      tier: 'Core',
      progress: user.careerDNA?.overallCompatibility !== undefined ? 100 : 0,
      unlocked: user.careerDNA?.overallCompatibility !== undefined,
    },
    {
      id: 'ats-recruiter-ready',
      title: 'ATS Recruiter Ready (80+)',
      description: 'Achieved 80+ ATS optimization score on an Indian engineering resume.',
      tier: 'Elite',
      progress: Math.min(100, Math.round((bestAts / 80) * 100)),
      unlocked: bestAts >= 80,
    },
    {
      id: 'interview-pro',
      title: 'Interview Simulator Pro',
      description: 'Scored 80%+ on a structured Technical, Domain, or HR mock evaluation.',
      tier: 'Elite',
      progress: Math.min(100, Math.round((topInterview / 80) * 100)),
      unlocked: topInterview >= 80,
    },
    {
      id: 'pipeline-launcher',
      title: 'Opportunity Tracker (3+ Apps)',
      description: 'Actively tracking 3+ jobs, internships, hackathons, or scholarships.',
      tier: 'Momentum',
      progress: Math.min(100, Math.round((applications.length / 3) * 100)),
      unlocked: applications.length >= 3,
    },
    {
      id: 'certified-builder',
      title: 'NPTEL / Industry Certified',
      description: 'Verified at least 2 domain credentials from NPTEL, SWAYAM, or Coursera.',
      tier: 'Verified',
      progress: Math.min(100, Math.round((certs.length / 2) * 100)),
      unlocked: certs.length >= 2,
    },
    {
      id: 'deep-work-25h',
      title: 'Consistent Learner (25+ Hrs)',
      description: 'Logged 25+ focused study & project building hours inside TalentTrail.',
      tier: 'Mastery',
      progress: Math.min(100, Math.round((totalHours / 25) * 100)),
      unlocked: totalHours >= 25,
    },
  ];

  return { today, missions, badges: badgeCatalog, streak: missionStreakFromCompleted(completedMap, today), totalHours };
}

router.get('/missions-badges', requireAuth, async (req, res) => {
  try {
    const [resumes, interviews, applications, progressLogs, certs] = await Promise.all([
      Resume.find({ userId: req.user._id }).select('atsScore').lean(),
      InterviewReport.find({ userId: req.user._id, scoringVersion: 2 }).select('overallScore').lean(),
      Application.find({ userId: req.user._id }).select('status').lean(),
      LearningProgress.find({ userId: req.user._id }).select('hours').lean(),
      Certificate.find({ userId: req.user._id }).select('title').lean(),
    ]);

    const payload = buildDailyMissionsAndBadges({
      user: req.user,
      resumes,
      interviews,
      applications,
      progressLogs,
      certs,
    });
    res.json(payload);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/missions/complete', requireAuth, async (req, res) => {
  try {
    const { missionId } = req.body;
    const missionTopic = DAILY_MISSION_TOPICS[missionId];
    if (!missionTopic) return res.status(400).json({ error: 'A valid missionId is required.' });

    const today = new Date().toISOString().slice(0, 10);
    const key = `${today}:${missionId}`;
    const already = req.user.completedMissions.get(key);

    if (!already) {
      req.user.completedMissions.set(key, true);
      // A streak counts consecutive active days, not the number of buttons clicked today.
      req.user.missionStreak = missionStreakFromCompleted(Object.fromEntries(req.user.completedMissions), today);
      await req.user.save();

      const readiness = await computeReadinessFromRecords(req.user);

      await LearningProgress.create({
        userId: req.user._id,
        date: today,
        // Mission completion is persisted, but no study duration is fabricated.
        hours: 0,
        topic: missionTopic,
        skillName: req.user.preferences?.targetRole || 'Career Growth',
        modulesCompleted: 1,
        modulesPlanned: 1,
        readinessScore: readiness.score,
        skillScore: averageSkillLevel(req.user),
        activityType: 'study',
      });

      await Notification.create({
        userId: req.user._id,
        title: 'Daily Career Mission Completed',
        message: `${missionTopic} logged to your activity history.`,
        type: 'success',
        link: '/missions',
      });
    }

    const [resumes, interviews, applications, progressLogs, certs] = await Promise.all([
      Resume.find({ userId: req.user._id }).select('atsScore').lean(),
      InterviewReport.find({ userId: req.user._id, scoringVersion: 2 }).select('overallScore').lean(),
      Application.find({ userId: req.user._id }).select('status').lean(),
      LearningProgress.find({ userId: req.user._id }).select('hours').lean(),
      Certificate.find({ userId: req.user._id }).select('title').lean(),
    ]);

    res.json(
      buildDailyMissionsAndBadges({
        user: req.user,
        resumes,
        interviews,
        applications,
        progressLogs,
        certs,
      })
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
