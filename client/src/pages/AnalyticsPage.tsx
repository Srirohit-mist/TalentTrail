import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar,
  ComposedChart, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  PieChart, Pie, Cell, Treemap, RadialBarChart, RadialBar,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { BadgePill, CircularRing } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';
import { useAppStore } from '@/store/useAppStore';

const COLORS = ['#FF5EA8', '#FFCB3D', '#FF7B47', '#1FA97A', '#E08A00', '#FFCB3D'];

export const AnalyticsPage: React.FC = () => {
  const ct = useChartTheme();
  const user = useAppStore((s) => s.user);
  const { data, isLoading } = useQuery({
    queryKey: ['analytics-center', user?._id],
    queryFn: async () => (await api.get('/analytics/center')).data,
    enabled: Boolean(user),
  });

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="glass-card h-64 rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  const s = data.summary;
  const c = data.charts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <BadgePill tone="cyan"><BarChart3 className="h-3.5 w-3.5" /> Real MongoDB Telemetry</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">20-Chart Analytics Center</h1>
          <p className="text-sm text-slate-400">
            Every visualization is dynamically computed from your stored MongoDB collections: LearningProgress, Resumes, InterviewReports, Applications & Careers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BadgePill tone="violet">{s.totalHours} Study Hrs</BadgePill>
          <BadgePill tone="emerald">{s.applicationsCount} Applications</BadgePill>
          <BadgePill tone="pink">{s.projectsCount} Projects</BadgePill>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Career Readiness Gauge */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">1. Career Readiness Gauge</h2>
          <div className="flex items-center justify-around h-56">
            <CircularRing value={s.careerReadiness} size={140} strokeWidth={11} label="Overall Readiness" color="#1FA97A" />
            <div className="h-52 w-52">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart innerRadius="55%" outerRadius="100%" data={[{ name: 'Readiness', value: s.careerReadiness, fill: '#FF5EA8' }]} startAngle={180} endAngle={0}>
                  <RadialBar dataKey="value" cornerRadius={10} />
                  <Tooltip contentStyle={ct.tooltipStyle} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
          </div>
          {(!s.readinessBasis || s.readinessBasis.length === 0) && (
            <p className="text-[11px] leading-relaxed text-slate-400">
              Not measured yet. This gauge is the weighted average of your saved skill levels, resume ATS score, mock-interview scores and Career DNA. Add any of those and it is recalculated — no baseline is assumed.
            </p>
          )}
        </GlassCard>

        {/* 2. Skill Growth Line Chart */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">2. Skill Growth Line Chart</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={c.skillGrowthLine}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="date" stroke={ct.axisStroke} fontSize={10} />
                <YAxis domain={[40, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Line type="monotone" dataKey="skillScore" stroke="#FFCB3D" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 3. Learning Heatmap */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">3. Learning Heatmap (By Weekday)</h2>
          <div className="grid grid-cols-7 gap-2 py-6">
            {c.learningHeatmap.map((d: { day: string; hours: number; sessions: number }) => {
              const intensity = Math.min(1, d.hours / 8);
              return (
                <div
                  key={d.day}
                  className="rounded-xl border border-white/10 p-3 text-center"
                  style={{ backgroundColor: `rgba(255, 94, 168, ${0.12 + intensity * 0.72})` }}
                >
                  <div className="text-xs font-semibold">{d.day}</div>
                  <div className="font-mono text-sm font-bold text-[#4B2BD6] mt-1">{d.hours}h</div>
                  <div className="text-[10px] text-slate-300">{d.sessions} logs</div>
                </div>
              );
            })}
          </div>
        </GlassCard>

        {/* 4. Weekly Learning Graph */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">4. Weekly Learning Graph (Hours)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.weeklyLearning}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="week" stroke={ct.axisStroke} fontSize={10} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Bar dataKey="hours" fill="#FF5EA8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 5. Monthly Learning Graph */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">5. Monthly Learning Graph</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={c.monthlyLearning}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="month" stroke={ct.axisStroke} fontSize={11} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Area type="monotone" dataKey="hours" stroke="#FF7B47" fill="#FF7B47" fillOpacity={0.28} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 6. Resume Improvement Trend */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">6. Resume Improvement Trend (ATS Score)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={c.resumeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="version" stroke={ct.axisStroke} fontSize={11} />
                <YAxis domain={[40, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Line type="monotone" dataKey="atsScore" stroke="#1FA97A" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 7. Interview Performance Trend */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">7. Interview Performance Trend</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={c.interviewTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="session" stroke={ct.axisStroke} fontSize={10} />
                <YAxis domain={[40, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Area type="monotone" dataKey="overall" stroke="#FFCB3D" fill="#FFCB3D" fillOpacity={0.25} />
                <Area type="monotone" dataKey="technical" stroke="#FF5EA8" fill="#FF5EA8" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 8. Career Readiness Timeline */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">8. Career Readiness Timeline</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={c.readinessTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="date" stroke={ct.axisStroke} fontSize={10} />
                <YAxis domain={[40, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Area type="monotone" dataKey="readiness" stroke="#FF5EA8" fill="#FF5EA8" fillOpacity={0.22} />
                <Line type="monotone" dataKey="skillScore" stroke="#1FA97A" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 9. Skill Radar Chart */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">9. Skill Radar Chart (Current vs Required)</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={c.skillRadar}>
                <PolarGrid stroke={ct.gridStroke} />
                <PolarAngleAxis dataKey="skill" tick={{ fill: ct.tickFill, fontSize: 10 }} />
                <Radar name="Current" dataKey="current" stroke="#FFCB3D" fill="#FFCB3D" fillOpacity={0.4} />
                <Radar name="Target" dataKey="required" stroke="#FF7B47" fill="#FF7B47" fillOpacity={0.2} />
                <Legend />
                <Tooltip contentStyle={ct.tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 10. Course Completion Graph */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">10. Course Completion Graph (Indian & Global)</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.courseCompletion}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="provider" stroke={ct.axisStroke} fontSize={10} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Legend />
                <Bar dataKey="available" fill="#352D52" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" fill="#1FA97A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 11. Application Funnel */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">11. Application Funnel</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.applicationFunnel} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis type="number" stroke={ct.axisStroke} fontSize={11} />
                <YAxis type="category" dataKey="stage" stroke={ct.axisStroke} fontSize={11} width={85} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {c.applicationFunnel.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 12. Opportunity Tracking Graph */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">12. Opportunity Tracking Graph</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.opportunityTracking}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="type" stroke={ct.axisStroke} fontSize={11} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Bar dataKey="count" fill="#FFCB3D" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 13. Internship Application Statistics */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">13. Internship Application Statistics (Internshala vs AICTE)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.internshipStats}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="source" stroke={ct.axisStroke} fontSize={11} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Legend />
                <Bar dataKey="availableCount" name="Available" fill="#FF5EA8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="appliedCount" name="Applied" fill="#1FA97A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 14. Learning Progress Chart */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">14. Learning Progress Chart (Completed vs Planned Modules)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.learningProgressChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="period" stroke={ct.axisStroke} fontSize={10} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Legend />
                <Bar dataKey="planned" fill="#4A4363" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" fill="#FFCB3D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 15. Goal Achievement Tracker */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">15. Goal Achievement Tracker</h2>
          <div className="space-y-3 pt-1">
            {c.goalTracker.map((g: { goal: string; progress: number }, i: number) => (
              <div key={g.goal} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>{g.goal}</span>
                  <span className="font-mono text-[#4B2BD6]">{g.progress}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${g.progress}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* 16. Industry Demand Treemap */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">16. Industry Demand Treemap (India)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap data={c.industryTreemap} dataKey="size" nameKey="name" stroke="#1B1433" fill="#FF5EA8">
                <Tooltip contentStyle={ct.tooltipStyle} />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 17. Skill Distribution Donut Chart */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">17. Skill Distribution Donut Chart</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={c.skillDistribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
                  {c.skillDistribution.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip contentStyle={ct.tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 18. Activity Calendar Heatmap */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">18. 90-Day Activity Calendar Heatmap</h2>
          <div className="grid grid-cols-15 gap-1 pt-2" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
            {c.activityCalendar.map((day: { date: string; hours: number }) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.hours} hrs`}
                className="h-4 rounded-sm border border-white/5"
                style={{
                  backgroundColor:
                    day.hours === 0
                      ? ct.isLight
                        ? 'rgba(15,23,42,0.06)'
                        : 'rgba(255,255,255,0.06)'
                      : day.hours < 2
                        ? 'rgba(255, 203, 61,0.45)'
                        : 'rgba(16,185,129,0.85)',
                }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>90 days ago</span>
            <span>Hover cells to inspect real logged hours</span>
            <span>Today</span>
          </div>
        </GlassCard>

        {/* 19. Employability Forecast Graph */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">19. Employability Forecast Graph</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={c.employabilityForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="period" stroke={ct.axisStroke} fontSize={11} />
                <YAxis domain={[50, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Area type="monotone" dataKey="score" stroke="#1FA97A" fill="#1FA97A" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 20. Career Growth Projection Chart */}
        <GlassCard>
          <h2 className="font-display text-base font-semibold mb-3">20. Career Growth Projection Chart (₹ LPA Trajectory)</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={c.careerGrowthProjection}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="year" stroke={ct.axisStroke} fontSize={11} />
                <YAxis stroke={ct.axisStroke} fontSize={11} unit=" LPA" />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Line type="monotone" dataKey="salaryLPA" stroke="#FF7B47" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
