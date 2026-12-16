import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles, ArrowRight, Compass, Dna, Bot, FileText, Mic, BarChart3,
  TrendingUp, Briefcase, CheckCircle2, ChevronDown, Sun, Moon, Star, ShieldCheck,
  Orbit, Cpu, Target, Users, IndianRupee, ArrowUpRight, Zap, Play
} from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useAppStore } from '@/store/useAppStore';

const FAQS = [
  {
    q: 'What makes TalentTrail India tailored for Indian students and freshers?',
    a: 'All salary benchmarks are calibrated in ₹ LPA across Bengaluru, Hyderabad, Pune, Chennai, Mumbai, and Delhi NCR, integrating NCS, AICTE, Skill India, NSDC, Internshala, Naukri, LinkedIn India, NPTEL, SWAYAM, and NSP scholarships.',
  },
  {
    q: 'Are the analytics and charts calculated from real stored records?',
    a: 'Yes. Every graph in the 20-Chart Analytics Center is generated dynamically from your real MongoDB collections: LearningProgress, Resumes, InterviewReports, Applications, Certificates, and Projects.',
  },
  {
    q: 'How does Resume Lab extract and evaluate my resume?',
    a: 'Upload a PDF or paste text—our backend parses skills, education, projects, and experience, computes an ATS score against Indian industry keywords, saves audit history, and lets you export an improved PDF.',
  },
  {
    q: 'Is TalentTrail India free for engineering and degree students?',
    a: 'Yes, students can create a free account, run Career DNA analysis, explore 10 structured career roadmaps, practice Technical/HR/Domain mock interviews, and track applications.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    role: 'AI Engineer • Bengaluru (₹14.5 LPA)',
    college: 'COEP Technological University, Pune',
    quote: 'The Skill Gap Analyzer paired my NPTEL Deep Learning credits with a RAG project roadmap. My ATS score rose from 64 to 89 and I cleared my Bengaluru GCC loop.',
    tint: 'bg-[#C6F35A]',
    icon: Bot,
    tape: 'ATS 64 → 89',
  },
  {
    name: 'Karthik Nair',
    role: 'Software Engineer • Hyderabad (₹12 LPA)',
    college: 'NIT Calicut',
    quote: 'Having Internshala, AICTE internships, and Naukri roles filtered by my exact branch and skills saved weeks of manual searching.',
    tint: 'bg-[#5CC8FF]',
    icon: Briefcase,
    tape: '3 offers tracked',
  },
  {
    name: 'Priya Subramanian',
    role: 'Data Analyst • Chennai (₹8.5 LPA)',
    college: 'Anna University',
    quote: 'The 20-chart Analytics Center kept my SQL and Power BI preparation honest—every study hour and mock interview score showed real progress.',
    tint: 'bg-[#FF5EA8]',
    icon: BarChart3,
    tape: '20 live charts',
  },
];

const TICKER = [
  'Career DNA diagnostics',
  '3D Career Galaxy',
  '₹ LPA benchmarks',
  'ATS Resume Lab',
  'Mock interviews',
  'Skill-gap roadmaps',
  'Real MongoDB analytics',
  'NPTEL · SWAYAM aligned',
  'Opportunity Hub',
  'Community wins',
];

const STEPS = [
  {
    n: '01',
    title: 'Find your fit',
    body: 'Run Career DNA and the 3D Galaxy to see which Indian roles match your skills and interests.',
    bg: 'bg-[#FFCB3D]',
    note: 'takes 2 minutes',
    icon: Dna,
  },
  {
    n: '02',
    title: 'Close the gap',
    body: 'Get a skill roadmap, ATS resume score and mock interview drills built around real job data.',
    bg: 'bg-[#FF5EA8]',
    note: 'step by step',
    icon: Target,
  },
  {
    n: '03',
    title: 'Get hired',
    body: 'Match with internships and fresher roles, track every application, and walk in ready.',
    bg: 'bg-[#5CC8FF]',
    note: 'offer in hand',
    icon: Briefcase,
  },
];

const FEATURES = [
  { icon: Dna, title: 'AI Career DNA Analysis', desc: 'Evaluates your skills, strengths, interests, and preferences with compatibility radar & indicators.', to: '/career-dna', bg: 'bg-[#6C47FF] text-white', chip: 'bg-[#C6F35A] text-[#1B1433]' },
  { icon: Orbit, title: '3D Career Galaxy', desc: 'Explore career orbits, live skill match constellations, and salary gravity in interactive 3D WebGL.', to: '/galaxy', bg: 'bg-[#FFCB3D]', chip: 'bg-white' },
  { icon: Cpu, title: 'AI Career Twin Simulator', desc: 'Toggle hypothetical skills and certifications to simulate 3–12 month readiness and ₹ LPA uplift.', to: '/career-twin', bg: 'bg-[#C6F35A]', chip: 'bg-white' },
  { icon: Compass, title: 'Careers, Job Match & Demand', desc: 'Average ₹ LPA benchmarks, job match scores, and 2026–2030 hiring demand predictions across India.', to: '/careers', bg: 'bg-white', chip: 'bg-[#FFCB3D]' },
  { icon: FileText, title: 'Resume Scanner & ATS PDF', desc: 'Extracts skills, projects & education, scores ATS fit, and exports an improved recruiter-ready PDF.', to: '/resume-lab', bg: 'bg-[#5CC8FF]', chip: 'bg-white' },
  { icon: IndianRupee, title: 'India Salary Explorer', desc: 'Explore P25–P90 ₹ LPA curves across cities, experience bands, company tiers, plus negotiation scripts.', to: '/tools', bg: 'bg-white', chip: 'bg-[#FF5EA8]' },
  { icon: Mic, title: 'Mock Interview Simulator', desc: 'Technical, HR, and domain mock interviews with persistent score reports and ideal answer synthesis.', to: '/interviews', bg: 'bg-[#FF5EA8]', chip: 'bg-white' },
  { icon: Target, title: 'Daily Missions & Badges', desc: 'Focused daily growth tasks and milestone badges tied directly to your MongoDB learning streak.', to: '/missions', bg: 'bg-[#5BE3B0]', chip: 'bg-white' },
  { icon: Users, title: 'Community Showcase', desc: 'Discover SIH builds, NPTEL notes, placement wins, and upvote student projects across India.', to: '/community', bg: 'bg-[#FF7B47]', chip: 'bg-white' },
];

const TRACKS = [
  {
    id: 'ai',
    label: 'AI Engineer',
    salary: '₹8 – ₹28 LPA',
    demand: 96,
    city: 'Bengaluru / Hyderabad',
    skills: ['Python', 'PyTorch', 'RAG', 'MLOps'],
    color: '#6C47FF',
  },
  {
    id: 'data',
    label: 'Data Scientist',
    salary: '₹6.5 – ₹24 LPA',
    demand: 91,
    city: 'Bengaluru / Gurugram',
    skills: ['SQL', 'pandas', 'Statistics', 'Power BI'],
    color: '#FF5EA8',
  },
  {
    id: 'sde',
    label: 'Software Engineer',
    salary: '₹5 – ₹24 LPA',
    demand: 95,
    city: 'Bengaluru / Pune / Noida',
    skills: ['DSA', 'React', 'Node.js', 'System Design'],
    color: '#FFCB3D',
  },
  {
    id: 'analyst',
    label: 'Data Analyst',
    salary: '₹4 – ₹14 LPA',
    demand: 88,
    city: 'Chennai / Mumbai / Pune',
    skills: ['Excel', 'SQL', 'Tableau', 'Python'],
    color: '#5BE3B0',
  },
];

const reveal = {
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, theme, toggleTheme } = useAppStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [track, setTrack] = useState(TRACKS[0]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden font-sans text-[#1B1433]">
      {/* Floating pill nav */}
      <nav className="fixed left-1/2 top-3.5 z-50 flex w-[min(1240px,calc(100%-20px))] -translate-x-1/2 items-center justify-between gap-3 rounded-full border-[2.5px] border-[#1B1433] bg-white py-2 pl-4 pr-2 shadow-[5px_5px_0_#1B1433]">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 -rotate-6 items-center justify-center rounded-[11px] border-[2.5px] border-[#1B1433] bg-[#FFCB3D] shadow-[2px_2px_0_#1B1433]">
            <Sparkles className="h-4.5 w-4.5 h-[18px] w-[18px]" />
          </div>
          <span className="font-display text-[22px] font-extrabold leading-none tracking-[-0.045em]">TalentTrail</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          <a href="#how" className="rounded-full px-4 py-2 text-[15px] font-semibold text-[#1B1433] transition hover:bg-[#FFF4E4]">How it works</a>
          <a href="#features" className="rounded-full px-4 py-2 text-[15px] font-semibold text-[#1B1433] transition hover:bg-[#FFF4E4]">Platform</a>
          <a href="#tracks" className="rounded-full px-4 py-2 text-[15px] font-semibold text-[#1B1433] transition hover:bg-[#FFF4E4]">Tracks</a>
          <Link to="/galaxy" className="rounded-full px-4 py-2 text-[15px] font-semibold text-[#1B1433] transition hover:bg-[#FFF4E4]">3D Galaxy</Link>
          <a href="#faq" className="rounded-full px-4 py-2 text-[15px] font-semibold text-[#1B1433] transition hover:bg-[#FFF4E4]">FAQ</a>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1B1433] bg-[#C6F35A] shadow-[3px_3px_0_#1B1433] transition hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <MagneticButton size="sm" onClick={() => navigate('/dashboard')}>
              Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>
          ) : (
            <>
              <button
                onClick={() => navigate('/auth')}
                className="hidden rounded-full px-4 py-2 text-[15px] font-bold transition hover:bg-[#FFF4E4] sm:block cursor-pointer"
              >
                Sign in
              </button>
              <MagneticButton size="sm" onClick={() => navigate('/auth?mode=register')}>
                Start free <ArrowRight className="h-3.5 w-3.5" />
              </MagneticButton>
            </>
          )}
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden pb-16 pt-32 sm:pt-36">
        <div
          className="absolute inset-x-0 top-0 -z-10 h-[78%]"
          style={{ background: 'linear-gradient(180deg, #7DD3FF 0%, #B8E8FF 46%, #FFEFD9 88%, #FFF4E4 100%)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[78%] opacity-60"
          style={{
            backgroundImage: 'radial-gradient(rgba(27,20,51,0.18) 1.2px, transparent 1.2px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-12 px-5 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2.5 rounded-full border-[2.5px] border-[#1B1433] bg-white px-4 py-2 text-sm font-bold shadow-[3px_3px_0_#1B1433]">
              <i className="h-2.5 w-2.5 animate-pulse-glow rounded-full border-2 border-[#1B1433] bg-[#5BE3B0]" />
              Free for Indian students &amp; freshers
            </span>

            <h1 className="mt-6 font-display text-[46px] font-extrabold leading-[0.95] tracking-[-0.045em] sm:text-[68px] lg:text-[88px]">
              Your career,
              <br />
              minus the
              <br />
              <span className="hl hl-pink">guesswork.</span>
            </h1>

            <p className="mt-6 max-w-xl text-[17px] font-medium leading-relaxed text-[#1B1433]/80 sm:text-[19px]">
              TalentTrail turns your skills into a clear route: Career DNA diagnostics,
              ₹ LPA salary intelligence, skill-gap roadmaps, ATS resume checks, mock interviews
              and live internships — in one loud, friendly workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <MagneticButton size="lg" onClick={() => navigate(user ? '/dashboard' : '/auth')}>
                Start Journey <ArrowRight className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              </MagneticButton>
              <MagneticButton variant="secondary" size="lg" onClick={() => navigate('/galaxy')}>
                <Orbit className="h-[18px] w-[18px] text-[#6C47FF]" /> 3D Career Galaxy
              </MagneticButton>
              <MagneticButton variant="ghost" size="lg" onClick={() => navigate('/careers')}>
                <Play className="h-4 w-4" /> Explore Careers
              </MagneticButton>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] font-semibold tracking-[0.02em] text-[#4A4363]">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#1B1433]" /> Real MongoDB analytics</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#1B1433]" /> Naukri, Internshala &amp; AICTE</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#1B1433]" /> NPTEL &amp; SWAYAM aligned</span>
            </div>
          </motion.div>

          {/* Hero sticker stack */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: 3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.55, delay: 0.1, type: 'spring', bounce: 0.4 }}
            className="relative lg:col-span-5"
          >
            <div className="relative mx-auto max-w-[420px] lg:mr-0">
              <div className="rotate-[-2deg] rounded-[26px] border-[2.5px] border-[#1B1433] bg-[#FFFBF4] shadow-[8px_8px_0_#1B1433]">
                <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-[#1B1433] px-5 py-4">
                  <span className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em]">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-[#1B1433] bg-[#FF5EA8]" />
                    Live India market
                  </span>
                  <span className="rounded-full border-2 border-[#1B1433] bg-[#C6F35A] px-2.5 py-1 font-mono text-[10px] font-bold shadow-[2px_2px_0_#1B1433]">
                    2026–27
                  </span>
                </div>

                <div className="px-5 py-2">
                  {[
                    { role: 'AI Engineer', salary: '₹8–28 LPA', demand: 96, bg: '#FFCB3D' },
                    { role: 'Data Scientist', salary: '₹6.5–24 LPA', demand: 91, bg: '#FF5EA8' },
                    { role: 'Software Engineer', salary: '₹5–24 LPA', demand: 95, bg: '#5CC8FF' },
                  ].map((item, i) => (
                    <div key={item.role} className={`py-4 ${i < 2 ? 'border-b-2 border-dashed border-[#1B1433]/25' : ''}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-display text-[19px] font-extrabold tracking-[-0.03em]">{item.role}</span>
                        <span className="font-mono text-[12px] font-bold text-[#4B2BD6]">{item.salary}</span>
                      </div>
                      <div className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#1B1433] bg-white">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.demand}%` }}
                          transition={{ duration: 0.9, delay: 0.35 + i * 0.15 }}
                          className="h-full rounded-full border-r-2 border-[#1B1433]"
                          style={{ background: item.bg }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t-[2.5px] border-[#1B1433] px-5 py-3 font-mono text-[10px] font-semibold text-[#4A4363]">
                  <span>NCS · AICTE · Naukri</span>
                  <span className="font-bold text-[#1B1433]">Demand /100</span>
                </div>
              </div>

              {/* Floating stickers */}
              <div className="absolute -left-4 -top-7 rotate-[-8deg] rounded-[18px] border-[2.5px] border-[#1B1433] bg-[#C6F35A] px-4 py-2.5 shadow-[4px_4px_0_#1B1433] animate-float">
                <div className="flex items-center gap-2 font-display text-[15px] font-extrabold">
                  <Zap className="h-4 w-4" /> 96% match
                </div>
                <div className="font-hand text-[17px] leading-none text-[#1B1433]/75">you + AI Engineer</div>
              </div>
              <div className="absolute -bottom-8 -right-2 rotate-[6deg] rounded-[18px] border-[2.5px] border-[#1B1433] bg-[#FF5EA8] px-4 py-3 shadow-[4px_4px_0_#1B1433] animate-float [animation-delay:-2.5s]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">ATS score</div>
                <div className="font-display text-[26px] font-extrabold leading-none">89 / 100</div>
                <div className="font-hand text-[18px] leading-none">recruiter ready!</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Ticker */}
        <div className="relative mt-20 -rotate-[1.2deg] border-y-[2.5px] border-[#1B1433] bg-[#1B1433] py-4">
          <div className="marquee-track gap-0">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center">
                {TICKER.map((t, i) => (
                  <span key={`${dup}-${t}`} className="flex items-center gap-5 whitespace-nowrap px-5 font-display text-[19px] font-extrabold tracking-[-0.02em] sm:text-[24px]">
                    <span className={i % 3 === 0 ? 'text-[#FFCB3D]' : i % 3 === 1 ? 'text-white' : 'text-[#FF5EA8]'}>{t}</span>
                    <span className="text-[#C6F35A]">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative mx-auto max-w-[1240px] px-5 py-16 lg:py-24">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="eyebrow"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-[3px] border-2 border-[#1B1433] bg-[#FF5EA8]" />01 — How it works</div>
            <h2 className="mt-4 max-w-2xl font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[58px]">
              From unsure to <span className="hl hl-lime">offer letter</span> in three moves.
            </h2>
          </div>
          <p className="max-w-xs text-[15px] font-medium leading-relaxed text-[#4A4363]">
            No fluff. Every step is backed by real salary and hiring data for India.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              {...reveal}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className={`pop-card relative rounded-[26px] border-[2.5px] border-[#1B1433] ${s.bg} p-6 pt-8 shadow-[6px_6px_0_#1B1433] ${i === 1 ? 'md:-translate-y-4 md:rotate-[1deg]' : i === 0 ? 'md:-rotate-[1deg]' : ''}`}
            >
              <div className="absolute -top-5 left-6 flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-[#1B1433] bg-white font-mono text-[15px] font-bold shadow-[3px_3px_0_#1B1433]">
                {s.n}
              </div>
              <s.icon className="h-9 w-9 stroke-[2.2]" />
              <h3 className="mt-5 font-display text-[30px] font-extrabold leading-none tracking-[-0.04em]">{s.title}</h3>
              <p className="mt-3 text-[15px] font-medium leading-relaxed text-[#1B1433]/85">{s.body}</p>
              <div className="mt-5 flex items-center justify-between">
                <span className="font-hand text-[24px] leading-none">{s.note}</span>
                <ArrowRight className="h-5 w-5" />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TRACK PICKER */}
      <section id="tracks" className="relative border-y-[2.5px] border-[#1B1433] bg-[#FFFBF4] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-5">
          <div className="max-w-2xl">
            <div className="eyebrow"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-[3px] border-2 border-[#1B1433] bg-[#5CC8FF]" />02 — Pick a track</div>
            <h2 className="mt-4 font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[56px]">
              Tap a role. See the <span className="hl hl-sun">real numbers.</span>
            </h2>
          </div>

          <div className="mt-8 flex flex-wrap gap-2.5">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTrack(t)}
                className={`rounded-full border-[2.5px] border-[#1B1433] px-5 py-2.5 text-[15px] font-bold transition-all cursor-pointer ${
                  track.id === t.id
                    ? 'bg-[#1B1433] text-white shadow-[4px_4px_0_#FF5EA8] -translate-y-0.5'
                    : 'bg-white text-[#1B1433] shadow-[3px_3px_0_#1B1433] hover:-translate-y-0.5 hover:bg-[#FFCB3D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <motion.div
            key={track.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-8 grid grid-cols-1 gap-7 lg:grid-cols-12"
          >
            <div className="relative overflow-hidden rounded-[26px] border-[2.5px] border-[#1B1433] bg-[#1B1433] p-7 text-white shadow-[7px_7px_0_#FF5EA8] lg:col-span-7 lg:p-9">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#C6F35A]">Your track</div>
              <div className="mt-2 font-display text-[42px] font-extrabold leading-none tracking-[-0.045em] sm:text-[58px]">{track.label}</div>
              <div className="mt-3 font-hand text-[28px] leading-none text-[#FFCB3D]">in {track.city}</div>
              <div className="mt-8 grid grid-cols-2 gap-5">
                <div className="rounded-[18px] border-2 border-white/25 bg-white/10 p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white/70">Fresher salary</div>
                  <div className="mt-1.5 font-display text-[28px] font-extrabold leading-none sm:text-[34px]">{track.salary}</div>
                </div>
                <div className="rounded-[18px] border-2 border-[#C6F35A] bg-[#C6F35A] p-4 text-[#1B1433]">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">Hiring demand</div>
                  <div className="mt-1.5 font-display text-[28px] font-extrabold leading-none sm:text-[34px]">{track.demand}/100</div>
                </div>
              </div>
              <div className="mt-7 h-4 w-full overflow-hidden rounded-full border-2 border-white/40 bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${track.demand}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ background: '#FFCB3D' }}
                />
              </div>
            </div>

            <div
              className="rounded-[26px] border-[2.5px] border-[#1B1433] p-7 shadow-[7px_7px_0_#1B1433] lg:col-span-5"
              style={{ background: track.color === '#6C47FF' ? '#FFCB3D' : track.color === '#FFCB3D' ? '#C6F35A' : track.color }}
            >
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">Skills that get you hired</div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {track.skills.map((s) => (
                  <span key={s} className="rounded-full border-[2.5px] border-[#1B1433] bg-white px-4 py-1.5 font-display text-[17px] font-bold shadow-[3px_3px_0_#1B1433]">
                    {s}
                  </span>
                ))}
              </div>
              <p className="mt-7 text-[15px] font-medium leading-relaxed text-[#1B1433]/85">
                Get a personal gap map for this role, then practice with mock interviews and a recruiter-ready resume.
              </p>
              <MagneticButton
                variant="secondary"
                className="mt-6"
                onClick={() => navigate(user ? '/careers' : '/auth')}
              >
                Open this track <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="mx-auto max-w-[1240px] px-5 py-16 lg:py-24">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="eyebrow"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-[3px] border-2 border-[#1B1433] bg-[#C6F35A]" />03 — The platform</div>
            <h2 className="mt-4 max-w-2xl font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[58px]">
              Nine tools. One <span className="hl hl-sky">goal:</span> get you hired.
            </h2>
          </div>
          <p className="max-w-xs text-[15px] font-medium leading-relaxed text-[#4A4363]">
            Every tool is wired to real data, so you always know what to do next.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.button
              key={f.title}
              {...reveal}
              transition={{ duration: 0.4, delay: (i % 3) * 0.07 }}
              onClick={() => navigate(f.to)}
              className={`pop-card group relative rounded-[26px] border-[2.5px] border-[#1B1433] p-6 text-left shadow-[6px_6px_0_#1B1433] cursor-pointer ${f.bg}`}
            >
              <div className="flex items-start justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-[14px] border-[2.5px] border-[#1B1433] text-[#1B1433] shadow-[3px_3px_0_#1B1433] ${f.chip}`}>
                  <f.icon className="h-6 w-6" />
                </div>
                <span className="font-mono text-[11px] font-bold opacity-60">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="mt-6 font-display text-[24px] font-extrabold leading-[1.05] tracking-[-0.035em]">{f.title}</h3>
              <p className="mt-2.5 text-[14px] font-medium leading-relaxed opacity-80">{f.desc}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border-2 border-[#1B1433] bg-white px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#1B1433] opacity-0 transition-all group-hover:opacity-100">
                Open <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* STATS BAND */}
      <section className="border-y-[2.5px] border-[#1B1433] bg-[#1B1433] text-white">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 lg:grid-cols-4">
          {[
            { val: '45,000+', label: 'Students & freshers guided', c: 'text-[#FFCB3D]' },
            { val: '10', label: 'Structured India career roadmaps', c: 'text-[#C6F35A]' },
            { val: '20', label: 'Live analytics visualizations', c: 'text-[#FF5EA8]' },
            { val: '12+', label: 'Verified Indian ecosystem sources', c: 'text-[#5CC8FF]' },
          ].map((s, i) => (
            <div key={s.label} className={`px-6 py-8 ${i % 2 === 0 ? 'border-r-2 border-white/15' : ''} ${i < 2 ? 'border-b-2 border-white/15 lg:border-b-0' : ''} ${i === 1 ? 'lg:border-r-2 lg:border-white/15' : ''} ${i === 2 ? 'lg:border-r-2 lg:border-white/15' : ''}`}>
              <div className={`font-display text-[46px] font-extrabold leading-none tracking-[-0.04em] sm:text-[58px] ${s.c}`}>{s.val}</div>
              <div className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* INSIGHTS BAND */}
      <section className="mx-auto max-w-[1240px] px-5 py-16 lg:py-20">
        <motion.div
          {...reveal}
          transition={{ duration: 0.5 }}
          className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[30px] border-[2.5px] border-[#1B1433] bg-[#6C47FF] p-8 text-white shadow-[8px_8px_0_#1B1433] sm:p-12 lg:grid-cols-[1.2fr_1fr]"
        >
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full border-[2.5px] border-[#1B1433] bg-[#FFCB3D]"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-24 h-52 w-52 rounded-full border-[2.5px] border-[#1B1433] bg-[#FF5EA8]"
          />
          <div className="relative">
            <div className="font-mono text-[12px] font-bold uppercase tracking-[0.14em] text-[#C6F35A]">04 — India career insights</div>
            <h2 className="mt-3 max-w-xl font-display text-[36px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-[52px]">
              State-wise hiring &amp; salary trends across India.
            </h2>
            <p className="mt-4 max-w-lg text-[15px] font-medium leading-relaxed text-white/85">
              Explore hiring hubs in Karnataka, Maharashtra, Telangana, Delhi NCR, Tamil Nadu and Gujarat —
              plus NSP &amp; AICTE scholarships.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3.5 lg:justify-end">
            <MagneticButton variant="accent" onClick={() => navigate('/insights')}>
              <TrendingUp className="h-4 w-4" /> Explore Insights
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => navigate('/opportunities')}>
              <Briefcase className="h-4 w-4" /> Opportunities
            </MagneticButton>
          </div>
        </motion.div>
      </section>

      {/* TESTIMONIALS */}
      <section id="stories" className="mx-auto max-w-[1240px] px-5 pb-16 lg:pb-24">
        <div className="mb-10">
          <div className="eyebrow"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-[3px] border-2 border-[#1B1433] bg-[#FF7B47]" />05 — Student stories</div>
          <h2 className="mt-4 font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[56px]">
            Hired across <span className="hl hl-mint">Indian campuses.</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <motion.figure
              key={t.name}
              {...reveal}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className={`pop-card relative flex flex-col justify-between rounded-[26px] border-[2.5px] border-[#1B1433] bg-[#FFFBF4] p-6 pt-8 shadow-[6px_6px_0_#1B1433] ${i === 1 ? 'md:translate-y-5 md:rotate-[1deg]' : 'md:-rotate-[1deg]'}`}
            >
              <div className={`absolute -top-4 left-1/2 -translate-x-1/2 rotate-[-3deg] rounded-full border-[2.5px] border-[#1B1433] ${t.tint} px-4 py-1 font-mono text-[11px] font-bold shadow-[2px_2px_0_#1B1433]`}>
                {t.tape}
              </div>
              <div>
                <div className="flex gap-1 text-[#FF9F1C]">
                  {Array.from({ length: 5 }).map((_, n) => <Star key={n} className="h-4 w-4 fill-[#FFCB3D] stroke-[#1B1433] stroke-[1.8]" />)}
                </div>
                <blockquote className="mt-3 font-display text-[19px] font-semibold leading-[1.28] tracking-[-0.02em]">
                  “{t.quote}”
                </blockquote>
              </div>
              <figcaption className="mt-6 flex items-center gap-3 border-t-2 border-dashed border-[#1B1433]/25 pt-4">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#1B1433] ${t.tint} shadow-[2px_2px_0_#1B1433]`}>
                  <t.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-[16px] font-extrabold leading-tight">{t.name}</div>
                  <div className="font-mono text-[10px] font-bold text-[#4B2BD6]">{t.role}</div>
                  <div className="text-[12px] font-medium text-[#6E6787]">{t.college}</div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-[900px] px-5 pb-20">
        <div className="mb-8 text-center">
          <div className="eyebrow justify-center"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-[3px] border-2 border-[#1B1433] bg-[#FFCB3D]" />06 — FAQ</div>
          <h2 className="mt-4 font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[54px]">
            Questions, <span className="hl hl-lime">answered.</span>
          </h2>
        </div>
        <div className="space-y-4">
          {FAQS.map((f, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={f.q}
                className={`overflow-hidden rounded-[20px] border-[2.5px] border-[#1B1433] transition-all ${open ? 'bg-[#FFFBF4] shadow-[6px_6px_0_#1B1433]' : 'bg-white shadow-[3px_3px_0_#1B1433]'}`}
              >
                <button
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer sm:px-6"
                >
                  <span className="flex items-baseline gap-3.5">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1B1433] font-mono text-[11px] font-bold ${open ? 'bg-[#FFCB3D]' : 'bg-[#FFF4E4]'}`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-[18px] font-bold leading-snug tracking-[-0.02em] sm:text-[20px]">{f.q}</span>
                  </span>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#1B1433] transition-transform ${open ? 'rotate-180 bg-[#6C47FF] text-white' : 'bg-[#C6F35A]'}`}>
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>
                {open && (
                  <p className="px-5 pb-5 pl-[68px] text-[15px] font-medium leading-relaxed text-[#4A4363] sm:px-6 sm:pl-[76px]">{f.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-[1240px] px-5 pb-20">
        <motion.div
          {...reveal}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-[32px] border-[2.5px] border-[#1B1433] bg-[#FFCB3D] px-6 py-12 text-center shadow-[8px_8px_0_#1B1433] sm:px-12 sm:py-16"
        >
          <div className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rotate-12 rounded-[28px] border-[2.5px] border-[#1B1433] bg-[#FF5EA8]" />
          <div className="pointer-events-none absolute -bottom-14 -right-10 h-44 w-44 rounded-full border-[2.5px] border-[#1B1433] bg-[#5CC8FF]" />
          <div className="relative">
            <div className="mx-auto mb-4 inline-flex -rotate-3 items-center gap-2 rounded-full border-[2.5px] border-[#1B1433] bg-white px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] shadow-[3px_3px_0_#1B1433]">
              <ShieldCheck className="h-4 w-4" /> 100% free for students
            </div>
            <h2 className="font-display text-[42px] font-extrabold leading-[0.92] tracking-[-0.05em] sm:text-[72px]">
              Ready to trail
              <br />
              your way to a job?
            </h2>
            <p className="mx-auto mt-4 max-w-md font-hand text-[26px] leading-tight text-[#1B1433]/80 sm:text-[30px]">
              no paywall, no card — just open and go.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <MagneticButton size="lg" onClick={() => navigate(user ? '/dashboard' : '/auth?mode=register')}>
                Create free account <ArrowRight className="h-[18px] w-[18px]" />
              </MagneticButton>
              <MagneticButton variant="secondary" size="lg" onClick={() => navigate('/dashboard')}>
                <Users className="h-[18px] w-[18px]" /> Open dashboard
              </MagneticButton>
            </div>
          </div>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="border-t-[2.5px] border-[#1B1433] bg-[#1B1433] text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-7 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 -rotate-6 items-center justify-center rounded-[12px] border-2 border-white bg-[#FFCB3D] shadow-[3px_3px_0_#fff]">
              <Sparkles className="h-5 w-5 text-[#1B1433]" />
            </div>
            <div>
              <div className="font-display text-[22px] font-extrabold leading-none tracking-[-0.04em]">TalentTrail</div>
              <div className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">Career intelligence for Indian students</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white/80">
            <Link to="/careers" className="hover:text-[#FFCB3D]">Careers</Link>
            <Link to="/roadmaps" className="hover:text-[#FFCB3D]">Roadmaps</Link>
            <Link to="/opportunities" className="hover:text-[#FFCB3D]">Opportunities</Link>
            <Link to="/insights" className="hover:text-[#FFCB3D]">Insights</Link>
            <Link to="/auth" className="hover:text-[#FFCB3D]">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
