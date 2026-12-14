import React, { useState } from 'react';
import { 
  Activity, 
  Clock, 
  Cpu, 
  Database, 
  RefreshCw, 
  CheckCircle2, 
  Radio
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface KnowledgeDelta {
  id: string;
  timestamp: string;
  minuteIndex: number;
  source: string;
  headline: string;
  summary: string;
  confidenceScore: number;
  tokensProcessed: number;
  offlineGenerated: boolean;
  category: 'Neuroscience' | 'Ecosystem' | 'Space/Satellite' | 'Quantum Code' | 'Master Optimization';
}

interface KnowledgeUpdateHubProps {
  deltas: KnowledgeDelta[];
  nextUpdateSeconds: number;
  onForceUpdate: (topic?: string) => Promise<void>;
}

export const KnowledgeUpdateHub: React.FC<KnowledgeUpdateHubProps> = ({
  deltas,
  nextUpdateSeconds,
  onForceUpdate,
}) => {
  const [customTopic, setCustomTopic] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleForce = async () => {
    setIsUpdating(true);
    jarvisAudio.playSound('beep');
    await onForceUpdate(customTopic || undefined);
    setStatusMsg('Autonomous deductive knowledge cycle compiled without internet dependency.');
    jarvisAudio.speakJarvis('Local knowledge base updated and cross-indexed with offline telemetry, Master Leo.');
    setCustomTopic('');
    setIsUpdating(false);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const getCategoryColor = (cat: KnowledgeDelta['category']) => {
    switch (cat) {
      case 'Neuroscience':
        return 'text-purple-300 bg-purple-950/50 border-purple-500/30';
      case 'Space/Satellite':
        return 'text-amber-300 bg-amber-950/50 border-amber-500/30';
      case 'Quantum Code':
        return 'text-sky-300 bg-sky-950/50 border-sky-500/30';
      case 'Master Optimization':
        return 'text-emerald-300 bg-emerald-950/50 border-emerald-500/30';
      default:
        return 'text-neutral-300 bg-neutral-900 border-neutral-700';
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="clean-panel p-6 rounded-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wide flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-neutral-300" />
                60-Second Knowledge Pipeline
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-xs text-neutral-400">
                Continuous Heuristic Evolution (Offline Capable)
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight mt-1">
              Autonomous Knowledge Engine
            </h2>
            <p className="text-xs text-neutral-400 max-w-3xl mt-1 leading-relaxed">
              Every 60 seconds (1 minute), Jarvis autonomously synthesizes new intelligence. It runs local deductive reasoning across all 7 ecosystem device telemetry streams, recompiles heuristic embeddings, and incorporates low-earth-orbit satellite bursts—operating at super-human intelligence even with zero internet or landline connection.
            </p>
          </div>

          {/* Countdown Clock Display */}
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] flex items-center gap-4">
            <div className="relative flex items-center justify-center w-11 h-11">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="3"
                  fill="transparent"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  stroke="#38bdf8"
                  strokeWidth="3"
                  strokeDasharray={113.1}
                  strokeDashoffset={113.1 - (113.1 * (60 - nextUpdateSeconds)) / 60}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <span className="absolute font-mono text-xs font-semibold text-white">
                {nextUpdateSeconds}s
              </span>
            </div>
            <div>
              <span className="text-[10px] text-neutral-500 font-mono block">NEXT CYCLE IN</span>
              <span className="text-xs font-medium text-white block mt-0.5">
                {nextUpdateSeconds} SECONDS
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">
                Autonomous Loop Active
              </span>
            </div>
          </div>
        </div>

        {/* Manual Trigger & Force Update */}
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-2.5">
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Focus synthetic topic (optional: e.g. 'Galaxy Ring PPG correlation', 'NTN packet routing')..."
            className="flex-1 bg-black/50 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
          />
          <button
            onClick={handleForce}
            disabled={isUpdating}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
            <span>Trigger Cycle</span>
          </button>
        </div>

        {statusMsg && (
          <div className="mt-3 p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      {/* How It Operates Without Internet Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs font-medium text-white mb-1.5">
            <Cpu className="w-4 h-4 text-neutral-400" />
            <span>1. Local Deductive Synthesis</span>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Analyzes raw sensory inputs from Master Leo&apos;s wearables, local code repositories, and system kernel logs, deducing non-obvious correlations without internet access.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs font-medium text-white mb-1.5">
            <Database className="w-4 h-4 text-neutral-400" />
            <span>2. Vector Graph Compaction</span>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Re-indexes local vector memory, prunes stale nodes, and compiles cross-system heuristics directly into the Central Server NVMe cache.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs font-medium text-white mb-1.5">
            <Radio className="w-4 h-4 text-neutral-400" />
            <span>3. LEO Satellite Burst</span>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            When low-earth-orbit satellites pass overhead, encrypted bursts sync global data without requiring terrestrial ISP connections.
          </p>
        </div>
      </div>

      {/* Minute-by-Minute Update Timeline */}
      <div className="clean-panel p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h3 className="text-xs font-semibold text-white flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-neutral-400" />
            <span>Minute-by-Minute Autonomous Evolution Log ({deltas.length} Cycles)</span>
          </h3>
          <span className="text-[10px] font-mono text-neutral-500">
            Chronological Epistemic Deltas
          </span>
        </div>

        <div className="space-y-2.5">
          {deltas.map((delta) => (
            <div
              key={delta.id}
              className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] hover:border-white/15 transition-colors flex flex-col md:flex-row md:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-medium border ${getCategoryColor(delta.category)}`}>
                    {delta.category.toUpperCase()}
                  </span>
                  <span className="text-xs font-medium text-white">
                    {delta.headline}
                  </span>
                  {delta.offlineGenerated && (
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.03] text-neutral-400 border border-white/[0.06] text-[9px] font-mono">
                      OFFLINE
                    </span>
                  )}
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  {delta.summary}
                </p>

                <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-500 pt-1">
                  <span>Source: <span className="text-neutral-400">{delta.source}</span></span>
                  <span>·</span>
                  <span>Confidence: <span className="text-emerald-400">{delta.confidenceScore}%</span></span>
                  <span>·</span>
                  <span>Tokens: <span className="text-neutral-300">{delta.tokensProcessed}</span></span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs font-mono text-neutral-300 block">
                  {delta.timestamp}
                </span>
                <span className="text-[10px] text-neutral-500 font-mono">
                  Cycle #{delta.minuteIndex}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
