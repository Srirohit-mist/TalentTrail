import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    source: { type: String, enum: ['Naukri', 'LinkedIn India', 'Foundit India'], default: 'LinkedIn India' },
    role: { type: String, required: true },
    state: { type: String, required: true },
    city: { type: String, required: true },
    location: { type: String, required: true },
    remote: { type: Boolean, default: false },
    skills: [{ type: String }],
    salaryLPA: { type: String, required: true },
    experience: { type: String, default: '0-2 Years (Fresher Friendly)' },
    deadline: { type: String, default: '2027-01-31' },
    applyUrl: { type: String, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

jobSchema.index({ state: 1, city: 1 });
jobSchema.index({ role: 1, remote: 1 });
jobSchema.index({ createdAt: -1 });

export const Job = mongoose.model('Job', jobSchema);

const internshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    source: { type: String, enum: ['Internshala', 'AICTE Internships'], default: 'Internshala' },
    role: { type: String, required: true },
    state: { type: String, required: true },
    city: { type: String, required: true },
    location: { type: String, required: true },
    remote: { type: Boolean, default: true },
    skills: [{ type: String }],
    stipendINR: { type: String, required: true },
    durationMonths: { type: Number, default: 6 },
    deadline: { type: String, default: '2027-01-15' },
    applyUrl: { type: String, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

internshipSchema.index({ state: 1, city: 1 });
internshipSchema.index({ source: 1, createdAt: -1 });
internshipSchema.index({ remote: 1 });

export const Internship = mongoose.model('Internship', internshipSchema);

const opportunitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    organizer: { type: String, required: true },
    category: {
      type: String,
      enum: ['Hackathon', 'Scholarship', 'Event', 'Competition', 'Government Program'],
      required: true,
    },
    programSource: { type: String, default: 'AICTE / Digital India' },
    role: { type: String, default: 'All Branches' },
    state: { type: String, default: 'All India' },
    city: { type: String, default: 'Online / National' },
    location: { type: String, default: 'Pan India' },
    remote: { type: Boolean, default: true },
    skills: [{ type: String }],
    benefit: { type: String, required: true },
    deadline: { type: String, default: '2027-02-15' },
    applyUrl: { type: String, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

opportunitySchema.index({ category: 1, state: 1 });
opportunitySchema.index({ deadline: 1 });

export const Opportunity = mongoose.model('Opportunity', opportunitySchema);

const applicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetType: { type: String, enum: ['Job', 'Internship', 'Opportunity'], required: true },
    title: { type: String, required: true },
    organization: { type: String, required: true },
    source: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Saved', 'Applied', 'Shortlisted', 'Interviewing', 'Offer', 'Rejected'],
      default: 'Applied',
    },
    notes: { type: String, default: '' },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, targetId: 1 }, { unique: true });
applicationSchema.index({ userId: 1, status: 1 });

export const Application = mongoose.model('Application', applicationSchema);
