import mongoose from 'mongoose';

const userSkillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: Number, default: 65, min: 0, max: 100 },
    category: { type: String, default: 'Technical' },
    verified: { type: Boolean, default: false },
  },
  { _id: false }
);

const careerDNASchema = new mongoose.Schema(
  {
    analytical: Number,
    technical: Number,
    leadership: Number,
    creativity: Number,
    communication: Number,
    domainFit: Number,
    overallCompatibility: Number,
    archetype: String,
    strengths: [String],
    summary: String,
    lastAnalyzed: Date,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    avatarUrl: { type: String, default: '' },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String, default: '' },
    resetPasswordToken: { type: String, default: '' },
    resetPasswordExpires: { type: Date },

    // Profile setup state. New accounts start empty and must fill their own data.
    profileCompleted: { type: Boolean, default: false },
    onboardingStep: { type: Number, default: 1, min: 1, max: 3 },

    // Indian Student Academic & Location Profile (filled by the user)
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    college: { type: String, default: '' },
    university: { type: String, default: '' },
    degree: { type: String, default: '' },
    branch: { type: String, default: '' },
    graduationYear: { type: Number },
    state: { type: String, default: '' },
    city: { type: String, default: '' },

    resumeUrl: { type: String, default: '' },
    skills: [userSkillSchema],
    interests: [{ type: String }],
    achievements: [
      {
        title: String,
        issuer: String,
        date: String,
        description: String,
      },
    ],
    preferences: {
      targetRole: { type: String, default: '' },
      targetSalaryLPA: { type: Number },
      timelineMonths: { type: Number },
      preferredStates: [{ type: String }],
      workMode: { type: String, default: '' },
      preferredDomains: [{ type: String }],
    },

    // Career DNA Analysis (set only after the user runs an analysis)
    careerDNA: { type: careerDNASchema, default: undefined },

    roadmapProgress: {
      type: Map,
      of: Boolean,
      default: {},
    },
    completedMissions: {
      type: Map,
      of: Boolean,
      default: {},
    },
    missionStreak: { type: Number, default: 0 },
    unlockedBadges: [
      {
        badgeId: String,
        unlockedAt: { type: Date, default: Date.now },
      },
    ],
    enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    completedCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    assistantHistory: [
      {
        role: { type: String, enum: ['user', 'assistant'] },
        content: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ state: 1, city: 1 });
userSchema.index({ resetPasswordToken: 1 });
userSchema.index({ verificationToken: 1 });

export const User = mongoose.model('User', userSchema);
