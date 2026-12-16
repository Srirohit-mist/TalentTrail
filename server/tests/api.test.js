import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

// Tests must never inherit a developer's Atlas URI from server/.env.
process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.MONGODB_URI = '';

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { ensureSeedData } = await import('../src/utils/seed.js');
const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');

let server;
let baseUrl;
const runId = Date.now().toString(36);
const adminEmail = `admin.${runId}@talenttrail.test`;
const adminPassword = 'AdminIndia2026!';

test.before(async () => {
  await connectDatabase();
  await ensureSeedData();

  // Tests create their own admin instead of depending on a seeded demo account.
  await User.create({
    name: 'Platform Admin',
    email: adminEmail,
    passwordHash: await bcrypt.hash(adminPassword, 10),
    role: 'admin',
    isVerified: true,
    profileCompleted: true,
  });

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
});

test('GET /api/health returns TalentTrail India API status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
});

test('Registration, trimmed exact-password login, and OAuth guard', async () => {
  const email = `riya.${runId}@college.ac.in`;
  const password = 'MySecretPassword123';

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Riya Verma',
      email: `  ${email.toUpperCase()} `,
      password,
      state: 'Karnataka',
      city: 'Bengaluru',
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.equal(regData.user.email, email);
  // A brand-new account starts empty and is forced through profile setup.
  assert.equal(regData.user.profileCompleted, false);

  const trimmedLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `  ${email.toUpperCase()}  `, password }),
  });
  assert.equal(trimmedLogin.status, 200);
  const loginData = await trimmedLogin.json();
  assert.equal(loginData.user.email, email);

  const wrongPassword = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'not-the-password' }),
  });
  assert.equal(wrongPassword.status, 401);

  // /auth/google must never create a session from an email payload alone.
  const googlePayload = await fetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `google.${runId}@talenttrail.test`, name: 'Google User' }),
  });
  assert.ok([400, 503].includes(googlePayload.status));
});

test('End-to-end India Student flow across all persistent collections & 20 Analytics charts', async () => {
  const email = `student.${runId}@college.ac.in`;
  const password = 'TalentIndia2026!';

  // 1. Register a fresh account (no seeded / prefilled data).
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav Sharma',
      email,
      password,
      college: 'RV College of Engineering',
      state: 'Karnataka',
      city: 'Bengaluru',
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.equal(regData.user.profileCompleted, false);
  assert.equal(regData.user.skills.length, 0);

  // 2. Complete the setup flow exactly like the client does.
  const onboardRes = await fetch(`${baseUrl}/api/user/onboarding`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${regData.token}` },
    body: JSON.stringify({
      step: 3,
      complete: true,
      data: {
        name: 'Aarav Sharma',
        college: 'RV College of Engineering',
        university: 'VTU',
        degree: 'B.Tech',
        branch: 'Computer Science',
        graduationYear: 2027,
        state: 'Karnataka',
        city: 'Bengaluru',
        skills: [
          { name: 'Python', level: 85, category: 'Technical' },
          { name: 'SQL', level: 78, category: 'Technical' },
          { name: 'PyTorch', level: 72, category: 'Technical' },
          { name: 'React.js', level: 70, category: 'Technical' },
          { name: 'Docker', level: 65, category: 'Technical' },
        ],
        interests: ['AI', 'Data Science'],
        preferences: {
          targetRole: 'AI Engineer',
          targetSalaryLPA: 12,
          timelineMonths: 12,
          workMode: 'Hybrid',
        },
      },
    }),
  });
  assert.equal(onboardRes.status, 200);
  const onboardData = await onboardRes.json();
  assert.equal(onboardData.user.profileCompleted, true);

  // 3. A returning login must restore the saved profile, not reset it.
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(loginRes.status, 200);
  const { token, user } = await loginRes.json();
  assert.ok(token);
  assert.equal(user.state, 'Karnataka');
  assert.equal(user.profileCompleted, true);
  assert.equal(user.skills.length, 5);

  const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const recRes = await fetch(`${baseUrl}/api/careers/recommendations`, { headers: h });
  assert.equal(recRes.status, 200);
  const recData = await recRes.json();
  assert.ok(recData.recommendations.length >= 9);

  const rmRes = await fetch(`${baseUrl}/api/careers/roadmaps`, { headers: h });
  assert.equal(rmRes.status, 200);
  const rmData = await rmRes.json();
  assert.equal(rmData.roadmaps.length, 10);

  const gapRes = await fetch(`${baseUrl}/api/careers/skill-gap/ai-engineer`, { headers: h });
  assert.equal(gapRes.status, 200);
  const gapData = await gapRes.json();
  assert.ok(gapData.roadmap.sixMonthPlan.length >= 3);
  assert.ok(gapData.roadmap.oneYearPlan.length >= 4);

  const dnaRes = await fetch(`${baseUrl}/api/user/career-dna`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ answers: { analytical: 88, technical: 90 } }),
  });
  assert.equal(dnaRes.status, 200);

  const resLab = await fetch(`${baseUrl}/api/user/resume/analyze`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      targetRole: 'AI Engineer',
      resumeText: 'Aarav Sharma B.Tech CSE RV College. Skills: Python, PyTorch, SQL, React.js, Docker. Built RAG Assistant reducing latency by 41%.',
    }),
  });
  assert.equal(resLab.status, 200);
  const resLabData = await resLab.json();
  assert.ok(resLabData.resume.atsScore >= 50);
  assert.ok(resLabData.resume.extractedSkills.includes('Python'));

  const astRes = await fetch(`${baseUrl}/api/ai/assistant`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ message: 'Which internship should I apply for?' }),
  });
  assert.equal(astRes.status, 200);
  const astData = await astRes.json();
  assert.ok(astData.reply.length > 20);

  const projRes = await fetch(`${baseUrl}/api/ai/projects/recommend`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ careerGoal: 'Data Scientist', skills: ['Python', 'SQL'], experience: 'Intermediate' }),
  });
  assert.equal(projRes.status, 200);
  const projData = await projRes.json();
  assert.equal(projData.recommendations.length, 3);

  const intRes = await fetch(`${baseUrl}/api/ai/interview/evaluate`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      role: 'Data Scientist',
      category: 'Domain',
      question: 'How do you handle class imbalance in UPI fraud detection?',
      answer: 'Use stratified cross-validation, PR-AUC metric, and cost-sensitive weighting to avoid leakage.',
    }),
  });
  assert.equal(intRes.status, 201);

  const oppRes = await fetch(`${baseUrl}/api/opportunities?category=Internships`, { headers: h });
  assert.equal(oppRes.status, 200);
  const oppData = await oppRes.json();
  assert.ok(oppData.items.length >= 3);

  const analyticsRes = await fetch(`${baseUrl}/api/analytics/center`, { headers: h });
  assert.equal(analyticsRes.status, 200);
  const analyticsData = await analyticsRes.json();
  assert.equal(Object.keys(analyticsData.charts).length, 20);

  // Study time must come from an explicit learner-provided log; other activity
  // events (resume audits, interviews, and project planning) do not invent it.
  const learningLogRes = await fetch(`${baseUrl}/api/user/learning-log`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      topic: 'PyTorch model evaluation',
      skillName: 'PyTorch',
      hours: 2,
      modulesCompleted: 1,
      modulesPlanned: 1,
    }),
  });
  assert.equal(learningLogRes.status, 201);

  const dashRes = await fetch(`${baseUrl}/api/analytics/dashboard`, { headers: h });
  assert.equal(dashRes.status, 200);
  const dashData = await dashRes.json();
  assert.ok(dashData.currentCareerGoal.targetRole);
  assert.ok(dashData.careerReadiness.overall >= 40);
  assert.ok(Array.isArray(dashData.skillGaps));
  assert.ok(dashData.recommendedSkills.length >= 1);
  assert.ok(dashData.recommendedCertifications.length >= 1);
  assert.ok(dashData.trendingOpportunities.length >= 1);
  assert.ok(dashData.upcomingDeadlines.length >= 1);
  assert.ok(dashData.resumeStrength.atsScore >= 40);
  assert.ok(dashData.interviewReadiness.sessionsCompleted >= 1);
  assert.ok(dashData.weeklyInsights.totalHours > 0);

  const cmpRes = await fetch(`${baseUrl}/api/careers/compare?a=ai-engineer&b=data-scientist`);
  assert.equal(cmpRes.status, 200);
  const cmpData = await cmpRes.json();
  assert.ok(cmpData.careerA?.title);
  assert.ok(cmpData.careerB?.title);

  const salRes = await fetch(`${baseUrl}/api/ai/salary-benchmark`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...h },
    body: JSON.stringify({
      role: 'AI Engineer',
      offeredLPA: 10,
      city: 'Bengaluru',
      experience: 'Fresher (0-1 Yr)',
    }),
  });
  assert.equal(salRes.status, 200);
  const salData = await salRes.json();
  assert.ok(salData.percentiles);
  assert.ok(salData.targetLPA > 0);
  assert.ok(salData.estMonthlyInHandINR > 0);
  assert.ok(salData.summary);
  assert.ok(salData.negotiationEmail);
  assert.ok(Array.isArray(salData.tips));

  const covRes = await fetch(`${baseUrl}/api/ai/cover-letter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...h },
    body: JSON.stringify({
      company: 'Razorpay',
      role: 'Software Engineer',
    }),
  });
  assert.equal(covRes.status, 200);
  const covData = await covRes.json();
  assert.ok(covData.coverLetter);
  assert.ok(covData.linkedinNote);

  const galaxyRes = await fetch(`${baseUrl}/api/careers/galaxy`, { headers: h });
  assert.equal(galaxyRes.status, 200);
  const galaxyData = await galaxyRes.json();
  assert.ok(galaxyData.careers.length >= 6);
  assert.ok(galaxyData.skills.length >= 6);

  const forecastRes = await fetch(`${baseUrl}/api/careers/demand-forecast`);
  assert.equal(forecastRes.status, 200);
  const forecastData = await forecastRes.json();
  assert.equal(forecastData.trajectories.length, 5);

  const twinRes = await fetch(`${baseUrl}/api/ai/career-twin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...h },
    body: JSON.stringify({ extraSkills: ['Kubernetes', 'System Design'], addedCerts: 1, atsBoost: 10, targetMonths: 6 }),
  });
  assert.equal(twinRes.status, 200);
  const twinData = await twinRes.json();
  assert.ok(twinData.futureState.readiness >= twinData.currentState.readiness);

  const explorerRes = await fetch(`${baseUrl}/api/ai/salary-explorer?role=AI+Engineer&city=Bengaluru`, { headers: h });
  assert.equal(explorerRes.status, 200);
  const explorerData = await explorerRes.json();
  if (explorerData.live) {
    assert.ok(explorerData.bands.p50 > 0);
    assert.ok(explorerData.experienceBands.length >= 1);
  } else {
    // The free live feed can be unreachable; the API must report that instead of inventing numbers.
    assert.ok(explorerData.error);
  }

  const missionsRes = await fetch(`${baseUrl}/api/user/missions-badges`, { headers: h });
  assert.equal(missionsRes.status, 200);
  const missionsData = await missionsRes.json();
  assert.ok(missionsData.missions.length >= 4);
  assert.ok(missionsData.badges.length >= 6);

  const completeMissionRes = await fetch(`${baseUrl}/api/user/missions/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...h },
    body: JSON.stringify({ missionId: 'dna-calibration', title: 'Verified AI Skill' }),
  });
  assert.equal(completeMissionRes.status, 200);

  const commPostRes = await fetch(`${baseUrl}/api/community`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...h },
    body: JSON.stringify({
      title: 'Indic RAG Telemetry Explorer',
      category: 'AI Build',
      summary: 'Built full-stack React + MongoDB RAG explorer with sub-200ms responses.',
      techStack: ['React', 'MongoDB', 'Gemini API'],
    }),
  });
  assert.equal(commPostRes.status, 201);
  const commCreated = await commPostRes.json();

  const upvoteRes = await fetch(`${baseUrl}/api/community/${commCreated.post._id}/upvote`, {
    method: 'POST',
    headers: h,
  });
  assert.equal(upvoteRes.status, 200);
});

test('Admin overview returns counts across all collections', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  const ovRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(ovRes.status, 200);
  const ovData = await ovRes.json();
  assert.ok(ovData.counts.roadmaps === 10);
  assert.ok(ovData.counts.jobs >= 5);
  assert.ok(ovData.counts.internships >= 4);
});
