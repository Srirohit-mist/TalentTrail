import { Resume, InterviewReport } from '../models/Catalog.js';

/**
 * Progress scores are only ever built from things the user actually has:
 * saved skill levels, real resume audits, real mock-interview reports and a
 * saved Career DNA. Nothing here invents a baseline.
 *
 * When there is no evidence at all, the score is `null` and the client shows
 * "not measured yet" instead of a friendly fake number.
 */

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));
const hasNumericValue = (value) =>
  value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));

/** Average of the user's saved skill levels, or null when no skill has a level. */
export function averageSkillLevel(user) {
  const levels = (user?.skills || [])
    .filter((s) => hasNumericValue(s?.level))
    .map((s) => Number(s.level));
  if (!levels.length) return null;
  return clamp(levels.reduce((a, b) => a + b, 0) / levels.length);
}

const READINESS_WEIGHTS = { skills: 0.35, resume: 0.25, interviews: 0.2, dna: 0.2 };

/**
 * Job readiness (0-100) from the evidence that exists. Weights are renormalised
 * over the available signals, so a user without a resume is not punished for a
 * document they have not uploaded.
 */
export function computeReadiness({ user, atsScore = null, interviewScores = [] }) {
  const signals = [];

  const skillAvg = averageSkillLevel(user);
  if (skillAvg !== null) signals.push({ key: 'skills', value: skillAvg, weight: READINESS_WEIGHTS.skills });

  // Zero is a real score when a record exists. Only an absent value means unmeasured.
  if (hasNumericValue(atsScore)) {
    signals.push({ key: 'resume', value: clamp(Number(atsScore)), weight: READINESS_WEIGHTS.resume });
  }

  const interviews = (interviewScores || []).filter(hasNumericValue).map(Number);
  if (interviews.length) {
    signals.push({
      key: 'interviews',
      value: clamp(interviews.reduce((a, b) => a + b, 0) / interviews.length),
      weight: READINESS_WEIGHTS.interviews,
    });
  }

  const dna = user?.careerDNA?.overallCompatibility;
  if (hasNumericValue(dna)) {
    signals.push({ key: 'dna', value: clamp(Number(dna)), weight: READINESS_WEIGHTS.dna });
  }

  if (!signals.length) return { score: null, basis: [] };

  const weightSum = signals.reduce((acc, s) => acc + s.weight, 0);
  const score = clamp(signals.reduce((acc, s) => acc + s.value * s.weight, 0) / weightSum);
  const basis = signals.map((s) => ({
    signal: s.key,
    value: s.value,
    weight: Math.round((s.weight / weightSum) * 100) / 100,
  }));
  return { score, basis };
}

/** Same calculation, reading the user's own resume audits and interview reports. */
export async function computeReadinessFromRecords(user) {
  const [latestResume, interviews] = await Promise.all([
    Resume.findOne({ userId: user._id }).sort({ createdAt: -1 }).select('atsScore').lean(),
    InterviewReport.find({ userId: user._id, scoringVersion: 2 }).select('overallScore').lean(),
  ]);
  const interviewScores = interviews.map((i) => i.overallScore);
  const readiness = computeReadiness({
    user,
    atsScore: latestResume?.atsScore ?? null,
    interviewScores,
  });
  const valid = interviewScores.filter(hasNumericValue).map(Number);
  return {
    ...readiness,
    atsScore: latestResume?.atsScore ?? null,
    interviewAvg: valid.length ? clamp(valid.reduce((a, b) => a + b, 0) / valid.length) : null,
    interviewCount: interviews.length,
  };
}

/**
 * Values to store on a LearningProgress row. Both may be null when the user has
 * not provided any evidence yet, so charts show a gap instead of a fake score.
 */
export async function progressScoresForLog(user, overrides = {}) {
  const { score: readinessScore } = await computeReadinessFromRecords(user);
  return {
    readinessScore: overrides.readinessScore ?? readinessScore,
    skillScore: overrides.skillScore ?? averageSkillLevel(user),
  };
}
