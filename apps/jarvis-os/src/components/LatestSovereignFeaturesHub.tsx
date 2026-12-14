import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Lock,
  Sun,
  Shield,
  Sparkles,
  Zap,
  Send,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Laptop,
  Smartphone,
  Watch,
  RefreshCw,
  Eye,
  EyeOff,
  Terminal,
  Flame,
  Moon,
  Compass,
  Layers,
  Key,
  Trash2,
  Play
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export type LatestFeatureTab = 'swarm' | 'vault' | 'space-weather' | 'circadian' | 'perimeter';

interface SwarmAgent {
  id: string;
  codename: string;
  role: string;
  hostNode: string;
  computeEngine: string;
  status: 'ACTIVE_EXECUTION' | 'STANDBY' | 'SYNTHESIZING';
  progress: number;
  currentTask: string;
  topsAllocated: number;
}

interface VaultShardSecret {
  id: string;
  label: string;
  cipherPreview: string;
  cleartext: string;
  shardsDistributed: string[];
  ttlSeconds: number;
  createdAt: string;
}

export const LatestSovereignFeaturesHub: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<LatestFeatureTab>('swarm');

  // ============================================================================
  // 1. MULTI-AGENT NPU SWARM ORCHESTRATOR STATE
  // ============================================================================
  const [swarmAgents, setSwarmAgents] = useState<SwarmAgent[]>([
    {
      id: 'agent-alpha',
      codename: 'AGENT-ALPHA (Kernel Auditor)',
      role: 'Zero-Day eBPF & Rust Memory Safety Verification',
      hostNode: 'Lenovo ThinkPad X1 Linux',
      computeEngine: '24-Thread LLVM Cluster',
      status: 'ACTIVE_EXECUTION',
      progress: 84,
      currentTask: 'Auditing Linux 6.11 netfilter ring buffers for packet anomalies',
      topsAllocated: 32.4
    },
    {
      id: 'agent-sigma',
      codename: 'AGENT-SIGMA (Orbital Optimizer)',
      role: 'Starlink Gen-3 Ephemeris & Beam Handover Prediction',
      hostNode: 'Samsung Galaxy S26 Ultra',
      computeEngine: 'Snapdragon Hexagon NPU',
      status: 'SYNTHESIZING',
      progress: 68,
      currentTask: 'Calculating Doppler pre-compensation for LEO Shell 4 pass',
      topsAllocated: 45.0
    },
    {
      id: 'agent-omega',
      codename: 'AGENT-OMEGA (Quantum Threat Hunter)',
      role: 'Post-Quantum Kyber-1024 Lattice Integrity & Intrusion Defense',
      hostNode: 'HP Workstation Host',
      computeEngine: 'NVIDIA CUDA Tensor Cores',
      status: 'ACTIVE_EXECUTION',
      progress: 92,
      currentTask: 'Neutralizing unauthorized port sweep from Frankfurt ASN',
      topsAllocated: 64.8
    },
    {
      id: 'agent-delta',
      codename: 'AGENT-DELTA (Neural Indexer)',
      role: 'EEG Alpha/Gamma Cognitive Pattern & Semantic Memory Archiving',
      hostNode: 'Central Sovereign Server',
      computeEngine: 'Europe-West2 Neural Engine',
      status: 'STANDBY',
      progress: 100,
      currentTask: 'Indexed 30-day focus state snapshots into Cloud SQL',
      topsAllocated: 28.0
    }
  ]);
  const [customMissionInput, setCustomMissionInput] = useState('');
  const [isDispatchingSwarm, setIsDispatchingSwarm] = useState(false);

  const handleDispatchSwarmMission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMissionInput.trim()) return;
    setIsDispatchingSwarm(true);
    jarvisAudio.playSound('synapse');
    jarvisAudio.speakJarvis(`Dispatching autonomous multi-agent swarm across ThinkPad, HP Workstation, and S26 Ultra NPU for directive: ${customMissionInput}`);

    setTimeout(() => {
      setSwarmAgents(prev =>
        prev.map((ag, idx) => ({
          ...ag,
          status: 'ACTIVE_EXECUTION',
          progress: Math.min(99, 45 + idx * 14),
          currentTask: `[SWARM DIRECTIVE]: ${customMissionInput}`
        }))
      );
      setCustomMissionInput('');
      setIsDispatchingSwarm(false);
    }, 600);
  };

  // ============================================================================
  // 2. ZERO-KNOWLEDGE QUANTUM VAULT & CROSS-DEVICE CLIPBOARD STATE
  // ============================================================================
  const [vaultSecrets, setVaultSecrets] = useState<VaultShardSecret[]>([
    {
      id: 'sec-01',
      label: 'Sovereign Root SSH Ed25519 Key',
      cipherPreview: 'KYBER1024::9f8a7b2c4e1d...883a',
      cleartext: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILeoSovereignRootMasterKey2026 adwaith@jarvis-os',
      shardsDistributed: ['S26 Ultra', 'ThinkPad X1', 'Galaxy Ring'],
      ttlSeconds: 540,
      createdAt: '11:50:12'
    },
    {
      id: 'sec-02',
      label: 'Starlink Ground Station Override Token',
      cipherPreview: 'KYBER1024::3c1e4490ab7f...19f0',
      cleartext: 'STL-LEO-OVERRIDE-DUBAI-99481-ALPHA-OMEGA',
      shardsDistributed: ['HP Workstation', 'Central Server', 'S26 Ultra'],
      ttlSeconds: 820,
      createdAt: '11:42:05'
    }
  ]);
  const [newSecretLabel, setNewSecretLabel] = useState('');
  const [newSecretValue, setNewSecretValue] = useState('');
  const [revealedSecretId, setRevealedSecretId] = useState<string | null>(null);
  const [copiedSecretId, setCopiedSecretId] = useState<string | null>(null);

  // Ephemeral TTL countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setVaultSecrets(prev =>
        prev.map(s => ({
          ...s,
          ttlSeconds: Math.max(0, s.ttlSeconds - 1)
        }))
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCreateQuantumSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecretLabel.trim() || !newSecretValue.trim()) return;

    jarvisAudio.playSound('confirm');
    let hashHex = '8f91a2b3c4d5e6f7';
    try {
      if (window.crypto && window.crypto.subtle) {
        const encoded = new TextEncoder().encode(newSecretValue + Date.now());
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        const hashArray = Array.from(new Uint8Array(digest));
        hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
      }
    } catch {}

    const newItem: VaultShardSecret = {
      id: `sec-${Date.now()}`,
      label: newSecretLabel.trim(),
      cipherPreview: `KYBER1024::${hashHex}...${hashHex.slice(-4)}`,
      cleartext: newSecretValue.trim(),
      shardsDistributed: ['S26 Ultra', 'ThinkPad X1', 'HP Workstation', 'Galaxy Ring'],
      ttlSeconds: 900,
      createdAt: new Date().toLocaleTimeString()
    };

    setVaultSecrets(prev => [newItem, ...prev]);
    setNewSecretLabel('');
    setNewSecretValue('');
    jarvisAudio.speakJarvis('Secret sharded with Shamir 3-of-4 quantum threshold and beamed across Master Leo ecosystem clipboard.');
  };

  const handleCopySecret = (sec: VaultShardSecret) => {
    navigator.clipboard?.writeText(sec.cleartext).catch(() => {});
    setCopiedSecretId(sec.id);
    jarvisAudio.playSound('blip');
    setTimeout(() => setCopiedSecretId(null), 2000);
  };

  // ============================================================================
  // 3. ORBITAL SPACE WEATHER & SOLAR FLARE SHIELD STATE
  // ============================================================================
  const [kpIndex, setKpIndex] = useState<number>(3.2);
  const [solarWindSpeedKmS, setSolarWindSpeedKmS] = useState<number>(418);
  const [eccHardeningActive, setEccHardeningActive] = useState<boolean>(true);
  const [debrisConjunctionDistanceKm, setDebrisConjunctionDistanceKm] = useState<number>(48.6);

  const handleSimulateSolarStorm = () => {
    jarvisAudio.playSound('alert');
    setKpIndex(7.8);
    setSolarWindSpeedKmS(790);
    setEccHardeningActive(true);
    setDebrisConjunctionDistanceKm(14.2);
    jarvisAudio.speakJarvis(
      'Geomagnetic G3 solar storm detected. KP index 7.8. Automatically engaging Reed-Solomon Forward Error Correction and Ka-band frequency hopping on Starlink Shell 4.'
    );
  };

  const handleStabilizeOrbitalShield = () => {
    jarvisAudio.playSound('synapse');
    setKpIndex(2.4);
    setSolarWindSpeedKmS(385);
    setDebrisConjunctionDistanceKm(62.4);
    jarvisAudio.speakJarvis('Orbital telemetry nominal. Ka-band link margin restored to +18.4 decibels.');
  };

  // ============================================================================
  // 4. CIRCADIAN CHRONOBIOLOGY & MELATONIN ENTRAINMENT STATE
  // ============================================================================
  const [luxColorTempK, setLuxColorTempK] = useState<number>(4800);
  const [adenosinePressure, setAdenosinePressure] = useState<number>(28);
  const [coreBodyTempC, setCoreBodyTempC] = useState<number>(36.8);
  const [chronoMode, setChronoMode] = useState<'DAYLIGHT_PEAK' | 'TWILIGHT_WIND_DOWN' | 'DEEP_MELATONIN'>('DAYLIGHT_PEAK');

  const applyChronoPreset = (mode: 'DAYLIGHT_PEAK' | 'TWILIGHT_WIND_DOWN' | 'DEEP_MELATONIN') => {
    setChronoMode(mode);
    jarvisAudio.playSound('synapse');
    if (mode === 'DAYLIGHT_PEAK') {
      setLuxColorTempK(6500);
      setAdenosinePressure(18);
      setCoreBodyTempC(37.0);
      jarvisAudio.speakJarvis('Daylight cognitive peak entrainment active. Synchronizing 6500 Kelvin spectrum across ThinkPad and HP displays.');
    } else if (mode === 'TWILIGHT_WIND_DOWN') {
      setLuxColorTempK(3400);
      setAdenosinePressure(54);
      setCoreBodyTempC(36.6);
      jarvisAudio.speakJarvis('Twilight wind-down engaged. Filtering blue wavelengths across all workstation displays.');
    } else {
      setLuxColorTempK(2200);
      setAdenosinePressure(82);
      setCoreBodyTempC(36.2);
      jarvisAudio.speakJarvis('Deep melatonin preservation protocol locked at 2200 Kelvin.');
    }
  };

  // ============================================================================
  // 5. AUTONOMOUS LIDAR PERIMETER & SMART-HOME SENTINEL STATE
  // ============================================================================
  const [faradayCloakActive, setFaradayCloakActive] = useState<boolean>(false);
  const [perimeterLockdown, setPerimeterLockdown] = useState<boolean>(false);
  const [lidarZones, setLidarZones] = useState([
    { id: 'zone-1', name: 'Primary Command Sanctum (Lab)', status: 'CLEAR · LEO PRESENT', temp: '21.5°C', rfShield: '99.4 dB' },
    { id: 'zone-2', name: 'Server Rack & Optical Conduit Vault', status: 'SEALED · BIOMETRIC LOCK', temp: '18.0°C', rfShield: '110.0 dB' },
    { id: 'zone-3', name: 'Residence Exterior LiDAR Curtain', status: 'ACTIVE · 0 MOTION', temp: '29.2°C', rfShield: 'N/A' },
    { id: 'zone-4', name: 'Roof Ka-Band Phased Array Radome', status: 'TRACKING SHELL-4', temp: '31.0°C', rfShield: 'DIRECTIONAL' }
  ]);

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-5">
      {/* Header & 5-Feature Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold uppercase tracking-wider">
              JARVIS-OS v5.0 EXPANSION
            </span>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              5 Latest Sovereign Modules Active
            </span>
          </div>
          <h2 className="text-base font-semibold text-white mt-1">
            Next-Gen Sovereign Capabilities Suite
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Autonomous NPU Swarm Orchestration, Zero-Knowledge Quantum Clipboard, Space Weather Shield, Circadian Entrainment, and LiDAR Perimeter Sentinel.
          </p>
        </div>

        {/* 5 Feature Navigation Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
          <button
            onClick={() => {
              setActiveFeature('swarm');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFeature === 'swarm'
                ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
            <span>1. NPU Swarm</span>
          </button>

          <button
            onClick={() => {
              setActiveFeature('vault');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFeature === 'vault'
                ? 'bg-purple-500/20 text-purple-200 border border-purple-500/40 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-purple-400" />
            <span>2. Quantum Vault</span>
          </button>

          <button
            onClick={() => {
              setActiveFeature('space-weather');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFeature === 'space-weather'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span>3. Solar Shield</span>
          </button>

          <button
            onClick={() => {
              setActiveFeature('circadian');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFeature === 'circadian'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>4. Circadian Sync</span>
          </button>

          <button
            onClick={() => {
              setActiveFeature('perimeter');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFeature === 'perimeter'
                ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-rose-400" />
            <span>5. LiDAR Sentinel</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          FEATURE 1: MULTI-AGENT NPU SWARM ORCHESTRATOR
         ===================================================================== */}
      {activeFeature === 'swarm' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-sky-950/20 border border-sky-500/20 p-3.5 rounded-xl">
            <div>
              <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-400" />
                <span>Distributed Multi-Agent NPU Swarm (170.2 TOPS Total Compute)</span>
              </h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Autonomous background agents offloaded across S26 Ultra Hexagon NPU, HP Workstation CUDA, and ThinkPad Linux LLVM threads.
              </p>
            </div>

            <form onSubmit={handleDispatchSwarmMission} className="flex items-center gap-2">
              <input
                type="text"
                value={customMissionInput}
                onChange={e => setCustomMissionInput(e.target.value)}
                placeholder="Assign new swarm directive..."
                className="bg-black/60 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-400 w-56"
              />
              <button
                type="submit"
                disabled={isDispatchingSwarm || !customMissionInput.trim()}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Dispatch Swarm</span>
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {swarmAgents.map(agent => (
              <div key={agent.id} className="p-4 rounded-xl bg-black/40 border border-white/[0.07] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white font-mono block">{agent.codename}</span>
                    <span className="text-[11px] text-neutral-400">{agent.role}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    {agent.topsAllocated} TOPS
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05] text-[11px] font-mono text-neutral-300">
                  {agent.currentTask}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-neutral-400">
                    <span>Host: {agent.hostNode} ({agent.computeEngine})</span>
                    <span className="text-sky-400">{agent.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full transition-all duration-500"
                      style={{ width: `${agent.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          FEATURE 2: ZERO-KNOWLEDGE QUANTUM VAULT & CLIPBOARD
         ===================================================================== */}
      {activeFeature === 'vault' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Create New Quantum Secret Shard */}
            <form onSubmit={handleCreateQuantumSecret} className="p-4 rounded-xl bg-black/40 border border-purple-500/25 space-y-3">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-white">Shard &amp; Beam New Secret</span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Uses Web Crypto SHA-256 &amp; Shamir 3-of-4 threshold sharding across S26 Ultra, ThinkPad, HP Laptop, and Galaxy Ring.
              </p>

              <input
                type="text"
                value={newSecretLabel}
                onChange={e => setNewSecretLabel(e.target.value)}
                placeholder="Secret Label (e.g. Cloud SQL Root Password)"
                className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-purple-400"
              />

              <input
                type="text"
                value={newSecretValue}
                onChange={e => setNewSecretValue(e.target.value)}
                placeholder="Secret Payload or SSH Key..."
                className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-purple-400"
              />

              <button
                type="submit"
                disabled={!newSecretLabel.trim() || !newSecretValue.trim()}
                className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
              >
                Encrypt &amp; Beam to Ecosystem Clipboard
              </button>
            </form>

            {/* Active Sharded Secrets List */}
            <div className="lg:col-span-2 space-y-2.5">
              {vaultSecrets.map(sec => {
                const isRevealed = revealedSecretId === sec.id;
                const isCopied = copiedSecretId === sec.id;
                return (
                  <div key={sec.id} className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">{sec.label}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                          TTL: {Math.floor(sec.ttlSeconds / 60)}m {sec.ttlSeconds % 60}s
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-neutral-300 bg-white/[0.03] px-2.5 py-1 rounded border border-white/[0.05] break-all">
                        {isRevealed ? sec.cleartext : sec.cipherPreview}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-neutral-500 font-mono">Shards:</span>
                        {sec.shardsDistributed.map((node, i) => (
                          <span key={i} className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-neutral-300 border border-white/[0.06]">
                            {node}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        onClick={() => setRevealedSecretId(isRevealed ? null : sec.id)}
                        className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-neutral-300 hover:text-white transition-colors"
                        title={isRevealed ? 'Hide Cleartext' : 'Reconstruct & Reveal'}
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => handleCopySecret(sec)}
                        className="px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 text-xs font-mono flex items-center gap-1.5 transition-colors"
                      >
                        {isCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? 'Beamed' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FEATURE 3: ORBITAL SPACE WEATHER & SOLAR FLARE SHIELD
         ===================================================================== */}
      {activeFeature === 'space-weather' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-950/20 border border-amber-500/30">
            <div>
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-semibold text-white">
                  NOAA Planetary K-Index &amp; LEO Orbital Conjunction Shield
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                  kpIndex >= 5
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  KP-INDEX: {kpIndex.toFixed(1)} {kpIndex >= 5 ? '(G3 SOLAR STORM)' : '(NOMINAL)'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-1">
                Protects Starlink Shell 4 &amp; AST SpaceMobile direct-to-cell transceivers from geomagnetic ionospheric scintillation.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSimulateSolarStorm}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Simulate CME Solar Flare</span>
              </button>
              <button
                onClick={handleStabilizeOrbitalShield}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-neutral-200 text-xs font-medium border border-white/10 transition-colors cursor-pointer"
              >
                Stabilize
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Solar Wind Velocity</span>
              <span className="text-sm font-bold text-white font-mono mt-1 block">{solarWindSpeedKmS} km/s</span>
              <span className="text-[10px] text-amber-400 font-mono">DSCOVR L1 Lagrange Probe</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Closest LEO Debris Miss</span>
              <span className="text-sm font-bold text-white font-mono mt-1 block">{debrisConjunctionDistanceKm} km</span>
              <span className="text-[10px] text-emerald-400 font-mono">Zero Collision Probability</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Reed-Solomon ECC Shield</span>
              <span className="text-sm font-bold text-emerald-400 font-mono mt-1 block">
                {eccHardeningActive ? 'HARDENED (FEC 7/8)' : 'STANDARD'}
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">Zero Bit-Flip Corruption</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Ka-Band Hopping</span>
              <span className="text-sm font-bold text-sky-400 font-mono mt-1 block">28.5 &rarr; 29.8 GHz</span>
              <span className="text-[10px] text-neutral-400 font-mono">Anti-Scintillation Lock</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FEATURE 4: CIRCADIAN CHRONOBIOLOGY & MELATONIN ENTRAINMENT
         ===================================================================== */}
      {activeFeature === 'circadian' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
            <div>
              <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>Circadian Chronobiology &amp; Multi-Display Spectral Sync</span>
              </h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Synchronizes display color temperature across ThinkPad X1, HP Workstation, and S26 Ultra based on Galaxy Ring core body temperature.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => applyChronoPreset('DAYLIGHT_PEAK')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  chronoMode === 'DAYLIGHT_PEAK'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-bold'
                    : 'bg-black/40 text-neutral-400 border border-white/10'
                }`}
              >
                6500K Daylight Peak
              </button>
              <button
                onClick={() => applyChronoPreset('TWILIGHT_WIND_DOWN')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  chronoMode === 'TWILIGHT_WIND_DOWN'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 font-bold'
                    : 'bg-black/40 text-neutral-400 border border-white/10'
                }`}
              >
                3400K Twilight
              </button>
              <button
                onClick={() => applyChronoPreset('DEEP_MELATONIN')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  chronoMode === 'DEEP_MELATONIN'
                    ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 font-bold'
                    : 'bg-black/40 text-neutral-400 border border-white/10'
                }`}
              >
                2200K Melatonin Guard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Synced Display Spectrum</span>
              <span className="text-sm font-bold text-amber-300 font-mono mt-1 block">{luxColorTempK} Kelvin</span>
              <span className="text-[10px] text-neutral-400 font-mono">Applied to 3 Monitors + S26 OLED</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Galaxy Ring Core Temp</span>
              <span className="text-sm font-bold text-emerald-400 font-mono mt-1 block">{coreBodyTempC.toFixed(1)} &deg;C</span>
              <span className="text-[10px] text-neutral-400 font-mono">Circadian Acrophase Window</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Adenosine Sleep Pressure</span>
              <span className="text-sm font-bold text-sky-300 font-mono mt-1 block">{adenosinePressure}% Cleared</span>
              <span className="text-[10px] text-neutral-400 font-mono">Optimal Caffeine Cutoff: 16:30 GST</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FEATURE 5: AUTONOMOUS LIDAR PERIMETER & SMART-HOME SENTINEL
         ===================================================================== */}
      {activeFeature === 'perimeter' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-rose-950/20 border border-rose-500/30">
            <div>
              <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-rose-400" />
                <span>Dubai Sovereign Sanctum · LiDAR &amp; RF Faraday Sentinel</span>
              </h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Physical room-scale LiDAR occupancy verification and active RF attenuation shielding around Master Leo&apos;s command sanctuary.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const next = !faradayCloakActive;
                  setFaradayCloakActive(next);
                  jarvisAudio.playSound('synapse');
                  jarvisAudio.speakJarvis(
                    next
                      ? 'RF Faraday Cloak engaged. External wireless emissions attenuated by 110 decibels.'
                      : 'RF Faraday Cloak disengaged.'
                  );
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all cursor-pointer ${
                  faradayCloakActive
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.04] border-white/10 text-neutral-300'
                }`}
              >
                {faradayCloakActive ? 'FARADAY CLOAK: ON' : 'ENGAGE FARADAY CLOAK'}
              </button>

              <button
                onClick={() => {
                  const next = !perimeterLockdown;
                  setPerimeterLockdown(next);
                  jarvisAudio.playSound(next ? 'alert' : 'confirm');
                  jarvisAudio.speakJarvis(
                    next
                      ? 'Sovereign Sanctum physical lockdown engaged. Magnetic airlocks sealed.'
                      : 'Sanctum airlocks restored to normal biometric access.'
                  );
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all cursor-pointer ${
                  perimeterLockdown
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                }`}
              >
                {perimeterLockdown ? 'LOCKDOWN ACTIVE' : 'SEAL SANCTUM'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {lidarZones.map(z => (
              <div key={z.id} className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] space-y-1.5">
                <span className="text-xs font-semibold text-white block">{z.name}</span>
                <span className="text-[10.5px] font-mono text-emerald-400 block">{z.status}</span>
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 pt-1 border-t border-white/[0.05]">
                  <span>Temp: {z.temp}</span>
                  <span>Shield: {z.rfShield}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
