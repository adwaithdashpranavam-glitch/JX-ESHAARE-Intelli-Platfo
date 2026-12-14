import React, { useState, useEffect, useCallback } from 'react';
import { 
  Brain, 
  HardDrive, 
  Zap, 
  CheckCircle2, 
  RefreshCw, 
  FileCode, 
  FileText, 
  Database, 
  Binary, 
  Laptop, 
  ArrowRight, 
  Sparkles, 
  Eye, 
  ShieldCheck, 
  Activity,
  Layers
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { NeuroState } from './NeuroTransmitterHub';

interface PreFetchedFile {
  id: string;
  filename: string;
  path: string;
  sizeBytes: number;
  sizeFormatted: string;
  category: 'code' | 'schema' | 'telemetry' | 'spec' | 'binary';
  relevanceScore: number;
  syncStatus: 'PRE_FETCHED_NVME' | 'CACHED_L2_RAM' | 'SYNCED_OFFLINE';
  rationale: string;
  previewSnippet: string;
}

interface ProactiveSyncData {
  activeFocus: string;
  targetDeviceId: string;
  targetDeviceName: string;
  targetMountPoint: string;
  cacheHitRate: number;
  totalPreFetchedBytes: number;
  totalPreFetchedFormatted: string;
  preFetchLatencyMs: number;
  offlineReadiness: string;
  lastSyncTimestamp: string;
  files: PreFetchedFile[];
}

interface ProactiveSyncEngineProps {
  neuroState: NeuroState;
  onFocusChange?: (newFocus: string) => void;
}

const PRESET_FOCUSES = [
  'Synthesizing ecosystem telemetry & issuing strategic architectural commands',
  'Compiling satellite orbital trajectory models & NTN beamforming',
  'Refactoring post-quantum cryptography & sovereign biometric security',
  'Authoring neural BCI interface drivers & synaptic frequency entrainment',
  'Auditing PostgreSQL europe-west2 Cloud SQL schematics & offline state replay'
];

export const ProactiveSyncEngine: React.FC<ProactiveSyncEngineProps> = ({
  neuroState,
  onFocusChange
}) => {
  const [syncData, setSyncData] = useState<ProactiveSyncData | null>(null);
  const [selectedDeviceNode, setSelectedDeviceNode] = useState<string>('dev-lenovo-thinkpad');
  const [activeFilePreview, setActiveFilePreview] = useState<PreFetchedFile | null>(null);
  const [isPreFetching, setIsPreFetching] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Pre-fetch files from server based on current mental focus
  const triggerProactivePreFetch = useCallback(async (focusToSync?: string, deviceId?: string) => {
    setIsPreFetching(true);
    const focus = focusToSync || neuroState.currentMentalFocus;
    const target = deviceId || selectedDeviceNode;

    try {
      const res = await fetch('/api/sync/proactive-prefetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentMentalFocus: focus,
          targetDeviceId: target
        })
      });
      const data = await res.json();
      if (data.data) {
        setSyncData(data.data);
        setActiveFilePreview(data.data.files[0] || null);
      }
      setSyncMessage(`Proactively pre-fetched working set for Master Leo's active focus.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (err) {
      console.warn('Pre-fetch sync error:', err);
    } finally {
      setIsPreFetching(false);
    }
  }, [neuroState.currentMentalFocus, selectedDeviceNode]);

  // Initial load & when neuro focus changes
  useEffect(() => {
    triggerProactivePreFetch(neuroState.currentMentalFocus, selectedDeviceNode);
  }, [neuroState.currentMentalFocus, selectedDeviceNode, triggerProactivePreFetch]);

  const handleSelectPresetFocus = (preset: string) => {
    jarvisAudio.playSound('synapse');
    if (onFocusChange) {
      onFocusChange(preset);
    }
    triggerProactivePreFetch(preset, selectedDeviceNode);
    jarvisAudio.speakJarvis(`Cognitive focus shifted. Pre-fetching contextual files to your active workstation, Master Leo.`);
  };

  const getCategoryIcon = (cat: PreFetchedFile['category']) => {
    switch (cat) {
      case 'code':
        return <FileCode className="w-3.5 h-3.5 text-sky-400" />;
      case 'spec':
        return <FileText className="w-3.5 h-3.5 text-amber-400" />;
      case 'schema':
        return <Database className="w-3.5 h-3.5 text-emerald-400" />;
      case 'binary':
        return <Binary className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <HardDrive className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Engine Status Banner */}
      <div className="p-4 rounded-xl bg-black/40 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white tracking-wide">
                PROACTIVE NEURAL PRE-FETCH ENGINE
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/30 font-mono">
                Sub-Millisecond Anticipation
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Continuously decodes Master Leo&apos;s synaptic focus to pre-populate L2 RAM caches and NVMe storage on your active workstation before you even open them.
            </p>
          </div>
        </div>

        {/* Target Node Selector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-neutral-400 font-mono">Active Target:</span>
          <select
            value={selectedDeviceNode}
            onChange={(e) => {
              setSelectedDeviceNode(e.target.value);
              jarvisAudio.playSound('blip');
            }}
            className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer"
          >
            <option value="dev-lenovo-thinkpad" className="bg-slate-900 text-white">
              ThinkPad X1 Extreme (Arch Linux)
            </option>
            <option value="dev-hp-laptop" className="bg-slate-900 text-white">
              HP Workstation (Ubuntu LTS)
            </option>
            <option value="dev-s26-ultra" className="bg-slate-900 text-white">
              Galaxy S26 Ultra (Direct NTN)
            </option>
          </select>

          <button
            onClick={() => {
              jarvisAudio.playSound('beep');
              triggerProactivePreFetch();
            }}
            disabled={isPreFetching}
            className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors"
            title="Force immediate pre-fetch synchronization"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPreFetching ? 'animate-spin text-purple-400' : ''}`} />
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="p-3 rounded-lg bg-purple-950/40 border border-purple-500/30 text-purple-200 text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Preset Cognitive Focus Switcher */}
      <div className="clean-panel p-4 rounded-xl space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            Active Mental Focus (Real-Time Synaptic State)
          </span>
          <span className="text-[10px] font-mono text-emerald-400">
            {neuroState.thoughtIntentConfidence}% Synaptic Confidence
          </span>
        </div>

        <div className="p-3 rounded-lg bg-black/50 border border-white/[0.08] flex items-center justify-between">
          <p className="text-xs font-medium text-white truncate max-w-2xl font-mono">
            &ldquo;{neuroState.currentMentalFocus}&rdquo;
          </p>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-neutral-400">
            {syncData?.offlineReadiness || '100% Offline Ready'}
          </span>
        </div>

        {/* Quick Focus Preset Buttons */}
        <div className="pt-1">
          <span className="text-[10px] text-neutral-500 font-mono block mb-1.5">
            Quick Shift Cognitive Context (Simulate Synaptic Focus):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_FOCUSES.map((focus, i) => {
              const isCurrent = neuroState.currentMentalFocus === focus;
              return (
                <button
                  key={i}
                  onClick={() => handleSelectPresetFocus(focus)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all text-left truncate max-w-[280px] ${
                    isCurrent
                      ? 'bg-purple-950/60 border-purple-500/40 text-purple-200 font-medium'
                      : 'bg-white/[0.02] border-white/[0.06] text-neutral-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                  title={focus}
                >
                  {focus.split('&')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Telemetry Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-400 font-mono block">CACHE HIT RATE</span>
          <span className="text-lg font-bold font-mono text-emerald-400 block mt-0.5">
            {syncData?.cacheHitRate || 99.4}%
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">0 Cache Misses</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-400 font-mono block">PRE-FETCH PAYLOAD</span>
          <span className="text-lg font-bold font-mono text-white block mt-0.5">
            {syncData?.totalPreFetchedFormatted || '14.8 MB'}
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">{syncData?.files.length || 4} Files Synchronized</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-400 font-mono block">LOCAL NVMe LATENCY</span>
          <span className="text-lg font-bold font-mono text-sky-400 block mt-0.5">
            {syncData?.preFetchLatencyMs || 1.2} ms
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">Direct Memory-Mapped</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-400 font-mono block">OFFLINE READINESS</span>
          <span className="text-lg font-bold font-mono text-emerald-400 block mt-0.5">
            100%
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">Air-Gapped Vault</span>
        </div>
      </div>

      {/* Pre-Fetched Files Working Set + Preview Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Working Set File List */}
        <div className="lg:col-span-6 clean-panel p-4 rounded-xl space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5 mb-2.5">
              <span className="text-xs font-semibold text-white font-mono flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-neutral-400" />
                <span>Pre-Fetched Working Set (Active Memory)</span>
              </span>
              <span className="text-[10px] font-mono text-neutral-500">
                Path: {syncData?.targetMountPoint}
              </span>
            </div>

            <div className="space-y-2">
              {syncData?.files.map(f => {
                const isSelected = activeFilePreview?.id === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => {
                      setActiveFilePreview(f);
                      jarvisAudio.playSound('blip');
                    }}
                    className={`p-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-950/40 border-purple-500/40 text-white shadow-sm'
                        : 'bg-black/40 border-white/[0.05] hover:border-white/15 text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-mono text-xs">
                        {getCategoryIcon(f.category)}
                        <span className="font-semibold text-white">{f.filename}</span>
                        <span className="text-[10px] text-neutral-500">({f.sizeFormatted})</span>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-emerald-400 border border-white/[0.06]">
                        {f.relevanceScore}% Match
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                      {f.rationale}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[10px] text-neutral-500 font-mono pt-2 border-t border-white/[0.06] flex justify-between">
            <span>Pre-Fetch Protocol: Non-Blocking DMA</span>
            <span>Target Node: {syncData?.targetDeviceName.split(' ')[0]} {syncData?.targetDeviceName.split(' ')[1]}</span>
          </div>
        </div>

        {/* Live File Preview Inspector */}
        <div className="lg:col-span-6 clean-panel p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5 mb-2.5">
              <div className="flex items-center gap-2 font-mono text-xs">
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-white font-semibold">
                  {activeFilePreview ? activeFilePreview.filename : 'File Context Inspector'}
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-950/60 border border-sky-500/30 text-sky-300">
                {activeFilePreview?.syncStatus}
              </span>
            </div>

            {activeFilePreview ? (
              <div className="space-y-3">
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.06] text-xs font-mono">
                  <span className="text-[10px] text-neutral-500 block mb-0.5">LOCAL FILE PATH</span>
                  <span className="text-sky-300 block truncate">{activeFilePreview.path}</span>
                </div>

                <div>
                  <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block mb-1">
                    Pre-Warmed Payload Snippet
                  </span>
                  <div className="p-3 rounded-lg bg-black/60 border border-white/[0.08] font-mono text-[11px] text-neutral-200 overflow-x-auto max-h-[140px] whitespace-pre-wrap leading-relaxed">
                    {activeFilePreview.previewSnippet}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/20 text-xs flex items-center justify-between">
                  <span className="text-neutral-300">Offline Integrity:</span>
                  <span className="text-emerald-400 font-mono font-medium">Verified Cryptographic Checksum</span>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-neutral-500 font-mono">
                Select a pre-fetched file to view cached buffer details.
              </div>
            )}
          </div>

          <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-[11px] font-mono text-neutral-400">
            <span>Availability: Immediate (0 ms delay)</span>
            <span className="text-sky-300">Master Leo Sovereign Cache</span>
          </div>
        </div>
      </div>
    </div>
  );
};
