import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Target, Award, CheckCircle2, Flame, Clock, ArrowRight, ShieldCheck } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface Mission {
  id: string;
  title: string;
  category: string;
  durationMins: number;
  actionLink: string;
  impact: string;
  completed: boolean;
}

interface BadgeItem {
  id: string;
  title: string;
  description: string;
  tier: string;
  progress: number;
  unlocked: boolean;
}

export const MissionsBadgesPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAppStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ['missions-badges', user?._id],
    queryFn: async () =>
      (await api.get('/user/missions-badges')).data as {
        today: string;
        missions: Mission[];
        badges: BadgeItem[];
        streak: number;
        totalHours: number;
      },
    enabled: Boolean(user),
  });

  const completeMutation = useMutation({
    mutationFn: async (m: Mission) => (await api.post('/user/missions/complete', { missionId: m.id, title: m.title })).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(['missions-badges', user?._id], updated);
      queryClient.invalidateQueries({ queryKey: ['dashboard-live'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card h-56 rounded-2xl animate-pulse" />
        <div className="glass-card h-56 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const completedToday = data.missions.filter((m) => m.completed).length;
  const unlockedBadges = data.badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="emerald">Daily Execution & Verified Milestones</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2.5">
            <Target className="h-7 w-7 text-[#4B2BD6]" /> Daily Career Missions & Badges
          </h1>
          <p className="text-sm text-slate-400">
            Every completed daily mission persists directly to your MongoDB learning streak and evaluates real milestone badges.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="surface-sub rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#E08A00]" />
            <div>
              <div className="text-sm font-bold">{data.streak} Days</div>
              <div className="text-[10px] text-slate-400">Momentum Streak</div>
            </div>
          </div>
          <div className="surface-sub rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <Award className="h-5 w-5 text-[#FF5EA8]" />
            <div>
              <div className="text-sm font-bold">{unlockedBadges}/{data.badges.length}</div>
              <div className="text-[10px] text-slate-400">Badges Earned</div>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Missions */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold">Today&apos;s Career Missions ({data.today})</h2>
            <p className="text-xs text-slate-400">{completedToday} of {data.missions.length} completed today</p>
          </div>
          <div className="w-32 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] transition-all"
              style={{ width: `${Math.round((completedToday / Math.max(1, data.missions.length)) * 100)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.missions.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                m.completed
                  ? 'border-[#1FA97A]/40 bg-[#1FA97A]/10'
                  : 'border-white/10 bg-white/5 hover:border-[#6C47FF]/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BadgePill tone={m.completed ? 'emerald' : 'cyan'}>{m.category}</BadgePill>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {m.durationMins} mins
                    </span>
                  </div>
                  <div className="font-semibold text-sm pt-1">{m.title}</div>
                  <div className="text-[11px] text-[#4B2BD6]">{m.impact}</div>
                </div>
                {m.completed && <CheckCircle2 className="h-5 w-5 text-[#1FA97A] shrink-0" />}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  onClick={() => navigate(m.actionLink)}
                  className="text-xs text-slate-300 hover:text-[#4B2BD6] flex items-center gap-1 cursor-pointer"
                >
                  Open Module <ArrowRight className="h-3 w-3" />
                </button>
                <MagneticButton
                  size="sm"
                  variant={m.completed ? 'ghost' : 'primary'}
                  disabled={m.completed || completeMutation.isPending}
                  onClick={() => completeMutation.mutate(m)}
                >
                  {m.completed ? 'Completed' : 'Log & Complete'}
                </MagneticButton>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Achievement & Badge System */}
      <div className="space-y-3">
        <h2 className="font-display text-xl font-semibold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#FF5EA8]" /> Verified Achievement & Badge System
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.badges.map((b) => (
            <GlassCard
              key={b.id}
              className={`space-y-3 ${b.unlocked ? 'border-[#FF5EA8]/45 aurora-glow-ring' : 'opacity-80'}`}
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  b.unlocked ? 'bg-gradient-to-tr from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'bg-white/10 text-slate-400'
                }`}>
                  <Award className="h-5 w-5" />
                </div>
                <BadgePill tone={b.unlocked ? 'emerald' : 'pink'}>{b.unlocked ? 'Unlocked' : b.tier}</BadgePill>
              </div>
              <div>
                <div className="font-display font-semibold text-base">{b.title}</div>
                <p className="text-xs text-slate-400 mt-1">{b.description}</p>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Progress</span>
                  <span>{b.progress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${b.unlocked ? 'bg-[#1FA97A]' : 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D]'}`}
                    style={{ width: `${b.progress}%` }}
                  />
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
};
