import { User } from '../models/User.js';
import { Career, Skill, Roadmap } from '../models/Career.js';
import { Job, Internship, Opportunity, Application } from '../models/Opportunity.js';
import {
  Course,
  Certificate,
  Project,
  Resume,
  InterviewReport,
  LearningProgress,
  IndustryInsight,
  Notification,
  Blog,
  SystemReport,
  ShowcasePost,
} from '../models/Catalog.js';
import { CAREERS_INDIA, SKILLS_INDIA, buildAllRoadmapsIndia } from './seedDataIndia.js';
import {
  JOBS_INDIA,
  INTERNSHIPS_INDIA,
  OPPORTUNITIES_INDIA,
  COURSES_INDIA,
  PROJECTS_CATALOG_INDIA,
  BLOGS_INDIA,
} from './seedOpportunitiesIndia.js';

// These demo accounts were created by the old seed. They are removed so every login
// comes from a real registration in the user's own MongoDB database.
const OLD_DEMO_EMAILS = [
  'aarav@talenttrail.in',
  'admin@talenttrail.in',
  'ananya.google@talenttrail.in',
  'student.google@talenttrail.in',
];

async function removeOldDemoAccounts() {
  const demoUsers = await User.find({ email: { $in: OLD_DEMO_EMAILS } }).select('_id').lean();
  const ids = demoUsers.map((u) => u._id);
  if (ids.length) {
    await Promise.all([
      Certificate.deleteMany({ userId: { $in: ids } }),
      Project.deleteMany({ userId: { $in: ids } }),
      Resume.deleteMany({ userId: { $in: ids } }),
      InterviewReport.deleteMany({ userId: { $in: ids } }),
      LearningProgress.deleteMany({ userId: { $in: ids } }),
      Application.deleteMany({ userId: { $in: ids } }),
      Notification.deleteMany({ userId: { $in: ids } }),
      ShowcasePost.deleteMany({ userId: { $in: ids } }),
    ]);
    await User.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${ids.length} old demo account(s) from the database.`);
  }
  // Remove seeded showcase posts and static insight rows that were not created by a user.
  await ShowcasePost.deleteMany({ userId: null });
  await IndustryInsight.deleteMany({});
  // Remove seed catalog rows owned by the old demo user (userId null projects) only if they are not user data.
}

export async function ensureSeedData() {
  await removeOldDemoAccounts();

  // Reference catalog (roles, skills, roadmaps, listings). Live salary and demand values are
  // fetched from Jobspiq and the World Bank at request time and cached in LiveCache.
  if ((await Career.countDocuments()) === 0) await Career.insertMany(CAREERS_INDIA);
  if ((await Skill.countDocuments()) === 0) await Skill.insertMany(SKILLS_INDIA);
  if ((await Roadmap.countDocuments()) === 0) await Roadmap.insertMany(buildAllRoadmapsIndia());
  if ((await Job.countDocuments()) === 0) await Job.insertMany(JOBS_INDIA);
  if ((await Internship.countDocuments()) === 0) await Internship.insertMany(INTERNSHIPS_INDIA);
  if ((await Opportunity.countDocuments()) === 0) await Opportunity.insertMany(OPPORTUNITIES_INDIA);
  if ((await Course.countDocuments()) === 0) await Course.insertMany(COURSES_INDIA);
  if ((await Project.countDocuments({ userId: null })) === 0) await Project.insertMany(PROJECTS_CATALOG_INDIA);
  if ((await Blog.countDocuments()) === 0) await Blog.insertMany(BLOGS_INDIA);
  if ((await SystemReport.countDocuments()) === 0) {
    await SystemReport.insertMany([
      { title: 'Live Market Data Sync', type: 'Data Audit', status: 'Resolved', summary: 'Salary and skill demand now come from the live Jobspiq feed and the World Bank API.', createdBy: 'Telemetry Engine' },
    ]);
  }
}
