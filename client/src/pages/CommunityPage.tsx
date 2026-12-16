import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, ThumbsUp, MessageSquare, Plus, ExternalLink, Send } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, InputField } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface ShowcasePost {
  _id: string;
  authorName: string;
  authorCollege: string;
  authorCity: string;
  authorRole: string;
  title: string;
  category: string;
  summary: string;
  techStack: string[];
  repoUrl?: string;
  demoUrl?: string;
  upvotesCount: number;
  hasUpvoted: boolean;
  comments: { authorName: string; text: string; createdAt: string }[];
}

const CATEGORIES = ['All', 'SIH Project', 'AI Build', 'Open Source', 'Study Notes', 'Placement Story'];

export const CommunityPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [postCat, setPostCat] = useState('AI Build');
  const [summary, setSummary] = useState('');
  const [techStack, setTechStack] = useState('Python, React.js, MongoDB');
  const [repoUrl, setRepoUrl] = useState('');
  const [commentText, setCommentText] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['community-showcase', category, search],
    queryFn: async () => (await api.get('/community', { params: { category, search } })).data as { posts: ShowcasePost[] },
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (await api.post('/community', { title, category: postCat, summary, techStack, repoUrl })).data,
    onSuccess: () => {
      setTitle('');
      setSummary('');
      setRepoUrl('');
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['community-showcase'] });
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/community/${id}/upvote`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['community-showcase'] }),
  });

  const commentMutation = useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) =>
      (await api.post(`/community/${id}/comment`, { text })).data,
    onSuccess: (_data, vars) => {
      setCommentText((prev) => ({ ...prev, [vars.id]: '' }));
      queryClient.invalidateQueries({ queryKey: ['community-showcase'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="cyan">Peer Builds • SIH Winners • NPTEL Notes</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2.5">
            <Users className="h-7 w-7 text-[#4B2BD6]" /> Community Showcase Feed
          </h1>
          <p className="text-sm text-slate-400">
            Share engineering builds, Smart India Hackathon projects, placement stories, and study notes with peers across India.
          </p>
        </div>

        {user && (
          <MagneticButton onClick={() => setShowCreate((s) => !s)}>
            <Plus className="h-4 w-4" /> {showCreate ? 'Close Composer' : 'Share Build / Story'}
          </MagneticButton>
        )}
      </div>

      {showCreate && (
        <GlassCard className="border-[#E08A00]/40 space-y-4">
          <h2 className="font-display text-lg font-semibold">Publish to Community Showcase</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <InputField label="Project / Story Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Indic Voice Legal Assistant with Whisper + RAG" />
            <div>
              <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Category</label>
              <select value={postCat} onChange={(e) => setPostCat(e.target.value)} className="select-control w-full rounded-xl px-3 py-2.5 text-sm">
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <InputField label="Tech Stack (comma separated)" value={techStack} onChange={(e) => setTechStack(e.target.value)} />
            <InputField label="GitHub / Live URL (optional)" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/..." />
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Architecture Summary & Outcomes</label>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe what problem you solved, measurable performance metrics, and learnings..."
                className="field-control w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <MagneticButton type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Publishing...' : 'Publish Showcase Post'}
              </MagneticButton>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                category === c
                  ? 'bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]'
                  : 'surface-sub text-slate-400 hover:text-white light:hover:text-slate-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects, tech, colleges..."
          className="field-control rounded-xl px-3.5 py-2 text-xs sm:w-64"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card h-56 rounded-2xl animate-pulse" />
          <div className="glass-card h-56 rounded-2xl animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(data?.posts || []).map((post) => (
            <GlassCard key={post._id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <BadgePill tone="violet">{post.category}</BadgePill>
                      <span className="text-[11px] text-slate-400">{post.authorCity}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold mt-2">{post.title}</h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {post.authorName} • {post.authorCollege}
                    </div>
                  </div>
                  <button
                    disabled={!user}
                    onClick={() => upvoteMutation.mutate(post._id)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      post.hasUpvoted
                        ? 'border-[#6C47FF] bg-[#FFCB3D]/20 text-[#4B2BD6]'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-[#6C47FF]/50'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> {post.upvotesCount}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 light:text-slate-700 leading-relaxed">{post.summary}</p>

                <div className="flex flex-wrap gap-1.5">
                  {post.techStack.map((t) => (
                    <span key={t} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px]">
                      {t}
                    </span>
                  ))}
                  {post.repoUrl && (
                    <a
                      href={post.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-[#E08A00]/30 bg-[#E08A00]/10 px-2.5 py-0.5 text-[11px] text-[#2F6FED] flex items-center gap-1 hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" /> Peer Feedback ({post.comments.length})
                </div>
                {post.comments.slice(-2).map((c, idx) => (
                  <div key={idx} className="surface-sub rounded-xl px-3 py-2 text-xs">
                    <span className="font-semibold text-[#4B2BD6]">{c.authorName}: </span>
                    <span className="text-slate-300 light:text-slate-700">{c.text}</span>
                  </div>
                ))}
                {user && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const txt = commentText[post._id]?.trim();
                      if (txt) commentMutation.mutate({ id: post._id, text: txt });
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      value={commentText[post._id] || ''}
                      onChange={(e) => setCommentText((prev) => ({ ...prev, [post._id]: e.target.value }))}
                      placeholder="Add technical feedback..."
                      className="field-control flex-1 rounded-xl px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#FF5EA8] px-3 py-1.5 text-xs text-white hover:bg-[#4B2BD6] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
};
