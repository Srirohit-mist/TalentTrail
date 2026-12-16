import express from 'express';
import { User } from '../models/User.js';
import { Career, Skill, Roadmap } from '../models/Career.js';
import { Job, Internship, Opportunity, Application } from '../models/Opportunity.js';
import { Course, Blog, SystemReport, Resume, InterviewReport, LearningProgress } from '../models/Catalog.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res) => {
  try {
    const [
      users, careers, skills, roadmaps, jobs, internships,
      courses, blogs, reports, opportunities, applications, resumes, interviews, learningLogs, stateCounts
    ] = await Promise.all([
      User.countDocuments(),
      Career.countDocuments(),
      Skill.countDocuments(),
      Roadmap.countDocuments(),
      Job.countDocuments(),
      Internship.countDocuments(),
      Course.countDocuments(),
      Blog.countDocuments(),
      SystemReport.countDocuments(),
      Opportunity.countDocuments(),
      Application.countDocuments(),
      Resume.countDocuments(),
      InterviewReport.countDocuments(),
      LearningProgress.countDocuments(),
      User.aggregate([
        { $group: { _id: '$state', students: { $sum: 1 } } },
        { $sort: { students: -1 } },
      ]),
    ]);

    res.json({
      counts: {
        users, careers, skills, roadmaps, jobs, internships,
        courses, blogs, reports, opportunities, applications, resumes, interviews, learningLogs,
      },
      stateDistribution: stateCounts.map((s) => ({ state: s._id || 'Unknown', students: s.students })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/users', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const [users, total] = await Promise.all([
      User.find()
        .select('-passwordHash -verificationToken -resetPasswordToken -assistantHistory')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(),
    ]);
    res.json({ items: users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['student', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true })
      .select('-passwordHash')
      .lean();
    res.json({ item: user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

function mountCrud(path, Model) {
  router.get(`/${path}`, async (req, res) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
      const [items, total] = await Promise.all([
        Model.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        Model.countDocuments(),
      ]);
      res.json({ items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });
  router.post(`/${path}`, async (req, res) => {
    try {
      const item = await Model.create(req.body);
      res.status(201).json({ item });
    } catch (error) {
      console.error(error);
      res.status(400).json({ error: error.message });
    }
  });
  router.put(`/${path}/:id`, async (req, res) => {
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
      res.json({ item });
    } catch (error) {
      console.error(error);
      res.status(400).json({ error: error.message });
    }
  });
  router.delete(`/${path}/:id`, async (req, res) => {
    try {
      await Model.findByIdAndDelete(req.params.id);
      res.json({ deleted: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });
}

mountCrud('careers', Career);
mountCrud('skills', Skill);
mountCrud('roadmaps', Roadmap);
mountCrud('jobs', Job);
mountCrud('internships', Internship);
mountCrud('courses', Course);
mountCrud('blogs', Blog);
mountCrud('reports', SystemReport);

export default router;
