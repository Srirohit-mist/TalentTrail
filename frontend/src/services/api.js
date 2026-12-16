import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// Attach JWT token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('talenttrail_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Authentication & Security APIs
export const loginUser = async (credentials) => {
  const res = await api.post('/auth/login', credentials);
  return res.data;
};

export const registerUser = async (userData) => {
  const res = await api.post('/auth/register', userData);
  return res.data;
};

export const getCurrentUser = async () => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const updateUserProfile = async (profileData) => {
  const res = await api.put('/auth/profile', profileData);
  return res.data;
};

export const logoutUser = async () => {
  const res = await api.post('/auth/logout');
  return res.data;
};

export const getSecurityAudit = async () => {
  const res = await api.get('/auth/security-audit');
  return res.data;
};

// Dashboard
export const getDashboardSummary = async () => {
  const res = await api.get('/dashboard/summary');
  return res.data;
};

// Jobs
export const getJobsList = async (params = {}) => {
  const res = await api.get('/jobs', { params });
  return res.data;
};

export const getJobDetails = async (jobId) => {
  const res = await api.get(`/jobs/${jobId}`);
  return res.data;
};

export const saveJob = async (jobId) => {
  const res = await api.post(`/jobs/${jobId}/save`);
  return res.data;
};

export const getSavedJobs = async () => {
  const res = await api.get('/jobs/saved/all');
  return res.data;
};

// Skills
export const getSkillsTrending = async () => {
  const res = await api.get('/skills/trending');
  return res.data;
};

export const getSkillCooccurrence = async () => {
  const res = await api.get('/skills/cooccurrence');
  return res.data;
};

export const getSkillForecast = async () => {
  const res = await api.get('/skills/forecast');
  return res.data;
};

export const getSkillGap = async (targetRole, userSkills) => {
  const res = await api.post('/skills/gap', {
    target_role: targetRole,
    user_skills: userSkills,
  });
  return res.data;
};

// Career & Simulator
export const getCareerRecommendations = async (skills, filters = {}) => {
  const res = await api.post('/career/recommend', {
    skills,
    filters,
  });
  return res.data;
};

export const simulateSkillAddition = async (userSkills, hypotheticalSkill) => {
  const res = await api.post('/career/simulate', {
    user_skills: userSkills,
    hypothetical_skill: hypotheticalSkill,
  });
  return res.data;
};

export const getCareerTransitions = async () => {
  const res = await api.get('/career/transitions');
  return res.data;
};

export const getMissedOpportunities = async (skills) => {
  const res = await api.post('/career/missed-opportunities', { skills });
  return res.data;
};

// Salary
export const getSalaryStats = async () => {
  const res = await api.get('/salary/stats');
  return res.data;
};

export const predictSalary = async (payload) => {
  const res = await api.post('/salary/predict', payload);
  return res.data;
};

// Map
export const getMapOpportunities = async () => {
  const res = await api.get('/map/opportunities');
  return res.data;
};

// Resume
export const analyzeResume = async (formData) => {
  const res = await api.post('/resume/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const analyzeResumeText = async (resumeText) => {
  const res = await api.post('/resume/analyze-text', {
    resume_text: resumeText,
    consent: true,
  });
  return res.data;
};

// Roadmap
export const generateRoadmap = async (targetRole, currentSkills, weeklyHours = 10) => {
  const res = await api.post('/roadmap/generate', {
    target_role: targetRole,
    current_skills: currentSkills,
    weekly_hours: weeklyHours,
  });
  return res.data;
};

// Analytics & Ethics
export const getAdvancedAnalytics = async () => {
  const res = await api.get('/analytics/advanced');
  return res.data;
};

export const getEthicsAndDataQuality = async () => {
  const res = await api.get('/ethics/quality-report');
  return res.data;
};

export const deleteUserData = async (userId = 1) => {
  const res = await api.delete(`/ethics/user-data/${userId}`);
  return res.data;
};

// ==========================================
// AI Intelligence & LLM Endpoints (OpenRouter)
// ==========================================

export const getAIStatus = async () => {
  const res = await api.get('/ai/status');
  return res.data;
};

export const aiChat = async (messages, profileContext = null) => {
  const res = await api.post('/ai/chat', {
    messages,
    profile_context: profileContext,
  });
  return res.data;
};

export const aiResumeCritique = async (resumeText, targetRole = 'Data Scientist', detectedSkills = []) => {
  const res = await api.post('/ai/resume-critique', {
    resume_text: resumeText,
    target_role: targetRole,
    detected_skills: detectedSkills,
  });
  return res.data;
};

export const aiGenerateInterview = async (targetRole = 'Data Scientist', skills = [], difficulty = 'Mid-Senior') => {
  const res = await api.post('/ai/interview/generate', {
    target_role: targetRole,
    skills,
    difficulty,
  });
  return res.data;
};

export const aiEvaluateInterview = async (question, candidateAnswer, targetRole = 'Data Scientist') => {
  const res = await api.post('/ai/interview/evaluate', {
    question,
    candidate_answer: candidateAnswer,
    target_role: targetRole,
  });
  return res.data;
};

export const aiGenerateCoverLetter = async ({ jobTitle, company, jobDescription, profileContext }) => {
  const res = await api.post('/ai/cover-letter', {
    job_title: jobTitle,
    company,
    job_description: jobDescription || '',
    profile_context: profileContext || null,
  });
  return res.data;
};

export const aiSalaryNegotiation = async ({ targetRole, predictedSalary, location, userSkills }) => {
  const res = await api.post('/ai/salary-negotiation', {
    target_role: targetRole,
    predicted_salary: predictedSalary,
    location: location || 'San Francisco, CA',
    user_skills: userSkills || [],
  });
  return res.data;
};

export const aiRoadmapEnrich = async ({ targetRole, missingSkills, weeklyHours = 10 }) => {
  const res = await api.post('/ai/roadmap-enrich', {
    target_role: targetRole,
    missing_skills: missingSkills,
    weekly_hours: weeklyHours,
  });
  return res.data;
};

export default api;
