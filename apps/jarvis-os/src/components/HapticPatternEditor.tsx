import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Vibrate,
  Play,
  Square,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Sliders,
  Radio,
  Brain,
  ShieldAlert,
  Terminal,
  Fingerprint,
  Watch,
  CircleDot,
  Smartphone,
  Sparkles
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export type EcosystemAlertType =
  | 'SOVEREIGN_AUTH_REQUIRED'
  | 'SATELLITE_HANDOVER_NTN'
  | 'NEURAL_OVERLOAD_GUARD'
  | 'QUANTUM_SECURITY_LOCK'
  | 'CODE_BUILD_VERIFIED';

export interface HapticPulseSegment {
  id: string;
  type: 'PULSE' | 'PAUSE';
  durationMs: number;
}

export interface HapticAlertProfile {
  alertType: EcosystemAlertType;
  title: string;
  subtitle: string;
  targetDevices: string[];
  intensityPercent: number;
  lraFrequencyHz: number;
  segments: HapticPulseSegment[];
  enabled: boolean;
  lastTestedAt: string | null;
}

const STORAGE_KEY = 'jarvis_adaptive_hud_haptic_profiles_v1';

const DEFAULT_HAPTIC_PROFILES: HapticAlertProfile[] = [
  {
    alertType: 'SOVEREIGN_AUTH_REQUIRED',
    title: 'Sovereign Authorization ("Ask Before Do")',
    subtitle: 'Double-pinch confirmation pulse on Samsung Galaxy Ring before executing staged commands',
    targetDevices: ['Samsung Galaxy Ring', 'Galaxy Fitband 3'],
    intensityPercent: 85,
    lraFrequencyHz: 145,
    enabled: true,
    lastTestedAt: null,
    segments: [
      { id: 's1', type: 'PULSE', durationMs: 120 },
      { id: 's2', type: 'PAUSE', durationMs: 70 },
      { id: 's3', type: 'PULSE', durationMs: 220 },
      { id: 's4', type: 'PAUSE', durationMs: 90 },
      { id: 's5', type: 'PULSE', durationMs: 120 }
    ]
  },
  {
    alertType: 'SATELLITE_HANDOVER_NTN',
    title: 'Starlink LEO Satellite Handover & Failover',
    subtitle: 'Tactile orbital lock sequence when switching between Terrestrial Fiber and Starlink Shell 4',
    targetDevices: ['Samsung Galaxy S26 Ultra', 'Galaxy Fitband 3'],
    intensityPercent: 90,
    lraFrequencyHz: 110,
    enabled: true,
    lastTestedAt: null,
    segments: [
      { id: 's1', type: 'PULSE', durationMs: 80 },
      { id: 's2', type: 'PAUSE', durationMs: 50 },
      { id: 's3', type: 'PULSE', durationMs: 80 },
      { id: 's4', type: 'PAUSE', durationMs: 120 },
      { id: 's5', type: 'PULSE', durationMs: 320 }
    ]
  },
  {
    alertType: 'NEURAL_OVERLOAD_GUARD',
    title: 'Cognitive Overload & Stress Attenuation Alert',
    subtitle: 'Gentle restorative entrainment pulse when autonomic stress marker exceeds 35%',
    targetDevices: ['Samsung Galaxy Ring', 'Galaxy Fitband 3', 'Galaxy Buds 3 FE'],
    intensityPercent: 60,
    lraFrequencyHz: 75,
    enabled: true,
    lastTestedAt: null,
    segments: [
      { id: 's1', type: 'PULSE', durationMs: 260 },
      { id: 's2', type: 'PAUSE', durationMs: 180 },
      { id: 's3', type: 'PULSE', durationMs: 260 }
    ]
  },
  {
    alertType: 'QUANTUM_SECURITY_LOCK',
    title: 'Post-Quantum Kyber-1024 Security Interlock',
    subtitle: 'High-priority staccato alert on unauthorized handshake attempt or key rotation lock',
    targetDevices: ['Samsung Galaxy Ring', 'Samsung Galaxy S26 Ultra', 'Galaxy Fitband 3'],
    intensityPercent: 100,
    lraFrequencyHz: 185,
    enabled: true,
    lastTestedAt: null,
    segments: [
      { id: 's1', type: 'PULSE', durationMs: 90 },
      { id: 's2', type: 'PAUSE', durationMs: 45 },
      { id: 's3', type: 'PULSE', durationMs: 90 },
      { id: 's4', type: 'PAUSE', durationMs: 45 },
      { id: 's5', type: 'PULSE', durationMs: 90 },
      { id: 's6', type: 'PAUSE', durationMs: 80 },
      { id: 's7', type: 'PULSE', durationMs: 280 }
    ]
  },
  {
    alertType: 'CODE_BUILD_VERIFIED',
    title: 'Code Mode LLVM Compilation Verified',
    subtitle: 'Crisp confirmation tap when Rust/C++ kernel binaries pass verification with 0 errors',
    targetDevices: ['Samsung Galaxy Ring', 'Lenovo ThinkPad X1 Extreme'],
    intensityPercent: 75,
    lraFrequencyHz: 130,
    enabled: true,
    lastTestedAt: null,
    segments: [
      { id: 's1', type: 'PULSE', durationMs: 70 },
      { id: 's2', type: 'PAUSE', durationMs: 60 },
      { id: 's3', type: 'PULSE', durationMs: 160 }
    ]
  }
];

interface HapticPatternEditorProps {
  isMuted?: boolean;
  pendingActionsCount?: number;
  satelliteMode?: string;
  gammaPower?: number;
}

export const HapticPatternEditor: React.FC<HapticPatternEditorProps> = ({
  isMuted = false,
  pendingActionsCount = 0,
  satelliteMode = 'auto-failover',
  gammaPower = 88.6
}) => {
  const [profiles, setProfiles] = useState<HapticAlertProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === DEFAULT_HAPTIC_PROFILES.length) {
          return parsed;
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    return DEFAULT_HAPTIC_PROFILES;
  });

  const [selectedAlertType, setSelectedAlertType] = useState<EcosystemAlertType>('SOVEREIGN_AUTH_REQUIRED');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [rawPatternInput, setRawPatternInput] = useState<string>('');

  const playbackTimersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeProfile = profiles.find((p) => p.alertType === selectedAlertType) || profiles[0];

  // Sync raw pattern input string whenever activeProfile changes
  useEffect(() => {
    const arr = activeProfile.segments.map((s) => s.durationMs);
    setRawPatternInput(arr.join(', '));
  }, [activeProfile]);

  // Persist profiles to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore storage quota errors
    }
  }, [profiles]);

  const stopPlayback = useCallback(() => {
    playbackTimersRef.current.forEach((id) => window.clearTimeout(id));
    playbackTimersRef.current = [];
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore if unsupported
      }
    }
    setIsPlaying(false);
    setActiveSegmentIndex(null);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  // Synthesize LRA tactile vibration pulse via Web Audio API + hardware navigator.vibrate
  const playTactileTone = useCallback(
    (durationMs: number, freqHz: number, intensityPct: number) => {
      if (isMuted) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }

        const now = ctx.currentTime;
        const durationSec = durationMs / 1000;

        // Primary Linear Resonant Actuator (LRA) fundamental carrier
        const osc = ctx.createOscillator();
        const harmonicOsc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqHz, now);

        harmonicOsc.type = 'triangle';
        harmonicOsc.frequency.setValueAtTime(freqHz * 2, now);

        const maxGain = Math.max(0.02, (intensityPct / 100) * 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(maxGain, now + 0.012);
        gain.gain.setValueAtTime(maxGain, Math.max(now + 0.012, now + durationSec - 0.015));
        gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

        osc.connect(gain);
        harmonicOsc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        harmonicOsc.start(now);
        osc.stop(now + durationSec + 0.01);
        harmonicOsc.stop(now + durationSec + 0.01);
      } catch {
        // ignore audio errors
      }
    },
    [isMuted]
  );

  // Execute & test a haptic sequence with real-time segment highlighting
  const handleTestSequence = useCallback(
    (profileToTest: HapticAlertProfile = activeProfile) => {
      stopPlayback();
      setIsPlaying(true);

      const patternArray = profileToTest.segments.map((s) => s.durationMs);
      const hardwareVibrateSupported = typeof navigator !== 'undefined' && 'vibrate' in navigator;

      if (hardwareVibrateSupported) {
        try {
          navigator.vibrate(patternArray);
        } catch {
          // ignore if blocked by browser
        }
      }

      let elapsedMs = 0;
      profileToTest.segments.forEach((seg, idx) => {
        const startTimer = window.setTimeout(() => {
          setActiveSegmentIndex(idx);
          if (seg.type === 'PULSE') {
            playTactileTone(
              seg.durationMs,
              profileToTest.lraFrequencyHz,
              profileToTest.intensityPercent
            );
          }
        }, elapsedMs);
        playbackTimersRef.current.push(startTimer);
        elapsedMs += seg.durationMs;
      });

      const endTimer = window.setTimeout(() => {
        setIsPlaying(false);
        setActiveSegmentIndex(null);
        const nowStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setProfiles((prev) =>
          prev.map((p) =>
            p.alertType === profileToTest.alertType ? { ...p, lastTestedAt: nowStr } : p
          )
        );
        setStatusBanner(
          `Tested "${profileToTest.title}" ([${patternArray.join(', ')}] ms @ ${profileToTest.lraFrequencyHz}Hz)`
        );
      }, elapsedMs + 40);

      playbackTimersRef.current.push(endTimer);
    },
    [activeProfile, playTactileTone, stopPlayback]
  );

  const updateActiveProfile = (updater: (profile: HapticAlertProfile) => HapticAlertProfile) => {
    setProfiles((prev) =>
      prev.map((p) => (p.alertType === activeProfile.alertType ? updater(p) : p))
    );
  };

  const handleSegmentDurationChange = (segId: string, durationMs: number) => {
    const clamped = Math.max(20, Math.min(1000, durationMs));
    updateActiveProfile((p) => ({
      ...p,
      segments: p.segments.map((s) => (s.id === segId ? { ...s, durationMs: clamped } : s))
    }));
  };

  const handleAddSegment = (type: 'PULSE' | 'PAUSE') => {
    jarvisAudio.playSound('blip');
    updateActiveProfile((p) => ({
      ...p,
      segments: [
        ...p.segments,
        {
          id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          type,
          durationMs: type === 'PULSE' ? 140 : 80
        }
      ]
    }));
  };

  const handleRemoveSegment = (segId: string) => {
    if (activeProfile.segments.length <= 1) return;
    jarvisAudio.playSound('blip');
    updateActiveProfile((p) => ({
      ...p,
      segments: p.segments.filter((s) => s.id !== segId)
    }));
  };

  const handleApplyRawPattern = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = rawPatternInput
      .split(',')
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 20 && n <= 1500);

    if (nums.length === 0) return;
    jarvisAudio.playSound('confirm');
    const newSegments: HapticPulseSegment[] = nums.map((dur, idx) => ({
      id: `raw-${Date.now()}-${idx}`,
      type: idx % 2 === 0 ? 'PULSE' : 'PAUSE',
      durationMs: dur
    }));

    updateActiveProfile((p) => ({
      ...p,
      segments: newSegments
    }));
    setStatusBanner(`Applied custom [${nums.join(', ')}] ms vibration array to ${activeProfile.title}.`);
  };

  const handleApplyPresetTemplate = (
    name: string,
    durations: number[],
    freqHz: number,
    intensity: number
  ) => {
    jarvisAudio.playSound('blip');
    const newSegments: HapticPulseSegment[] = durations.map((dur, idx) => ({
      id: `tpl-${Date.now()}-${idx}`,
      type: idx % 2 === 0 ? 'PULSE' : 'PAUSE',
      durationMs: dur
    }));
    updateActiveProfile((p) => ({
      ...p,
      lraFrequencyHz: freqHz,
      intensityPercent: intensity,
      segments: newSegments
    }));
    setStatusBanner(`Loaded "${name}" cadence template into ${activeProfile.title}.`);
  };

  const handleResetProfile = () => {
    const def = DEFAULT_HAPTIC_PROFILES.find((d) => d.alertType === activeProfile.alertType);
    if (!def) return;
    jarvisAudio.playSound('blip');
    updateActiveProfile(() => ({ ...def }));
    setStatusBanner(`Reset ${def.title} to default sovereign factory cadence.`);
  };

  const getAlertIcon = (type: EcosystemAlertType) => {
    switch (type) {
      case 'SOVEREIGN_AUTH_REQUIRED':
        return <Fingerprint className="w-4 h-4 text-amber-400" />;
      case 'SATELLITE_HANDOVER_NTN':
        return <Radio className="w-4 h-4 text-sky-400" />;
      case 'NEURAL_OVERLOAD_GUARD':
        return <Brain className="w-4 h-4 text-purple-400" />;
      case 'QUANTUM_SECURITY_LOCK':
        return <ShieldAlert className="w-4 h-4 text-emerald-400" />;
      case 'CODE_BUILD_VERIFIED':
        return <Terminal className="w-4 h-4 text-indigo-400" />;
    }
  };

  const totalSequenceMs = activeProfile.segments.reduce((acc, s) => acc + s.durationMs, 0);
  const pulseCount = activeProfile.segments.filter((s) => s.type === 'PULSE').length;

  return (
    <div className="clean-panel rounded-xl p-4 md:p-5 border border-white/[0.08] space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-xl border transition-all ${
              isPlaying
                ? 'bg-sky-500/25 border-sky-400 text-sky-300 scale-105 shadow-[0_0_18px_rgba(56,189,248,0.4)]'
                : 'bg-sky-950/40 border-sky-500/30 text-sky-400'
            }`}
          >
            <Vibrate className={`w-4 h-4 ${isPlaying ? 'animate-bounce' : ''}`} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Adaptive HUD · Haptic Pattern Editor &amp; Actuator Sequencer
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-950/60 border border-sky-500/30 text-sky-300">
                LRA + WEB VIBRATION API
              </span>
              {isPlaying && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 animate-pulse">
                  TRANSMITTING TACTILE PULSE...
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Define and test custom vibration sequences (`[pulse, pause, ...]`) for specific ecosystem alerts across Samsung Galaxy Ring, Fitband 3, and S26 Ultra.
            </p>
          </div>
        </div>

        {/* Live Ecosystem Alert Context Indicators */}
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/[0.06] text-zinc-300">
            Auth Queue: <strong className="text-amber-300">{pendingActionsCount} Pending</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/[0.06] text-zinc-300">
            NTN Mode: <strong className="text-sky-300">{satelliteMode}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/[0.06] text-zinc-300">
            Gamma: <strong className="text-purple-300">{gammaPower}%</strong>
          </span>
        </div>
      </div>

      {statusBanner && (
        <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/30 text-sky-200 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="font-mono text-[11px]">{statusBanner}</span>
          </div>
          <button
            onClick={() => setStatusBanner(null)}
            className="text-[10px] font-mono text-zinc-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Alert Selector (Left) + Visual Sequence Editor & Tester (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Ecosystem Alert Selector List */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 px-1">
            <span>ECOSYSTEM ALERT TRIGGERS (5)</span>
            <span>CLICK TO CONFIGURE</span>
          </div>

          <div className="space-y-2">
            {profiles.map((prof) => {
              const isSelected = prof.alertType === selectedAlertType;
              const arrStr = prof.segments.map((s) => s.durationMs).join('·');
              return (
                <div
                  key={prof.alertType}
                  onClick={() => {
                    setSelectedAlertType(prof.alertType);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-sky-950/35 border-sky-400/50 shadow-[0_0_15px_rgba(56,189,248,0.12)]'
                      : 'bg-black/40 border-white/[0.06] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {getAlertIcon(prof.alertType)}
                      <span className="text-xs font-semibold text-white truncate">
                        {prof.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAlertType(prof.alertType);
                          handleTestSequence(prof);
                        }}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[10px] font-mono flex items-center gap-1 transition-colors"
                        title="Test this alert's haptic sequence immediately"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Test</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-1">
                    {prof.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-white/[0.05] text-[10px] font-mono text-zinc-400">
                    <span className="truncate max-w-[200px]" title={arrStr}>
                      Seq: <strong className="text-zinc-200">[{arrStr}] ms</strong>
                    </span>
                    <span>
                      {prof.lraFrequencyHz}Hz · {prof.intensityPercent}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Alert Haptic Sequence Builder & Live Actuator Tester */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-black/40 border border-white/[0.08] flex flex-col justify-between space-y-4">
          {/* Active Profile Header & Primary Test Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
            <div>
              <div className="flex items-center gap-2">
                {getAlertIcon(activeProfile.alertType)}
                <h4 className="text-xs font-bold text-white">
                  {activeProfile.title}
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {activeProfile.targetDevices.map((dev) => (
                  <span
                    key={dev}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px] font-mono text-zinc-300"
                  >
                    {dev.includes('Ring') ? (
                      <CircleDot className="w-2.5 h-2.5 text-sky-400" />
                    ) : dev.includes('Fitband') ? (
                      <Watch className="w-2.5 h-2.5 text-emerald-400" />
                    ) : (
                      <Smartphone className="w-2.5 h-2.5 text-purple-400" />
                    )}
                    {dev}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {isPlaying ? (
                <button
                  onClick={stopPlayback}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/40 border border-red-500/40 text-red-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Pulse</span>
                </button>
              ) : (
                <button
                  onClick={() => handleTestSequence(activeProfile)}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Test Haptic Sequence</span>
                </button>
              )}

              <button
                onClick={handleResetProfile}
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors"
                title="Reset alert pattern to factory sovereign default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Actuator Intensity & LRA Resonant Frequency Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-black/50 border border-white/[0.06]">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-zinc-400 flex items-center gap-1">
                  <Sliders className="w-3 h-3 text-sky-400" />
                  Actuator Intensity:
                </span>
                <span className="text-sky-300 font-bold">{activeProfile.intensityPercent}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={activeProfile.intensityPercent}
                onChange={(e) =>
                  updateActiveProfile((p) => ({
                    ...p,
                    intensityPercent: Number(e.target.value)
                  }))
                }
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-zinc-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-purple-400" />
                  LRA Carrier Frequency:
                </span>
                <span className="text-purple-300 font-bold">{activeProfile.lraFrequencyHz} Hz</span>
              </div>
              <input
                type="range"
                min={45}
                max={220}
                step={5}
                value={activeProfile.lraFrequencyHz}
                onChange={(e) =>
                  updateActiveProfile((p) => ({
                    ...p,
                    lraFrequencyHz: Number(e.target.value)
                  }))
                }
                className="w-full accent-purple-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Visual Waveform Timeline Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>VISUAL HAPTIC WAVEFORM TIMELINE ({pulseCount} PULSES)</span>
              <span>TOTAL DURATION: {totalSequenceMs} ms</span>
            </div>

            <div className="h-14 w-full rounded-xl bg-black/70 border border-white/[0.08] p-2 flex items-end gap-1 overflow-x-auto">
              {activeProfile.segments.map((seg, idx) => {
                const isCurrent = activeSegmentIndex === idx;
                const widthPct = Math.max(8, Math.round((seg.durationMs / Math.max(1, totalSequenceMs)) * 100));
                const heightPct =
                  seg.type === 'PULSE' ? Math.max(35, activeProfile.intensityPercent) : 18;

                return (
                  <div
                    key={seg.id}
                    style={{ width: `${widthPct}%`, height: `${heightPct}%` }}
                    className={`rounded-md transition-all flex flex-col items-center justify-center px-1 min-w-[44px] border ${
                      seg.type === 'PULSE'
                        ? isCurrent
                          ? 'bg-sky-400 border-white text-slate-950 font-bold scale-105 shadow-[0_0_15px_rgba(56,189,248,0.8)]'
                          : 'bg-sky-500/30 border-sky-400/50 text-sky-200'
                        : isCurrent
                        ? 'bg-zinc-700 border-zinc-400 text-white'
                        : 'bg-white/[0.03] border-white/10 border-dashed text-zinc-500'
                    }`}
                    title={`${seg.type}: ${seg.durationMs} ms`}
                  >
                    <span className="text-[9px] font-mono uppercase leading-none">
                      {seg.type === 'PULSE' ? 'VIB' : 'GAP'}
                    </span>
                    <span className="text-[10px] font-mono font-semibold leading-tight mt-0.5">
                      {seg.durationMs}ms
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Segment Duration Sliders + Add/Remove Segment */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-zinc-400">
                SEQUENCE SEGMENTS (ADJUST DURATION MS):
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleAddSegment('PULSE')}
                  className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[10px] font-mono flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Pulse</span>
                </button>
                <button
                  onClick={() => handleAddSegment('PAUSE')}
                  className="px-2 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 text-[10px] font-mono flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Pause</span>
                </button>
              </div>
            </div>

            <div className="max-h-[150px] overflow-y-auto space-y-1.5 pr-1">
              {activeProfile.segments.map((seg, idx) => (
                <div
                  key={seg.id}
                  className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-3 text-xs font-mono ${
                    activeSegmentIndex === idx
                      ? 'bg-sky-950/50 border-sky-400'
                      : 'bg-black/40 border-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-[95px]">
                    <span className="text-[10px] text-zinc-500">#{idx + 1}</span>
                    <button
                      onClick={() =>
                        updateActiveProfile((p) => ({
                          ...p,
                          segments: p.segments.map((s) =>
                            s.id === seg.id
                              ? { ...s, type: s.type === 'PULSE' ? 'PAUSE' : 'PULSE' }
                              : s
                          )
                        }))
                      }
                      className={`px-1.5 py-0.5 rounded text-[10px] border ${
                        seg.type === 'PULSE'
                          ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                          : 'bg-white/[0.04] border-white/10 text-zinc-400'
                      }`}
                      title="Click to toggle between Pulse and Pause"
                    >
                      {seg.type}
                    </button>
                  </div>

                  <input
                    type="range"
                    min={20}
                    max={800}
                    step={10}
                    value={seg.durationMs}
                    onChange={(e) => handleSegmentDurationChange(seg.id, Number(e.target.value))}
                    className="flex-1 accent-sky-400 cursor-pointer"
                  />

                  <span className="text-[11px] text-white w-14 text-right">
                    {seg.durationMs} ms
                  </span>

                  <button
                    onClick={() => handleRemoveSegment(seg.id)}
                    disabled={activeProfile.segments.length <= 1}
                    className="text-zinc-500 hover:text-red-400 disabled:opacity-30 transition-colors"
                    title="Remove segment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Templates & Direct Array Input */}
          <div className="pt-2 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-zinc-500">Presets:</span>
              {[
                { label: 'Ring Pinch', seq: [100, 50, 180], freq: 145, int: 85 },
                { label: 'SOS Burst', seq: [80, 40, 80, 40, 80, 100, 260], freq: 175, int: 95 },
                { label: 'Synapse Wave', seq: [220, 120, 220], freq: 80, int: 65 }
              ].map((tpl) => (
                <button
                  key={tpl.label}
                  onClick={() =>
                    handleApplyPresetTemplate(tpl.label, tpl.seq, tpl.freq, tpl.int)
                  }
                  className="px-2 py-0.5 rounded bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-[10px] font-mono text-zinc-300 hover:text-white transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleApplyRawPattern} className="flex items-center gap-1.5">
              <input
                type="text"
                value={rawPatternInput}
                onChange={(e) => setRawPatternInput(e.target.value)}
                placeholder="120, 60, 240"
                className="w-36 bg-black/60 border border-white/10 rounded px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-sky-400"
                title="Comma-separated millisecond durations [pulse, pause, pulse...]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/10 border border-white/15 text-[10px] font-mono text-white transition-colors"
              >
                Apply Array
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
