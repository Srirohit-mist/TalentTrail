import express from 'express';
import { Job, Internship, Opportunity, Application } from '../models/Opportunity.js';
import { Course, LearningProgress, Notification } from '../models/Catalog.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  averageSkillLevel,
  computeReadinessFromRecords,
} from '../services/progressScores.js';

const router = express.Router();

function buildFilter({ location, role, skill, company, remote }) {
  const filter = {};
  if (remote === 'true') filter.remote = true;
  if (location) {
    filter.$or = [
      { location: new RegExp(String(location), 'i') },
      { state: new RegExp(String(location), 'i') },
      { city: new RegExp(String(location), 'i') },
    ];
  }
  if (role) filter.role = new RegExp(String(role), 'i');
  if (skill) filter.skills = new RegExp(String(skill), 'i');
  if (company) {
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { company: new RegExp(String(company), 'i') },
          { organizer: new RegExp(String(company), 'i') },
        ],
      },
    ];
  }
  return filter;
}

function computeMatch(user, itemSkills = []) {
  const userSkills = new Set((user?.skills || []).map((s) => s.name.toLowerCase()));
  if (!itemSkills.length) return 0;
  // Coverage of the posting's listed skills. No free baseline points.
  const hits = itemSkills.filter((s) => {
    const skill = String(s).toLowerCase();
    return [...userSkills].some((us) => us === skill || us.includes(skill) || skill.includes(us));
  }).length;
  return Math.round((hits / itemSkills.length) * 100);
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category = 'All', location, role, skill, company, remote } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 30));
    const baseFilter = buildFilter({ location, role, skill, company, remote });

    const [jobs, internships, opportunities, userApps] = await Promise.all([
      category === 'All' || category === 'Jobs' ? Job.find(baseFilter).sort({ createdAt: -1 }).limit(limit).lean() : [],
      category === 'All' || category === 'Internships' ? Internship.find(baseFilter).sort({ createdAt: -1 }).limit(limit).lean() : [],
      category === 'All' || !['Jobs', 'Internships'].includes(String(category))
        ? Opportunity.find({
            ...baseFilter,
            ...(category !== 'All' && !['Jobs', 'Internships'].includes(String(category)) ? { category } : {}),
          })
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean()
        : [],
      req.user ? Application.find({ userId: req.user._id }).lean() : [],
    ]);

    const appMap = new Map(userApps.map((a) => [a.targetId.toString(), a]));

    const combined = [
      ...internships.map((i) => ({
        ...i,
        targetType: 'Internship',
        category: 'Internship',
        organization: i.company,
        compensation: i.stipendINR,
        matchPercent: computeMatch(req.user, i.skills),
        application: appMap.get(i._id.toString()) || null,
      })),
      ...jobs.map((j) => ({
        ...j,
        targetType: 'Job',
        category: 'Job',
        organization: j.company,
        compensation: j.salaryLPA,
        matchPercent: computeMatch(req.user, j.skills),
        application: appMap.get(j._id.toString()) || null,
      })),
      ...opportunities.map((o) => ({
        ...o,
        targetType: 'Opportunity',
        organization: o.organizer,
        source: o.programSource,
        compensation: o.benefit,
        matchPercent: computeMatch(req.user, o.skills),
        application: appMap.get(o._id.toString()) || null,
      })),
    ];

    const start = (page - 1) * limit;
    const items = combined.slice(start, start + limit);

    res.json({
      items,
      applications: userApps,
      pagination: { page, limit, total: combined.length, totalPages: Math.ceil(combined.length / limit) },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/apply', requireAuth, async (req, res) => {
  try {
    const { targetId, targetType, title, organization, source, status = 'Applied' } = req.body;
    if (!targetId || !targetType || !title) {
      return res.status(400).json({ error: 'targetId, targetType, and title are required.' });
    }

    const app = await Application.findOneAndUpdate(
      { userId: req.user._id, targetId },
      { userId: req.user._id, targetId, targetType, title, organization, source: source || '', status },
      { upsert: true, new: true }
    );

    await Notification.create({
      userId: req.user._id,
      title: `Application ${status}: ${title}`,
      message: `Tracked ${targetType} at ${organization} with status "${status}".`,
      type: 'success',
      link: '/opportunities',
    });

    res.json({ application: app });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/applications/:id', requireAuth, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const app = await Application.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { ...(status ? { status } : {}), ...(notes !== undefined ? { notes } : {}) },
      { new: true }
    );
    if (!app) return res.status(404).json({ error: 'Application not found.' });
    res.json({ application: app });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses', optionalAuth, async (req, res) => {
  try {
    const courses = await Course.find().sort({ rating: -1 }).limit(50).lean();
    const completedIds = new Set((req.user?.completedCourses || []).map((id) => id.toString()));
    res.json({
      courses: courses.map((c) => ({ ...c, completed: completedIds.has(c._id.toString()) })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/courses/:id/complete', requireAuth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    if (!req.user.completedCourses.some((id) => id.toString() === course._id.toString())) {
      req.user.completedCourses.push(course._id);
      await req.user.save();

      const readiness = await computeReadinessFromRecords(req.user);

      await LearningProgress.create({
        userId: req.user._id,
        date: new Date().toISOString().slice(0, 10),
        // Completion is an activity event, not proof of hours studied.
        hours: 0,
        topic: `Completed ${course.title}`,
        skillName: course.skills[0] || course.category,
        courseId: course._id,
        courseProvider: course.provider,
        modulesCompleted: 1,
        modulesPlanned: 1,
        readinessScore: readiness.score,
        skillScore: averageSkillLevel(req.user),
        activityType: 'course',
      });
    }

    res.json({ completedCourses: req.user.completedCourses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
