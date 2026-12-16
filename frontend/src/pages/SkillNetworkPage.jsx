import React, { useState } from 'react';
import {
  Share2,
  Layers,
  Filter,
  Info,
  Sparkles,
  Maximize2,
  RefreshCw,
} from 'lucide-react';

const CLUSTERS = [
  { id: 1, name: 'Data & AI Engineering', color: '#3B82F6', count: 420 },
  { id: 2, name: 'Cloud & Infrastructure', color: '#14B8A6', count: 310 },
  { id: 3, name: 'Full-Stack Software', color: '#8B5CF6', count: 290 },
  { id: 4, name: 'Analytics & BI', color: '#F59E0B', count: 180 },
  { id: 5, name: 'MLOps & DevSecOps', color: '#EC4899', count: 140 },
];

const NODES = [
  { id: 'Data Scientist', cluster: 1, x: 260, y: 160, r: 24, skills: ['Python', 'SQL', 'Scikit-Learn', 'Pandas'] },
  { id: 'ML Engineer', cluster: 1, x: 380, y: 140, r: 22, skills: ['PyTorch', 'TensorFlow', 'Docker', 'Python'] },
  { id: 'AI Researcher', cluster: 1, x: 320, y: 80, r: 18, skills: ['Deep Learning', 'NLP', 'PyTorch', 'Math'] },
  { id: 'Data Analyst', cluster: 4, x: 170, y: 240, r: 20, skills: ['SQL', 'Tableau', 'Excel', 'Power BI'] },
  { id: 'Data Engineer', cluster: 2, x: 280, y: 290, r: 22, skills: ['Spark', 'Airflow', 'SQL', 'Kafka'] },
  { id: 'Cloud Architect', cluster: 2, x: 420, y: 280, r: 20, skills: ['AWS', 'Kubernetes', 'Terraform', 'Docker'] },
  { id: 'Software Engineer', cluster: 3, x: 480, y: 200, r: 24, skills: ['Python', 'JavaScript', 'Git', 'Docker'] },
  { id: 'DevOps Engineer', cluster: 5, x: 540, y: 280, r: 18, skills: ['CI/CD', 'Docker', 'Kubernetes', 'Linux'] },
  { id: 'BI Developer', cluster: 4, x: 120, y: 320, r: 16, skills: ['Tableau', 'Power BI', 'SQL', 'ETL'] },
];

const EDGES = [
  { from: 'Data Scientist', to: 'ML Engineer', weight: 4 },
  { from: 'Data Scientist', to: 'Data Analyst', weight: 3 },
  { from: 'Data Scientist', to: 'Data Engineer', weight: 3 },
  { from: 'ML Engineer', to: 'AI Researcher', weight: 4 },
  { from: 'ML Engineer', to: 'Software Engineer', weight: 2 },
  { from: 'ML Engineer', to: 'Cloud Architect', weight: 2 },
  { from: 'Data Analyst', to: 'BI Developer', weight: 4 },
  { from: 'Data Engineer', to: 'Cloud Architect', weight: 3 },
  { from: 'Cloud Architect', to: 'DevOps Engineer', weight: 4 },
  { from: 'Software Engineer', to: 'DevOps Engineer', weight: 3 },
];

export default function SkillNetworkPage() {
  const [selectedNode, setSelectedNode] = useState(NODES[0]);
  const [activeCluster, setActiveCluster] = useState(null);

  const filteredNodes = activeCluster
    ? NODES.filter((n) => n.cluster === activeCluster)
    : NODES;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Skill Connection Network Graph</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-400 border border-purple-500/30">
              Graph Topology & Clustering
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Interactive topological map inspired by "The Professional Map" — explore role adjacencies, skill bridges, and career cluster nodes.
          </p>
        </div>
      </div>

      {/* Network Canvas & Side Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[640px]">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-8 rounded-3xl bg-[#0B1220] border border-[#1F2E4D] relative overflow-hidden shadow-2xl flex flex-col">
          {/* Canvas Top Bar */}
          <div className="p-3 bg-[#131D33] border-b border-[#1F2E4D] flex items-center justify-between z-10 text-xs">
            <div className="flex items-center space-x-2 text-slate-300 font-semibold">
              <Share2 className="w-4 h-4 text-purple-400" />
              <span>Cosine Similarity Force-Directed Projection</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-slate-400">Click node to inspect transferability</span>
            </div>
          </div>

          {/* SVG Viewport */}
          <div className="flex-1 w-full relative flex items-center justify-center p-4">
            <svg
              viewBox="0 0 680 440"
              className="w-full h-full select-none"
              style={{ filter: 'drop-shadow(0 0 20px rgba(0,0,0,0.8))' }}
            >
              <defs>
                <radialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Edge Links */}
              {EDGES.map((edge, idx) => {
                const source = NODES.find((n) => n.id === edge.from);
                const target = NODES.find((n) => n.id === edge.to);
                if (!source || !target) return null;
                const isConnected =
                  selectedNode &&
                  (selectedNode.id === edge.from || selectedNode.id === edge.to);

                return (
                  <line
                    key={idx}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={isConnected ? '#38BDF8' : '#1E293B'}
                    strokeWidth={isConnected ? edge.weight * 1.2 : edge.weight * 0.8}
                    strokeOpacity={isConnected ? 0.9 : 0.4}
                    strokeDasharray={isConnected ? 'none' : '4 2'}
                  />
                );
              })}

              {/* Nodes */}
              {filteredNodes.map((node) => {
                const cluster = CLUSTERS.find((c) => c.id === node.cluster);
                const isSelected = selectedNode?.id === node.id;

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() => setSelectedNode(node)}
                  >
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.r + 10}
                        fill={cluster?.color || '#3B82F6'}
                        opacity="0.25"
                        className="animate-pulse"
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.r}
                      fill={cluster?.color || '#3B82F6'}
                      stroke={isSelected ? '#FFFFFF' : '#0B1220'}
                      strokeWidth={isSelected ? 3 : 2}
                      style={{
                        filter: isSelected
                          ? `drop-shadow(0 0 12px ${cluster?.color})`
                          : 'none',
                      }}
                    />
                    <text
                      x={node.x}
                      y={node.y + node.r + 14}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : '#94A3B8'}
                      fontSize={isSelected ? 11 : 9}
                      fontWeight={isSelected ? 'bold' : 'normal'}
                      fontFamily="Inter, sans-serif"
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Sidebar: Clusters & Selected Node Details */}
        <div className="lg:col-span-4 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] p-5 shadow-xl flex flex-col justify-between overflow-hidden">
          <div className="space-y-4">
            {/* Cluster Legend Filter */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Skill Clusters (UMAP / Louvain)
                </h3>
                {activeCluster && (
                  <button
                    onClick={() => setActiveCluster(null)}
                    className="text-[10px] text-blue-400 hover:underline"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {CLUSTERS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveCluster(activeCluster === c.id ? null : c.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs transition border ${
                      activeCluster === c.id
                        ? 'bg-slate-800 border-blue-500 text-white font-semibold'
                        : 'bg-slate-900/40 border-slate-800 text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{c.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Node Details */}
            {selectedNode && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900/80 to-[#101828] border border-blue-500/30 space-y-3 pt-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{selectedNode.id}</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Cluster {selectedNode.cluster}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Signature Skills
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {selectedNode.skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-blue-950/60 border border-blue-500/30 text-[11px] text-blue-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Strongest Career Bridges
                  </span>
                  <div className="space-y-1 text-xs">
                    {EDGES.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id).map(
                      (e, i) => {
                        const otherRole = e.from === selectedNode.id ? e.to : e.from;
                        return (
                          <div
                            key={i}
                            className="flex justify-between items-center p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80"
                          >
                            <span className="text-slate-300">{otherRole}</span>
                            <span className="text-teal-400 font-mono font-bold">
                              {(e.weight * 20)}% overlap
                            </span>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
