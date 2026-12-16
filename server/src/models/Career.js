import mongoose from 'mongoose';

const careerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    category: { type: String, required: true },
    overview: { type: String, required: true },
    avgSalaryLPA: { type: Number, required: true },
    salaryRangeINR: { type: String, required: true },
    fresherSalaryLPA: { type: String, default: '₹6 - ₹12 LPA' },
    experiencedSalaryLPA: { type: String, default: '₹18 - ₹42 LPA' },
    demandScore: { type: Number, required: true, min: 0, max: 100 },
    growthRate: { type: String, required: true },
    futureScope: { type: String, required: true },
    source: { type: String, default: 'NCS / AICTE / NSDC' },
    requiredSkills: [
      {
        name: String,
        priority: { type: String, enum: ['Critical', 'High', 'Recommended'], default: 'Critical' },
        targetLevel: { type: Number, default: 80 },
      },
    ],
    interests: [{ type: String }],
    topCitiesIndia: [{ type: String }],
    careerPath: [{ type: String }],
  },
  { timestamps: true }
);

careerSchema.index({ demandScore: -1 });
careerSchema.index({ category: 1, demandScore: -1 });

export const Career = mongoose.model('Career', careerSchema);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true },
    demandIndex: { type: Number, default: 85, min: 0, max: 100 },
    growthPercent: { type: Number, default: 24 },
    avgSalaryBoostLPA: { type: Number, default: 3.5 },
    indianHubs: [{ type: String }],
    source: { type: String, default: 'NSDC / Skill India' },
  },
  { timestamps: true }
);

skillSchema.index({ demandIndex: -1 });
skillSchema.index({ category: 1 });

export const Skill = mongoose.model('Skill', skillSchema);

const roadmapSchema = new mongoose.Schema(
  {
    careerSlug: { type: String, required: true, unique: true },
    careerTitle: { type: String, required: true },
    category: { type: String, required: true },
    summary: { type: String, required: true },
    source: { type: String, default: 'AICTE / NSDC Curriculum Standard' },
    weeklyPlan: [{ week: String, title: String, focus: String, tasks: [String] }],
    monthlyPlan: [{ month: String, title: String, outcome: String, tasks: [String] }],
    sixMonthPlan: [{ phase: String, milestone: String, skills: [String], deliverable: String }],
    oneYearPlan: [{ quarter: String, title: String, objective: String, outcome: String }],
  },
  { timestamps: true }
);

export const Roadmap = mongoose.model('Roadmap', roadmapSchema);
