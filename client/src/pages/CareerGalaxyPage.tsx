import React, { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Orbit, Sparkles, Compass, Map, Route, IndianRupee, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

interface GalaxyCareerNode {
  id: string;
  slug: string;
  title: string;
  category: string;
  avgSalaryLPA: number;
  salaryRangeINR: string;
  demandScore: number;
  growthRate: string;
  matchPercent: number;
  requiredSkills: string[];
  topCitiesIndia: string[];
  position: [number, number, number];
  color: string;
  size: number;
}

interface GalaxyResponse {
  centerStar: { label: string; targetRole: string; skillsCount: number };
  careers: GalaxyCareerNode[];
  skills: { id: string; name: string; demandIndex: number; avgSalaryBoostLPA: number; position: [number, number, number] }[];
}

class CanvasFallbackBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CenterStudentCore({ label }: { label: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.45;
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 2) * 0.05;
      ref.current.scale.setScalar(pulse);
    }
  });
  void label;
  return (
    <group>
      <mesh ref={ref}>
        <icosahedronGeometry args={[0.85, 2]} />
        <meshStandardMaterial color="#FF5EA8" emissive="#FFCB3D" emissiveIntensity={0.85} roughness={0.2} metalness={0.6} />
      </mesh>
    </group>
  );
}

function CareerPlanet({
  node,
  selected,
  onSelect,
}: {
  node: GalaxyCareerNode;
  selected: boolean;
  onSelect: (n: GalaxyCareerNode) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.35;
      meshRef.current.position.y = node.position[1] + Math.sin(clock.getElapsedTime() + node.position[0]) * 0.14;
    }
  });

  return (
    <group>
      <Line
        points={[[0, 0, 0], node.position]}
        color={selected ? '#FFCB3D' : node.color}
        transparent
        opacity={selected ? 0.65 : 0.22}
        lineWidth={selected ? 2 : 1}
      />
      <mesh
        ref={meshRef}
        position={node.position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
      >
        <sphereGeometry args={[selected ? node.size * 1.28 : node.size, 24, 24]} />
        <meshStandardMaterial
          color={node.color}
          emissive={selected ? '#FFCB3D' : node.color}
          emissiveIntensity={selected ? 0.9 : 0.4}
          roughness={0.25}
          metalness={0.5}
        />
      </mesh>
    </group>
  );
}

export const CareerGalaxyPage: React.FC = () => {
  const navigate = useNavigate();
  const ct = useChartTheme();
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const { data: galaxy, isLoading } = useQuery({
    queryKey: ['career-galaxy'],
    queryFn: async () => (await api.get('/careers/galaxy')).data as GalaxyResponse,
  });

  const { data: forecast } = useQuery({
    queryKey: ['career-demand-forecast'],
    queryFn: async () =>
      (await api.get('/careers/demand-forecast')).data as {
        trajectories: Record<string, string | number>[];
        careers: { slug: string; title: string; baseDemand2026: number; aiExposurePct: number; netAnnualGrowthPct: number; outlook2030: number; trend: string }[];
        method: { note: string; formula: string };
      },
  });

  const careers = galaxy?.careers || [];
  const categories = useMemo(() => ['All', ...new Set(careers.map((c) => c.category))], [careers]);

  const filtered = useMemo(
    () => (categoryFilter === 'All' ? careers : careers.filter((c) => c.category === categoryFilter)),
    [careers, categoryFilter]
  );

  const activeCareer = useMemo(
    () => filtered.find((c) => c.slug === selectedSlug) || filtered[0] || careers[0],
    [filtered, careers, selectedSlug]
  );

  const forecastRow = forecast?.careers?.find((c) => c.slug === activeCareer?.slug) || null;

  const trajectorySeries = useMemo(() => {
    if (!forecast?.trajectories || !activeCareer) return [];
    return forecast.trajectories.map((row) => ({
      year: row.year,
      demand: Number(row[activeCareer.title] || activeCareer.demandScore || 86),
    }));
  }, [forecast, activeCareer]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="glass-card h-48 rounded-2xl animate-pulse" />
        <div className="glass-card h-80 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const fallback2D = (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-4">
      <Orbit className="h-10 w-10 text-[#4B2BD6] animate-spin" />
      <div className="text-sm font-semibold">Interactive Career Orbit Map</div>
      <div className="flex flex-wrap justify-center gap-2">
        {filtered.map((c) => (
          <button
            key={c.slug}
            onClick={() => setSelectedSlug(c.slug)}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs hover:border-[#6C47FF]"
          >
            {c.title} ({c.matchPercent}%)
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="cyan">Three.js WebGL Career Topology</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2.5">
            <Orbit className="h-7 w-7 text-[#4B2BD6]" /> 3D Career Galaxy Visualization
          </h1>
          <p className="text-sm text-slate-400">
            Drag to orbit, scroll to zoom, and click any career star to inspect live Job Match %, ₹ LPA gravity, and 2026–2030 demand.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]'
                  : 'surface-sub text-slate-400 hover:text-white light:hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassCard className="lg:col-span-8 p-0 overflow-hidden relative min-h-[460px] h-[540px] border-[#E08A00]/30">
          <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/15 bg-[#1B1433]/80 px-3 py-1 text-[11px] text-[#4B2BD6] backdrop-blur-md">
              <Sparkles className="inline h-3 w-3 mr-1" />
              Core: {galaxy?.centerStar.label} ({galaxy?.centerStar.skillsCount || 0} skills)
            </span>
          </div>

          <CanvasFallbackBoundary fallback={fallback2D}>
            <Canvas camera={{ position: [0, 5.8, 12], fov: 48 }}>
              <ambientLight intensity={0.7} />
              <pointLight position={[0, 4, 0]} intensity={2.2} color="#FF5EA8" />
              <pointLight position={[8, 6, 8]} intensity={1.4} color="#FFCB3D" />
              <Stars radius={55} depth={30} count={1600} factor={3} fade speed={0.8} />
              <CenterStudentCore label={galaxy?.centerStar.label || 'You'} />
              {filtered.map((node) => (
                <CareerPlanet
                  key={node.slug}
                  node={node}
                  selected={activeCareer?.slug === node.slug}
                  onSelect={(n) => setSelectedSlug(n.slug)}
                />
              ))}
              {(galaxy?.skills || []).map((sk) => (
                <mesh key={sk.id} position={sk.position}>
                  <octahedronGeometry args={[0.14, 0]} />
                  <meshStandardMaterial color="#E08A00" emissive="#FFCB3D" emissiveIntensity={0.6} />
                </mesh>
              ))}
              <OrbitControls enableDamping dampingFactor={0.07} autoRotate autoRotateSpeed={0.35} />
            </Canvas>
          </CanvasFallbackBoundary>

          <div className="absolute inset-x-0 bottom-0 z-10 max-h-28 overflow-y-auto border-t border-white/15 bg-[#FFFBF4]/90 p-2.5 backdrop-blur-md">
            <div className="flex flex-wrap gap-1.5">
              {filtered.map((c) => (
                <button
                  key={c.slug}
                  onClick={() => setSelectedSlug(c.slug)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    activeCareer?.slug === c.slug
                      ? 'border-[#1B1433] bg-[#FFCB3D] text-[#1B1433]'
                      : 'border-white/15 bg-white/70 text-slate-700 hover:border-[#6C47FF]'
                  }`}
                >
                  {c.title} • {c.matchPercent}%
                </button>
              ))}
            </div>
          </div>
        </GlassCard>

        {activeCareer && (
          <GlassCard className="lg:col-span-4 flex flex-col justify-between space-y-5 border-[#FF5EA8]/35">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <BadgePill tone="violet">{activeCareer.category}</BadgePill>
                  <h2 className="font-display text-2xl font-bold mt-2">{activeCareer.title}</h2>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-[#E08A00]/20 to-[#FFCB3D]/20 border border-[#6C47FF]/40 px-3 py-2 text-center">
                  <div className="text-lg font-bold text-[#4B2BD6]">{activeCareer.matchPercent}%</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Match</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="surface-sub rounded-xl p-3">
                  <div className="text-slate-400 flex items-center gap-1"><IndianRupee className="h-3.5 w-3.5 text-[#1FA97A]" /> Salary Range</div>
                  <div className="font-bold text-sm mt-0.5 text-[#1FA97A]">{activeCareer.salaryRangeINR}</div>
                </div>
                <div className="surface-sub rounded-xl p-3">
                  <div className="text-slate-400 flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-[#4B2BD6]" /> 5-Yr Growth</div>
                  <div className="font-bold text-sm mt-0.5 text-[#4B2BD6]">{activeCareer.growthRate}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 light:text-slate-700 mb-2">Core Skill Orbit</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeCareer.requiredSkills.map((sk) => (
                    <span key={sk} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px]">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300 light:text-slate-700">2026–2030 India Demand Forecast</span>
                  {forecastRow && (
                    <BadgePill tone={forecastRow.trend === 'Growing' ? 'emerald' : 'red'}>
                      {forecastRow.trend} {forecastRow.netAnnualGrowthPct > 0 ? '+' : ''}{forecastRow.netAnnualGrowthPct}%/yr
                    </BadgePill>
                  )}
                </div>
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trajectorySeries}>
                      <defs>
                        <linearGradient id="galaxyDemand" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#FFCB3D" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#FF5EA8" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="year" stroke={ct.axisStroke} tick={{ fill: ct.tickFill, fontSize: 10 }} />
                      <YAxis domain={[50, 100]} hide />
                      <Tooltip contentStyle={ct.tooltipStyle} />
                      <Area type="monotone" dataKey="demand" stroke={forecastRow?.trend === 'Declining' ? '#FF4D5E' : '#FFCB3D'} fill="url(#galaxyDemand)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {forecastRow && (
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                    2026 demand {forecastRow.baseDemand2026}/100 after AI exposure ({forecastRow.aiExposurePct}% of tasks can be automated). 2030 outlook: {forecastRow.outlook2030}/100. Model estimate from saved skill-demand data, not a live NASSCOM feed.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <MagneticButton className="w-full" onClick={() => navigate(`/skill-gap?role=${activeCareer.slug}`)}>
                <Map className="h-4 w-4" /> Analyze My Skill Gap
              </MagneticButton>
              <div className="grid grid-cols-2 gap-2">
                <MagneticButton variant="secondary" size="sm" onClick={() => navigate(`/roadmaps?role=${activeCareer.slug}`)}>
                  <Route className="h-3.5 w-3.5" /> Roadmap
                </MagneticButton>
                <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/careers')}>
                  <Compass className="h-3.5 w-3.5" /> All Careers
                </MagneticButton>
              </div>
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
};
