import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    provider: {
      type: String,
      enum: ['NPTEL', 'SWAYAM', 'IIT Courses', 'Great Learning', 'Coursera', 'Udemy'],
      required: true,
    },
    category: { type: String, required: true },
    skills: [{ type: String }],
    durationHours: { type: Number, default: 24 },
    difficulty: { type: String, default: 'Intermediate' },
    rating: { type: Number, default: 4.8 },
    costINR: { type: String, default: 'Free / Audit' },
    url: { type: String, required: true },
  },
  { timestamps: true }
);

export const Course = mongoose.model('Course', courseSchema);

const certificateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    provider: { type: String, required: true },
    credentialId: { type: String, default: '' },
    issueDate: { type: String, default: '' },
    credentialUrl: { type: String, default: '' },
    skills: [{ type: String }],
  },
  { timestamps: true }
);

export const Certificate = mongoose.model('Certificate', certificateSchema);

const projectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    careerGoal: { type: String, required: true },
    title: { type: String, required: true },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Intermediate' },
    description: { type: String, required: true },
    features: [{ type: String }],
    techStack: [{ type: String }],
    architecture: { type: String, required: true },
    database: { type: String, required: true },
    roadmap: [{ type: String }],
    repoUrl: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    status: { type: String, enum: ['Planned', 'In Progress', 'Completed'], default: 'Planned' },
  },
  { timestamps: true }
);

export const Project = mongoose.model('Project', projectSchema);

const resumeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, default: 'resume.pdf' },
    fileUrl: { type: String, default: '' },
    rawText: { type: String, required: true },
    targetRole: { type: String, default: 'Software Engineer' },
    extractedSkills: [{ type: String }],
    extractedProjects: [{ type: String }],
    extractedEducation: [{ type: String }],
    extractedExperience: [{ type: String }],
    atsScore: { type: Number, required: true },
    resumeStrength: { type: String, required: true },
    missingKeywords: [{ type: String }],
    matchedKeywords: [{ type: String }],
    suggestions: [{ type: String }],
    breakdown: [{ key: String, label: String, score: Number, max: Number, detail: String }],
    detectedDomain: { type: String, default: '' },
    targetDomain: { type: String, default: '' },
    domainMatch: { type: Boolean, default: false },
    domainNote: { type: String, default: '' },
    gapsTo90: [{ area: String, points: Number, action: String }],
    requiredDetails: [{ field: String, why: String, example: String }],
    dataSufficiency: { type: String, default: 'Low' },
    extractedCertifications: [{ type: String }],
    source: { type: String, default: 'upload' },
  },
  { timestamps: true }
);

resumeSchema.index({ userId: 1, createdAt: -1 });
export const Resume = mongoose.model('Resume', resumeSchema);

const interviewReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    category: { type: String, enum: ['Technical', 'HR', 'Domain'], required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    overallScore: { type: Number, required: true },
    technicalScore: { type: Number, required: true },
    communicationScore: { type: Number, required: true },
    domainScore: { type: Number, required: true },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    idealAnswer: { type: String, required: true },
    // Stored so a saved report keeps its honest verdict and the evidence behind the score.
    verdict: { type: String, default: '' },
    // Bumped when the scoring algorithm changes. Reports from the old rubber-stamp
    // evaluator (no version / version 1) are excluded from every read path.
    scoringVersion: { type: Number, default: 2 },
    evidence: {
      wordCount: { type: Number, default: 0 },
      relevantWords: { type: Number, default: 0 },
      technicalTerms: { type: Number, default: 0 },
      metrics: { type: Number, default: 0 },
      meaningful: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

interviewReportSchema.index({ userId: 1, createdAt: -1 });
export const InterviewReport = mongoose.model('InterviewReport', interviewReportSchema);

const learningProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    // Only explicit user study logs may contribute non-zero hours.
    hours: { type: Number, default: 0, min: 0, max: 24 },
    topic: { type: String, required: true },
    skillName: { type: String, default: 'General' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
    courseProvider: { type: String, default: '' },
    modulesCompleted: { type: Number, default: 1 },
    modulesPlanned: { type: Number, default: 2 },
    // Null means "not measured yet": these are never seeded with a friendly baseline.
    readinessScore: { type: Number, default: null },
    skillScore: { type: Number, default: null },
    activityType: {
      type: String,
      enum: ['study', 'course', 'roadmap', 'project', 'resume', 'interview'],
      default: 'study',
    },
  },
  { timestamps: true }
);

learningProgressSchema.index({ userId: 1, date: -1, createdAt: -1 });
export const LearningProgress = mongoose.model('LearningProgress', learningProgressSchema);

const industryInsightSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['trending_tech', 'in_demand_skill', 'fast_growing_domain', 'salary_trend', 'hiring_trend', 'state_opportunity'],
      required: true,
    },
    name: { type: String, required: true },
    category: { type: String, default: 'Technology' },
    metricValue: { type: Number, required: true },
    secondaryValue: { type: Number, default: 0 },
    unit: { type: String, default: '%' },
    state: { type: String, default: 'All India' },
    source: { type: String, default: 'NSDC / NCS / AICTE' },
    period: { type: String, default: '2026' },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

industryInsightSchema.index({ type: 1, metricValue: -1 });
export const IndustryInsight = mongoose.model('IndustryInsight', industryInsightSchema);

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['info', 'success', 'opportunity', 'alert'], default: 'info' },
    read: { type: Boolean, default: false },
    link: { type: String, default: '/dashboard' },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
export const Notification = mongoose.model('Notification', notificationSchema);

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    category: { type: String, default: 'Indian Tech Careers' },
    author: { type: String, default: 'TalentTrail Research Desk' },
    summary: { type: String, required: true },
    content: { type: String, required: true },
    source: { type: String, default: 'AICTE / NCS Insights' },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Blog = mongoose.model('Blog', blogSchema);

const reportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ['User Issue', 'Data Audit', 'Employer Verification', 'Platform Telemetry'], default: 'Data Audit' },
    status: { type: String, enum: ['Open', 'In Review', 'Resolved'], default: 'Open' },
    summary: { type: String, required: true },
    createdBy: { type: String, default: 'System' },
  },
  { timestamps: true }
);

export const SystemReport = mongoose.model('SystemReport', reportSchema);

const showcasePostSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    authorName: { type: String, required: true },
    authorCollege: { type: String, default: 'Indian Engineering Institute' },
    authorCity: { type: String, default: 'Bengaluru' },
    authorRole: { type: String, default: 'AI & Systems Track' },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['SIH Project', 'AI Build', 'Open Source', 'Study Notes', 'Placement Story'],
      default: 'AI Build',
    },
    summary: { type: String, required: true },
    techStack: [{ type: String }],
    repoUrl: { type: String, default: '' },
    demoUrl: { type: String, default: '' },
    upvotesCount: { type: Number, default: 12 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [
      {
        authorName: String,
        text: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

showcasePostSchema.index({ category: 1, upvotesCount: -1, createdAt: -1 });
export const ShowcasePost = mongoose.model('ShowcasePost', showcasePostSchema);

// Cache for live external market data (Jobspiq, World Bank). Keeps the last good snapshot
// so the app can show real fetched data with its timestamp even when the network fails.
const liveCacheSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: null },
    source: { type: String, default: '' },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
export const LiveCache = mongoose.model('LiveCache', liveCacheSchema);
