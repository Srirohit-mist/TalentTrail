export interface UserSkill {
  name: string;
  level: number;
  category: string;
  verified?: boolean;
}

export interface CareerDNA {
  analytical: number;
  technical: number;
  leadership: number;
  creativity: number;
  communication: number;
  domainFit: number;
  overallCompatibility: number;
  archetype: string;
  strengths: string[];
  summary: string;
  lastAnalyzed?: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  avatarUrl?: string;
  isVerified: boolean;
  profileCompleted?: boolean;
  onboardingStep?: number;
  headline: string;
  bio: string;
  college: string;
  university: string;
  degree: string;
  branch: string;
  graduationYear: number;
  state: string;
  city: string;
  resumeUrl?: string;
  skills: UserSkill[];
  interests: string[];
  achievements: { title: string; issuer: string; date: string; description: string }[];
  preferences: {
    targetRole: string;
    targetSalaryLPA: number;
    timelineMonths: number;
    preferredStates: string[];
    workMode: string;
    preferredDomains: string[];
  };
  careerDNA?: CareerDNA;
  roadmapProgress?: Record<string, boolean>;
  completedCourses?: string[];
  assistantHistory?: { role: 'user' | 'assistant'; content: string; timestamp?: string }[];
}

export interface Career {
  _id: string;
  title: string;
  slug: string;
  category: string;
  overview: string;
  avgSalaryLPA: number;
  salaryRangeINR: string;
  fresherSalaryLPA: string;
  experiencedSalaryLPA: string;
  demandScore: number;
  growthRate: string;
  futureScope: string;
  source: string;
  requiredSkills: { name: string; priority: string; targetLevel: number }[];
  topCitiesIndia: string[];
  careerPath: string[];
  matchPercent?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
}

export interface RoadmapDoc {
  _id: string;
  careerSlug: string;
  careerTitle: string;
  category: string;
  summary: string;
  source: string;
  weeklyPlan: { week: string; title: string; focus: string; tasks: string[] }[];
  monthlyPlan: { month: string; title: string; outcome: string; tasks: string[] }[];
  sixMonthPlan: { phase: string; milestone: string; skills: string[]; deliverable: string }[];
  oneYearPlan: { quarter: string; title: string; objective: String; outcome: string }[];
}

export interface CertificateItem {
  _id: string;
  title: string;
  provider: string;
  credentialId?: string;
  issueDate?: string;
  credentialUrl?: string;
  skills?: string[];
}

export interface ProjectItem {
  _id?: string;
  careerGoal: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  features: string[];
  techStack: string[];
  architecture: string;
  database: string;
  roadmap: string[];
  status?: string;
}

export interface ResumeRecord {
  _id: string;
  fileName: string;
  fileUrl?: string;
  rawText: string;
  targetRole: string;
  extractedSkills: string[];
  extractedProjects: string[];
  extractedEducation: string[];
  extractedExperience: string[];
  atsScore: number;
  resumeStrength: string;
  missingKeywords: string[];
  matchedKeywords?: string[];
  suggestions: string[];
  breakdown?: { key: string; label: string; score: number; max: number; detail: string }[];
  detectedDomain?: string;
  targetDomain?: string;
  domainMatch?: boolean;
  domainNote?: string;
  gapsTo90?: { area: string; points: number; action: string }[];
  requiredDetails?: { field: string; why: string; example: string }[];
  dataSufficiency?: string;
  extractedCertifications?: string[];
  source?: string;
  createdAt: string;
}

export interface InterviewReportItem {
  _id: string;
  role: string;
  category: 'Technical' | 'HR' | 'Domain';
  question: string;
  answer: string;
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  domainScore: number;
  strengths: string[];
  improvements: string[];
  idealAnswer: string;
  verdict?: string;
  evidence?: {
    wordCount: number;
    relevantWords: number;
    technicalTerms: number;
    metrics: number;
    meaningful: boolean;
  };
  createdAt: string;
}

export interface OpportunityItem {
  _id: string;
  targetType: 'Job' | 'Internship' | 'Opportunity';
  category: string;
  title: string;
  organization: string;
  source: string;
  role: string;
  state: string;
  city: string;
  location: string;
  remote: boolean;
  skills: string[];
  compensation: string;
  deadline: string;
  applyUrl: string;
  description: string;
  matchPercent?: number;
  application?: { _id: string; status: string } | null;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  link: string;
  createdAt: string;
}
