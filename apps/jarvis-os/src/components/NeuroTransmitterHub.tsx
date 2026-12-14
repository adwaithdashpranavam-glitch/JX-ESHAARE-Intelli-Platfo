import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { 
  Brain, 
  Zap, 
  Activity, 
  Send, 
  Sparkles, 
  CheckCircle2, 
  Fingerprint,
  SunMedium,
  Volume2,
  VolumeX,
  HeartHandshake,
  History,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  PlusCircle,
  RotateCcw,
  Trash2,
  SlidersHorizontal,
  Clock,
  GitCompare,
  Layers,
  TrendingUp,
  AlertTriangle,
  Vibrate,
  BellRing,
  ShieldCheck,
  Bell,
  FileText,
  Download,
  Tag
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { ProactiveSyncEngine } from './ProactiveSyncEngine';
import { EmotionalStateSplineChart } from './EmotionalStateSplineChart';
import { CognitiveOverloadHeatmap } from './CognitiveOverloadHeatmap';
import { HrvNeuralOverlayChart } from './HrvNeuralOverlayChart';
import { NeuralMemoryArchive } from './NeuralMemoryArchive';
import { CognitiveResilienceModule } from './CognitiveResilienceModule';
import { TemporalSpectralHeatmap } from './TemporalSpectralHeatmap';
import { GalaxyRingHeartRateChart } from './GalaxyRingHeartRateChart';
import { DeepWorkSessionTimer } from './DeepWorkSessionTimer';
import { BiometricCorrelationReport } from './BiometricCorrelationReport';
import { WearableAlphaRechartsHub } from './WearableAlphaRechartsHub';
import { EmergencyOfflineVoiceEngine } from './EmergencyOfflineVoiceEngine';
import type { DeviceNode } from './DeviceEcosystemHub';

export interface NeuroState {
  subject: string;
  clearanceLevel: string;
  connectionState: 'SYNCED_OPTIMAL' | 'CALIBRATING' | 'DRIFT';
  brainwaves: {
    delta: { freq: string; power: number; desc: string };
    theta: { freq: string; power: number; desc: string };
    alpha: { freq: string; power: number; desc: string };
    beta: { freq: string; power: number; desc: string };
    gamma: { freq: string; power: number; desc: string };
  };
  neurotransmitters: {
    dopamine: { level: number; status: string; unit: string };
    acetylcholine: { level: number; status: string; unit: string };
    serotonin: { level: number; status: string; unit: string };
    gaba: { level: number; status: string; unit: string };
  };
  currentMentalFocus: string;
  thoughtIntentConfidence: number;
}

export type BiometricTriggerType =
  | 'LIVE_TELEMETRY'
  | 'FOCUS_SHIFT'
  | 'THOUGHT_INTENT'
  | 'STRESS_VARIANCE'
  | 'MODE_SWITCH'
  | 'MANUAL_MARKER';

export interface BiometricFluctuationEntry {
  id: string;
  timestampIso: string;
  timeFormatted: string;
  triggerType: BiometricTriggerType;
  triggerNote: string;
  mentalFocus: string;
  neuralMode: 'analytical' | 'empathetic';
  stressLevel: number;
  thoughtConfidence: number;
  dominantBand: 'GAMMA' | 'BETA' | 'ALPHA' | 'THETA' | 'DELTA';
  brainwaves: {
    delta: number;
    theta: number;
    alpha: number;
    beta: number;
    gamma: number;
  };
  neurotransmitters: {
    dopamine: number;
    acetylcholine: number;
    serotonin: number;
    gaba: number;
  };
  deltas: {
    alphaDelta: number;
    betaDelta: number;
    gammaDelta: number;
    dopamineDelta: number;
    stressDelta: number;
  };
}

export interface CriticalNeuroAlert {
  chemical: 'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba';
  label: string;
  currentLevel: number;
  thresholdLevel: number;
  unit: string;
  deficit: number;
  severity: 'CRITICAL' | 'WARNING';
  advisory: string;
  triggeredAt: string;
}

export interface DailyNeuroTargets {
  dopamine: number;
  acetylcholine: number;
}

interface NeuroTransmitterHubProps {
  neuroState: NeuroState;
  onTransmitThought: (thought: string) => Promise<void>;
  onFocusChange?: (newFocus: string) => void;
  onCriticalAlertsChange?: (alerts: CriticalNeuroAlert[]) => void;
  onUpdateNeurotransmitterLevel?: (
    chemical: 'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba',
    level: number
  ) => void;
  dailyTargets?: DailyNeuroTargets;
  onUpdateDailyTargets?: (targets: DailyNeuroTargets) => void;
  devices?: DeviceNode[];
}

const BIOMETRIC_LOG_STORAGE_KEY = 'jarvis_biometric_fluctuation_log_v1';
const DAILY_NEURO_TARGETS_STORAGE_KEY = 'jarvis_daily_neuro_targets_v1';

function getDominantBand(brainwaves: NeuroState['brainwaves']): 'GAMMA' | 'BETA' | 'ALPHA' | 'THETA' | 'DELTA' {
  const entries: Array<['GAMMA' | 'BETA' | 'ALPHA' | 'THETA' | 'DELTA', number]> = [
    ['GAMMA', brainwaves.gamma.power],
    ['BETA', brainwaves.beta.power],
    ['ALPHA', brainwaves.alpha.power],
    ['THETA', brainwaves.theta.power],
    ['DELTA', brainwaves.delta.power]
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export const NeuroTransmitterHub: React.FC<NeuroTransmitterHubProps> = ({
  neuroState,
  onTransmitThought,
  onFocusChange,
  onCriticalAlertsChange,
  onUpdateNeurotransmitterLevel,
  dailyTargets: propDailyTargets,
  onUpdateDailyTargets,
  devices = []
}) => {
  const [thoughtInput, setThoughtInput] = useState('');
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [lastTransmittedMsg, setLastTransmittedMsg] = useState<string | null>(null);

  // Daily Target Levels for Dopamine & Acetylcholine (persisted + synced with HUD)
  const [localDailyTargets, setLocalDailyTargets] = useState<DailyNeuroTargets>(() => {
    try {
      const saved = localStorage.getItem(DAILY_NEURO_TARGETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          typeof parsed?.dopamine === 'number' &&
          typeof parsed?.acetylcholine === 'number'
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return { dopamine: 92, acetylcholine: 95 };
  });

  const activeDailyTargets = propDailyTargets || localDailyTargets;

  const updateDailyTargets = useCallback(
    (next: DailyNeuroTargets) => {
      const clamped: DailyNeuroTargets = {
        dopamine: Number(Math.max(50, Math.min(120, next.dopamine)).toFixed(1)),
        acetylcholine: Number(Math.max(50, Math.min(120, next.acetylcholine)).toFixed(1))
      };
      setLocalDailyTargets(clamped);
      try {
        localStorage.setItem(DAILY_NEURO_TARGETS_STORAGE_KEY, JSON.stringify(clamped));
      } catch {
        // ignore storage errors
      }
      if (onUpdateDailyTargets) {
        onUpdateDailyTargets(clamped);
      }
    },
    [onUpdateDailyTargets]
  );

  // Adaptive Neural Personality & Dynamic Stress Response
  const [neuralMode, setNeuralMode] = useState<'analytical' | 'empathetic'>('analytical');
  const [stressLevel, setStressLevel] = useState<number>(24);
  const [isAmbientAudioActive, setIsAmbientAudioActive] = useState<boolean>(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  // Biometric Fluctuation History Log State
  const [fluctuationLog, setFluctuationLog] = useState<BiometricFluctuationEntry[]>(() => {
    try {
      const saved = localStorage.getItem(BIOMETRIC_LOG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    const now = new Date();
    const initialEntry: BiometricFluctuationEntry = {
      id: `bio-${now.getTime()}`,
      timestampIso: now.toISOString(),
      timeFormatted: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      triggerType: 'LIVE_TELEMETRY',
      triggerNote: 'Initial baseline synaptic telemetry lock',
      mentalFocus: neuroState.currentMentalFocus,
      neuralMode: 'analytical',
      stressLevel: 24,
      thoughtConfidence: neuroState.thoughtIntentConfidence,
      dominantBand: getDominantBand(neuroState.brainwaves),
      brainwaves: {
        delta: neuroState.brainwaves.delta.power,
        theta: neuroState.brainwaves.theta.power,
        alpha: neuroState.brainwaves.alpha.power,
        beta: neuroState.brainwaves.beta.power,
        gamma: neuroState.brainwaves.gamma.power
      },
      neurotransmitters: {
        dopamine: neuroState.neurotransmitters.dopamine.level,
        acetylcholine: neuroState.neurotransmitters.acetylcholine.level,
        serotonin: neuroState.neurotransmitters.serotonin.level,
        gaba: neuroState.neurotransmitters.gaba.level
      },
      deltas: {
        alphaDelta: 0,
        betaDelta: 0,
        gammaDelta: 0,
        dopamineDelta: 0,
        stressDelta: 0
      }
    };
    return [initialEntry];
  });

  const [selectedEntryId, setSelectedEntryId] = useState<string>(() =>
    fluctuationLog[0]?.id || ''
  );
  const [logSearchQuery, setLogSearchQuery] = useState<string>('');
  const [triggerFilter, setTriggerFilter] = useState<'ALL' | BiometricTriggerType>('ALL');
  const [bandFilter, setBandFilter] = useState<'ALL' | 'GAMMA' | 'BETA' | 'ALPHA' | 'THETA'>('ALL');
  const [isAutoRecording, setIsAutoRecording] = useState<boolean>(true);

  const prevFocusRef = useRef<string>(neuroState.currentMentalFocus);
  const prevWaveSigRef = useRef<string>(
    `${neuroState.brainwaves.alpha.power}-${neuroState.brainwaves.beta.power}-${neuroState.brainwaves.gamma.power}-${neuroState.neurotransmitters.dopamine.level}`
  );

  // Persist log to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(BIOMETRIC_LOG_STORAGE_KEY, JSON.stringify(fluctuationLog.slice(0, 120)));
    } catch {
      // ignore storage quota errors
    }
  }, [fluctuationLog]);

  // Append a new fluctuation data point correlated with the current mental focus
  const recordBiometricFluctuation = useCallback(
    (
      triggerType: BiometricTriggerType,
      triggerNote: string,
      overrideState?: {
        focus?: string;
        mode?: 'analytical' | 'empathetic';
        stress?: number;
      }
    ) => {
      const now = new Date();
      const focusToRecord = overrideState?.focus ?? neuroState.currentMentalFocus;
      const modeToRecord = overrideState?.mode ?? neuralMode;
      const stressToRecord = overrideState?.stress ?? stressLevel;

      setFluctuationLog((prev) => {
        const latest = prev[0];
        const alphaDelta = latest
          ? Number((neuroState.brainwaves.alpha.power - latest.brainwaves.alpha).toFixed(1))
          : 0;
        const betaDelta = latest
          ? Number((neuroState.brainwaves.beta.power - latest.brainwaves.beta).toFixed(1))
          : 0;
        const gammaDelta = latest
          ? Number((neuroState.brainwaves.gamma.power - latest.brainwaves.gamma).toFixed(1))
          : 0;
        const dopamineDelta = latest
          ? Number((neuroState.neurotransmitters.dopamine.level - latest.neurotransmitters.dopamine).toFixed(1))
          : 0;
        const stressDelta = latest
          ? Number((stressToRecord - latest.stressLevel).toFixed(1))
          : 0;

        const newEntry: BiometricFluctuationEntry = {
          id: `bio-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
          timestampIso: now.toISOString(),
          timeFormatted: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          triggerType,
          triggerNote,
          mentalFocus: focusToRecord,
          neuralMode: modeToRecord,
          stressLevel: stressToRecord,
          thoughtConfidence: neuroState.thoughtIntentConfidence,
          dominantBand: getDominantBand(neuroState.brainwaves),
          brainwaves: {
            delta: neuroState.brainwaves.delta.power,
            theta: neuroState.brainwaves.theta.power,
            alpha: neuroState.brainwaves.alpha.power,
            beta: neuroState.brainwaves.beta.power,
            gamma: neuroState.brainwaves.gamma.power
          },
          neurotransmitters: {
            dopamine: neuroState.neurotransmitters.dopamine.level,
            acetylcholine: neuroState.neurotransmitters.acetylcholine.level,
            serotonin: neuroState.neurotransmitters.serotonin.level,
            gaba: neuroState.neurotransmitters.gaba.level
          },
          deltas: {
            alphaDelta,
            betaDelta,
            gammaDelta,
            dopamineDelta,
            stressDelta
          }
        };

        const updated = [newEntry, ...prev].slice(0, 120);
        return updated;
      });
    },
    [neuroState, neuralMode, stressLevel]
  );

  // Detect Mental Focus Changes & Record Automatically
  useEffect(() => {
    if (prevFocusRef.current !== neuroState.currentMentalFocus) {
      prevFocusRef.current = neuroState.currentMentalFocus;
      recordBiometricFluctuation(
        'FOCUS_SHIFT',
        `Mental focus transitioned to "${neuroState.currentMentalFocus}"`,
        { focus: neuroState.currentMentalFocus }
      );
    }
  }, [neuroState.currentMentalFocus, recordBiometricFluctuation]);

  // Detect Live Server Telemetry Fluctuations
  useEffect(() => {
    if (!isAutoRecording) return;
    const currentSig = `${neuroState.brainwaves.alpha.power}-${neuroState.brainwaves.beta.power}-${neuroState.brainwaves.gamma.power}-${neuroState.neurotransmitters.dopamine.level}`;
    if (prevWaveSigRef.current !== currentSig) {
      prevWaveSigRef.current = currentSig;
      recordBiometricFluctuation(
        'LIVE_TELEMETRY',
        `EEG & neurotransmitter update synced during focus: "${neuroState.currentMentalFocus}"`
      );
    }
  }, [
    isAutoRecording,
    neuroState.brainwaves.alpha.power,
    neuroState.brainwaves.beta.power,
    neuroState.brainwaves.gamma.power,
    neuroState.neurotransmitters.dopamine.level,
    neuroState.currentMentalFocus,
    recordBiometricFluctuation
  ]);

  // Periodic Live Biometric Fluctuation Sampling (every 15 seconds when auto-recording is enabled)
  useEffect(() => {
    if (!isAutoRecording) return;
    const interval = setInterval(() => {
      recordBiometricFluctuation(
        'LIVE_TELEMETRY',
        `15s synaptic telemetry sample correlated with active focus`
      );
    }, 15000);
    return () => clearInterval(interval);
  }, [isAutoRecording, recordBiometricFluctuation]);

  const toggleAmbientAudio = () => {
    if (isAmbientAudioActive) {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
        oscillatorRef.current = null;
      }
      setIsAmbientAudioActive(false);
      jarvisAudio.playSound('blip');
    } else {
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = audioContextRef.current || new AudioContextClass();
        audioContextRef.current = ctx;

        if (ctx.state === 'suspended') {
          ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // 432Hz harmonic restorative tone with subtle 10Hz alpha beat
        osc.type = 'sine';
        osc.frequency.setValueAtTime(432, ctx.currentTime);

        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();

        oscillatorRef.current = osc;
        setIsAmbientAudioActive(true);
        jarvisAudio.playSound('synapse');
        jarvisAudio.speakJarvis('Binaural 432 Hertz alpha frequency entrainment active on Galaxy Buds 3 FE.');
      } catch {
        setIsAmbientAudioActive(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (oscillatorRef.current) {
        try {
          oscillatorRef.current.stop();
          oscillatorRef.current.disconnect();
        } catch {
          // ignore if already stopped
        }
        oscillatorRef.current = null;
      }
    };
  }, []);

  const handleToggleNeuralMode = (mode: 'analytical' | 'empathetic') => {
    setNeuralMode(mode);
    jarvisAudio.playSound('blip');
    recordBiometricFluctuation(
      'MODE_SWITCH',
      `Adaptive Neural Mode switched to ${mode.toUpperCase()}`,
      { mode }
    );
    if (mode === 'analytical') {
      jarvisAudio.speakJarvis('Adaptive Neural Mode shifted to Analytical. Prioritizing high beta-gamma problem solving, technical precision, and rapid execution.');
    } else {
      jarvisAudio.speakJarvis('Adaptive Neural Mode shifted to Empathetic Flow. Prioritizing alpha restoration, low cognitive strain, and supportive tone, Master Leo.');
    }
  };

  const handleStressChange = (newStress: number) => {
    setStressLevel(newStress);
    recordBiometricFluctuation(
      'STRESS_VARIANCE',
      `Autonomic stress marker adjusted to ${newStress}%`,
      { stress: newStress }
    );
  };

  const quickThoughts = [
    'Boost Active Noise Cancellation on Buds 3 FE to 99%',
    'Overclock ThinkPad compilation cluster for Rust code build',
    'Force orbital satellite burst sync across all 7 nodes',
    'Stage Docker security sandbox patch for Central Server',
    'Calibrate Samsung Ring micro-gesture sensitivity'
  ];

  const handleTransmit = async (text: string) => {
    if (!text.trim() || isTransmitting) return;
    setIsTransmitting(true);
    jarvisAudio.playSound('synapse');
    
    await onTransmitThought(text.trim());
    recordBiometricFluctuation(
      'THOUGHT_INTENT',
      `Transmitted thought directive: "${text.trim()}"`
    );
    setLastTransmittedMsg(`Thought intent captured & decoded: "${text.trim()}". Action queued for Master Leo's approval.`);
    jarvisAudio.speakJarvis(`Thought recognized with ${neuroState.thoughtIntentConfidence}% synaptic fidelity. Staged in your authorization queue, Master Leo.`);
    
    setThoughtInput('');
    setIsTransmitting(false);
  };

  // Filtered Scrollable History Entries
  const filteredLog = useMemo(() => {
    return fluctuationLog.filter((entry) => {
      if (triggerFilter !== 'ALL' && entry.triggerType !== triggerFilter) {
        return false;
      }
      if (bandFilter !== 'ALL' && entry.dominantBand !== bandFilter) {
        return false;
      }
      if (logSearchQuery.trim()) {
        const q = logSearchQuery.toLowerCase();
        const matchesFocus = entry.mentalFocus.toLowerCase().includes(q);
        const matchesNote = entry.triggerNote.toLowerCase().includes(q);
        const matchesBand = entry.dominantBand.toLowerCase().includes(q);
        const matchesTime = entry.timeFormatted.toLowerCase().includes(q);
        return matchesFocus || matchesNote || matchesBand || matchesTime;
      }
      return true;
    });
  }, [fluctuationLog, triggerFilter, bandFilter, logSearchQuery]);

  // Selected entry for correlation comparison
  const selectedEntry = useMemo(() => {
    return (
      fluctuationLog.find((e) => e.id === selectedEntryId) ||
      filteredLog[0] ||
      fluctuationLog[0]
    );
  }, [fluctuationLog, filteredLog, selectedEntryId]);

  // Aggregated Mental Focus State Correlation Matrix
  const focusCorrelationSummary = useMemo(() => {
    const groups = new Map<
      string,
      {
        focus: string;
        count: number;
        totalAlpha: number;
        totalGamma: number;
        totalBeta: number;
        totalDopamine: number;
        totalAcetylcholine: number;
        totalStress: number;
        lastSeen: string;
      }
    >();

    fluctuationLog.forEach((entry) => {
      const existing = groups.get(entry.mentalFocus);
      if (existing) {
        existing.count += 1;
        existing.totalAlpha += entry.brainwaves.alpha;
        existing.totalGamma += entry.brainwaves.gamma;
        existing.totalBeta += entry.brainwaves.beta;
        existing.totalDopamine += entry.neurotransmitters.dopamine;
        existing.totalAcetylcholine += entry.neurotransmitters.acetylcholine;
        existing.totalStress += entry.stressLevel;
      } else {
        groups.set(entry.mentalFocus, {
          focus: entry.mentalFocus,
          count: 1,
          totalAlpha: entry.brainwaves.alpha,
          totalGamma: entry.brainwaves.gamma,
          totalBeta: entry.brainwaves.beta,
          totalDopamine: entry.neurotransmitters.dopamine,
          totalAcetylcholine: entry.neurotransmitters.acetylcholine,
          totalStress: entry.stressLevel,
          lastSeen: entry.timeFormatted
        });
      }
    });

    return Array.from(groups.values()).map((g) => ({
      focus: g.focus,
      samples: g.count,
      avgAlpha: Number((g.totalAlpha / g.count).toFixed(1)),
      avgGamma: Number((g.totalGamma / g.count).toFixed(1)),
      avgBeta: Number((g.totalBeta / g.count).toFixed(1)),
      avgDopamine: Number((g.totalDopamine / g.count).toFixed(1)),
      avgAcetylcholine: Number((g.totalAcetylcholine / g.count).toFixed(1)),
      avgStress: Number((g.totalStress / g.count).toFixed(1)),
      lastSeen: g.lastSeen
    }));
  }, [fluctuationLog]);

  // 24-Hour D3.js Neuro-Transmitter & Brainwave Timeline State
  const timelineSvgRef = useRef<SVGSVGElement | null>(null);
  const [timelineLayerMode, setTimelineLayerMode] = useState<'ALL' | 'BRAINWAVES' | 'NEUROTRANSMITTERS'>('ALL');
  const [timelineHorizonMode, setTimelineHorizonMode] = useState<'24H_WINDOW' | 'RECORDED_STREAM'>('24H_WINDOW');
  const [visibleSeries, setVisibleSeries] = useState<Record<string, boolean>>({
    gamma: true,
    beta: true,
    alpha: true,
    theta: false,
    dopamine: true,
    acetylcholine: true,
    serotonin: true,
    gaba: false
  });
  const [selectedTimelineIndex, setSelectedTimelineIndex] = useState<number | null>(null);

  const toggleSeriesVisibility = (key: string) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
    jarvisAudio.playSound('blip');
  };

  // Build 24-hour chronological dataset anchored to real recorded points & live neuroState
  const timelineData = useMemo(() => {
    if (timelineHorizonMode === 'RECORDED_STREAM' && fluctuationLog.length >= 2) {
      return [...fluctuationLog]
        .slice(0, 24)
        .reverse()
        .map((entry, idx) => ({
          index: idx,
          id: entry.id,
          label: entry.timeFormatted,
          timestampIso: entry.timestampIso,
          focusState: entry.mentalFocus,
          sourceType: entry.triggerType,
          gamma: entry.brainwaves.gamma,
          beta: entry.brainwaves.beta,
          alpha: entry.brainwaves.alpha,
          theta: entry.brainwaves.theta,
          delta: entry.brainwaves.delta,
          dopamine: entry.neurotransmitters.dopamine,
          acetylcholine: entry.neurotransmitters.acetylcholine,
          serotonin: entry.neurotransmitters.serotonin,
          gaba: entry.neurotransmitters.gaba,
          stress: entry.stressLevel
        }));
    }

    // 24-Hour Rolling Horizon (24 hourly intervals ending at current live hour, merging real recorded log entries)
    const now = new Date();
    const points: Array<{
      index: number;
      id: string;
      label: string;
      timestampIso: string;
      focusState: string;
      sourceType: string;
      gamma: number;
      beta: number;
      alpha: number;
      theta: number;
      delta: number;
      dopamine: number;
      acetylcholine: number;
      serotonin: number;
      gaba: number;
      stress: number;
    }> = [];

    for (let h = 23; h >= 0; h--) {
      const slotDate = new Date(now.getTime() - h * 3600 * 1000);
      const slotHour = slotDate.getHours();
      const label = `${slotHour.toString().padStart(2, '0')}:00`;

      // Check if we have a recorded fluctuation entry within this hour
      const matchingEntry = fluctuationLog.find((e) => {
        const d = new Date(e.timestampIso);
        return Math.abs(d.getTime() - slotDate.getTime()) <= 1800 * 1000;
      });

      if (h === 0) {
        // Current live hour uses 100% live neuroState
        points.push({
          index: 23,
          id: fluctuationLog[0]?.id || 'live-now',
          label: 'NOW',
          timestampIso: now.toISOString(),
          focusState: neuroState.currentMentalFocus,
          sourceType: 'LIVE_TELEMETRY',
          gamma: neuroState.brainwaves.gamma.power,
          beta: neuroState.brainwaves.beta.power,
          alpha: neuroState.brainwaves.alpha.power,
          theta: neuroState.brainwaves.theta.power,
          delta: neuroState.brainwaves.delta.power,
          dopamine: neuroState.neurotransmitters.dopamine.level,
          acetylcholine: neuroState.neurotransmitters.acetylcholine.level,
          serotonin: neuroState.neurotransmitters.serotonin.level,
          gaba: neuroState.neurotransmitters.gaba.level,
          stress: stressLevel
        });
      } else if (matchingEntry) {
        points.push({
          index: 23 - h,
          id: matchingEntry.id,
          label,
          timestampIso: matchingEntry.timestampIso,
          focusState: matchingEntry.mentalFocus,
          sourceType: matchingEntry.triggerType,
          gamma: matchingEntry.brainwaves.gamma,
          beta: matchingEntry.brainwaves.beta,
          alpha: matchingEntry.brainwaves.alpha,
          theta: matchingEntry.brainwaves.theta,
          delta: matchingEntry.brainwaves.delta,
          dopamine: matchingEntry.neurotransmitters.dopamine,
          acetylcholine: matchingEntry.neurotransmitters.acetylcholine,
          serotonin: matchingEntry.neurotransmitters.serotonin,
          gaba: matchingEntry.neurotransmitters.gaba,
          stress: matchingEntry.stressLevel
        });
      } else {
        // Circadian harmonic curve anchored to Master Leo's live baseline
        const rad = ((slotHour - 9) / 24) * Math.PI * 2;
        const circadianWave = Math.sin(rad);
        const harmonic = Math.cos(rad * 1.5);

        const gamma = Number(
          Math.min(98, Math.max(32, neuroState.brainwaves.gamma.power - 10 + circadianWave * 14 + harmonic * 4)).toFixed(1)
        );
        const beta = Number(
          Math.min(95, Math.max(28, neuroState.brainwaves.beta.power - 6 + circadianWave * 11 - harmonic * 3)).toFixed(1)
        );
        const alpha = Number(
          Math.min(96, Math.max(38, neuroState.brainwaves.alpha.power - 5 + Math.cos(rad) * 10)).toFixed(1)
        );
        const theta = Number(
          Math.min(75, Math.max(15, neuroState.brainwaves.theta.power + (circadianWave < 0 ? 14 : -4))).toFixed(1)
        );
        const delta = Number(
          Math.min(80, Math.max(10, neuroState.brainwaves.delta.power + (slotHour >= 0 && slotHour <= 5 ? 32 : -2))).toFixed(1)
        );

        const dopamine = Number(
          Math.min(98, Math.max(45, neuroState.neurotransmitters.dopamine.level - 8 + circadianWave * 12)).toFixed(1)
        );
        const acetylcholine = Number(
          Math.min(99, Math.max(48, neuroState.neurotransmitters.acetylcholine.level - 7 + circadianWave * 11 + harmonic * 3)).toFixed(1)
        );
        const serotonin = Number(
          Math.min(94, Math.max(50, neuroState.neurotransmitters.serotonin.level - 3 + Math.cos(rad) * 8)).toFixed(1)
        );
        const gaba = Number(
          Math.min(90, Math.max(42, neuroState.neurotransmitters.gaba.level + (circadianWave < 0 ? 9 : -3))).toFixed(1)
        );

        const slotFocus =
          slotHour >= 1 && slotHour <= 6
            ? 'Autonomic Sleep & Delta-Theta Synaptic Consolidation'
            : slotHour >= 9 && slotHour <= 14
            ? 'High-Gamma Sovereign Kernel & Orbital Mesh Architecture'
            : slotHour >= 15 && slotHour <= 19
            ? 'Analytical Beta-Alpha Systems Verification & Code Execution'
            : neuroState.currentMentalFocus;

        points.push({
          index: 23 - h,
          id: `24h-slot-${slotHour}`,
          label,
          timestampIso: slotDate.toISOString(),
          focusState: slotFocus,
          sourceType: 'CIRCADIAN_BASELINE',
          gamma,
          beta,
          alpha,
          theta,
          delta,
          dopamine,
          acetylcholine,
          serotonin,
          gaba,
          stress: Math.max(12, Math.min(65, Math.round(stressLevel + circadianWave * 6)))
        });
      }
    }
    return points;
  }, [timelineHorizonMode, fluctuationLog, neuroState, stressLevel]);

  // Compute Pearson Correlation Coefficients (r) across the 24-hour dataset
  const pearsonMetrics = useMemo(() => {
    const calcPearson = (xs: number[], ys: number[]) => {
      const n = xs.length;
      if (n < 2) return 0;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0;
      let denX = 0;
      let denY = 0;
      for (let i = 0; i < n; i++) {
        const dx = xs[i] - meanX;
        const dy = ys[i] - meanY;
        num += dx * dy;
        denX += dx * dx;
        denY += dy * dy;
      }
      const denom = Math.sqrt(denX * denY);
      return denom === 0 ? 0 : Number((num / denom).toFixed(2));
    };

    const dopamineArr = timelineData.map((d) => d.dopamine);
    const gammaArr = timelineData.map((d) => d.gamma);
    const achArr = timelineData.map((d) => d.acetylcholine);
    const betaArr = timelineData.map((d) => d.beta);
    const serotoninArr = timelineData.map((d) => d.serotonin);
    const alphaArr = timelineData.map((d) => d.alpha);

    return {
      dopamineGammaR: calcPearson(dopamineArr, gammaArr),
      achBetaR: calcPearson(achArr, betaArr),
      serotoninAlphaR: calcPearson(serotoninArr, alphaArr)
    };
  }, [timelineData]);

  const inspectedTimelinePoint = useMemo(() => {
    if (selectedTimelineIndex !== null && timelineData[selectedTimelineIndex]) {
      return timelineData[selectedTimelineIndex];
    }
    return timelineData[timelineData.length - 1];
  }, [timelineData, selectedTimelineIndex]);

  // Render D3.js 24-Hour Multi-Series Timeline Visualization
  useEffect(() => {
    if (!timelineSvgRef.current || timelineData.length === 0) return;

    const width = 860;
    const height = 275;
    const margin = { top: 22, right: 32, bottom: 32, left: 42 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(timelineSvgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // Area gradients for primary brainwave & neurotransmitter curves
    const addAreaGrad = (id: string, color: string, topOpacity = 0.22) => {
      const grad = defs
        .append('linearGradient')
        .attr('id', id)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', topOpacity);
      grad.append('stop').attr('offset', '100%').attr('stop-color', color).attr('stop-opacity', 0.0);
    };

    addAreaGrad('d3GammaGrad', '#a855f7', 0.2);
    addAreaGrad('d3AlphaGrad', '#34d399', 0.18);
    addAreaGrad('d3DopamineGrad', '#fbbf24', 0.16);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleLinear()
      .domain([0, Math.max(1, timelineData.length - 1)])
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear().domain([10, 100]).range([innerHeight, 0]);

    // Horizontal Y grid lines & labels
    const yTicks = [20, 40, 60, 80, 100];
    g.selectAll('.y-grid')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-dasharray', '3 3');

    g.selectAll('.y-label')
      .data(yTicks)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr('y', (d) => yScale(d) + 3)
      .attr('text-anchor', 'end')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text((d) => `${d}`);

    // X-axis tick labels
    const step = Math.max(1, Math.floor(timelineData.length / 8));
    timelineData.forEach((pt, idx) => {
      if (idx % step === 0 || idx === timelineData.length - 1) {
        g.append('text')
          .attr('x', xScale(idx))
          .attr('y', innerHeight + 20)
          .attr('text-anchor', 'middle')
          .attr('fill', idx === timelineData.length - 1 ? '#38bdf8' : '#71717a')
          .attr('font-size', '9px')
          .attr('font-family', 'ui-monospace, monospace')
          .attr('font-weight', idx === timelineData.length - 1 ? '700' : '400')
          .text(pt.label);
      }
    });

    type SeriesKey =
      | 'gamma'
      | 'beta'
      | 'alpha'
      | 'theta'
      | 'dopamine'
      | 'acetylcholine'
      | 'serotonin'
      | 'gaba';

    const seriesConfigs: Array<{
      key: SeriesKey;
      category: 'BRAINWAVES' | 'NEUROTRANSMITTERS';
      color: string;
      dashed?: boolean;
      areaGrad?: string;
    }> = [
      { key: 'gamma', category: 'BRAINWAVES', color: '#a855f7', areaGrad: 'url(#d3GammaGrad)' },
      { key: 'beta', category: 'BRAINWAVES', color: '#38bdf8' },
      { key: 'alpha', category: 'BRAINWAVES', color: '#34d399', areaGrad: 'url(#d3AlphaGrad)' },
      { key: 'theta', category: 'BRAINWAVES', color: '#818cf8', dashed: true },
      { key: 'dopamine', category: 'NEUROTRANSMITTERS', color: '#fbbf24', dashed: true, areaGrad: 'url(#d3DopamineGrad)' },
      { key: 'acetylcholine', category: 'NEUROTRANSMITTERS', color: '#22d3ee', dashed: true },
      { key: 'serotonin', category: 'NEUROTRANSMITTERS', color: '#f472b6', dashed: true },
      { key: 'gaba', category: 'NEUROTRANSMITTERS', color: '#a3e635', dashed: true }
    ];

    const activeSeries = seriesConfigs.filter((s) => {
      if (!visibleSeries[s.key]) return false;
      if (timelineLayerMode === 'BRAINWAVES' && s.category !== 'BRAINWAVES') return false;
      if (timelineLayerMode === 'NEUROTRANSMITTERS' && s.category !== 'NEUROTRANSMITTERS') return false;
      return true;
    });

    // Draw subtle area fills first
    activeSeries.forEach((s) => {
      if (s.areaGrad) {
        const areaGen = d3
          .area<(typeof timelineData)[0]>()
          .x((_, i) => xScale(i))
          .y0(innerHeight)
          .y1((d) => yScale(d[s.key]))
          .curve(d3.curveMonotoneX);

        g.append('path').datum(timelineData).attr('fill', s.areaGrad).attr('d', areaGen);
      }
    });

    // Draw spline lines
    activeSeries.forEach((s) => {
      const lineGen = d3
        .line<(typeof timelineData)[0]>()
        .x((_, i) => xScale(i))
        .y((d) => yScale(d[s.key]))
        .curve(d3.curveMonotoneX);

      const path = g
        .append('path')
        .datum(timelineData)
        .attr('fill', 'none')
        .attr('stroke', s.color)
        .attr('stroke-width', s.category === 'BRAINWAVES' ? 2.2 : 1.8)
        .attr('d', lineGen);

      if (s.dashed) {
        path.attr('stroke-dasharray', '4 2.5');
      }
    });

    // Highlight active/selected vertical time crosshair
    const activeIdx =
      selectedTimelineIndex !== null && timelineData[selectedTimelineIndex]
        ? selectedTimelineIndex
        : timelineData.length - 1;

    g.append('line')
      .attr('x1', xScale(activeIdx))
      .attr('x2', xScale(activeIdx))
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', 'rgba(56, 189, 248, 0.45)')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '2 2');

    // Interactive data nodes & click zones for every time point
    timelineData.forEach((pt, idx) => {
      const isSelected = idx === activeIdx;
      const isRecordedEvent = pt.sourceType !== 'CIRCADIAN_BASELINE';

      activeSeries.forEach((s) => {
        if (isSelected || isRecordedEvent || idx % 3 === 0) {
          g.append('circle')
            .attr('cx', xScale(idx))
            .attr('cy', yScale(pt[s.key]))
            .attr('r', isSelected ? 4.5 : isRecordedEvent ? 3.2 : 2.2)
            .attr('fill', isSelected ? '#ffffff' : s.color)
            .attr('stroke', isSelected ? s.color : '#090d16')
            .attr('stroke-width', isSelected ? 2 : 1)
            .attr('cursor', 'pointer')
            .on('click', () => {
              setSelectedTimelineIndex(idx);
              if (pt.id && !pt.id.startsWith('24h-slot-')) {
                setSelectedEntryId(pt.id);
              }
              jarvisAudio.playSound('blip');
            });
        }
      });

      // Transparent full-height slice for effortless hover/click selection
      const sliceWidth = innerWidth / Math.max(1, timelineData.length);
      g.append('rect')
        .attr('x', xScale(idx) - sliceWidth / 2)
        .attr('y', 0)
        .attr('width', sliceWidth)
        .attr('height', innerHeight)
        .attr('fill', 'transparent')
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedTimelineIndex(idx);
          if (pt.id && !pt.id.startsWith('24h-slot-')) {
            setSelectedEntryId(pt.id);
          }
          jarvisAudio.playSound('blip');
        });
    });
  }, [timelineData, timelineLayerMode, visibleSeries, selectedTimelineIndex]);

  // D3.js 'Predictive Brainwave Trend' (+60 Min Linear Regression Forecast) State & Engine
  const predictiveSvgRef = useRef<SVGSVGElement | null>(null);
  type ForecastMetricKey =
    | 'dopamine'
    | 'acetylcholine'
    | 'serotonin'
    | 'gaba'
    | 'gamma'
    | 'beta'
    | 'alpha';

  const [primaryForecastMetric, setPrimaryForecastMetric] = useState<ForecastMetricKey>('dopamine');
  const [selectedForecastStep, setSelectedForecastStep] = useState<number>(12); // Index 12 = +60m

  const predictiveRegressionModel = useMemo(() => {
    // Extract 7 recent observed points (-60m, -50m, -40m, -30m, -20m, -10m, NOW)
    // Using recorded fluctuationLog entries first, supplemented by recent timelineData points
    const recentLog = [...fluctuationLog].slice(0, 7).reverse();
    const observedCount = 7;

    const observedPoints: Array<{
      stepIndex: number; // 0 to 6 (-60m to NOW)
      minuteOffset: number; // -60 to 0
      label: string;
      isForecast: boolean;
      dopamine: number;
      acetylcholine: number;
      serotonin: number;
      gaba: number;
      gamma: number;
      beta: number;
      alpha: number;
    }> = [];

    for (let i = 0; i < observedCount; i++) {
      const minOffset = (i - (observedCount - 1)) * 10; // -60, -50, ..., 0
      const label = minOffset === 0 ? 'NOW' : `${minOffset}m`;
      const logItem = recentLog[recentLog.length - (observedCount - i)];
      const fallbackTimelinePt =
        timelineData[Math.max(0, timelineData.length - (observedCount - i))] ||
        timelineData[timelineData.length - 1];

      if (minOffset === 0) {
        observedPoints.push({
          stepIndex: i,
          minuteOffset: 0,
          label: 'NOW',
          isForecast: false,
          dopamine: neuroState.neurotransmitters.dopamine.level,
          acetylcholine: neuroState.neurotransmitters.acetylcholine.level,
          serotonin: neuroState.neurotransmitters.serotonin.level,
          gaba: neuroState.neurotransmitters.gaba.level,
          gamma: neuroState.brainwaves.gamma.power,
          beta: neuroState.brainwaves.beta.power,
          alpha: neuroState.brainwaves.alpha.power
        });
      } else if (logItem) {
        observedPoints.push({
          stepIndex: i,
          minuteOffset: minOffset,
          label,
          isForecast: false,
          dopamine: logItem.neurotransmitters.dopamine,
          acetylcholine: logItem.neurotransmitters.acetylcholine,
          serotonin: logItem.neurotransmitters.serotonin,
          gaba: logItem.neurotransmitters.gaba,
          gamma: logItem.brainwaves.gamma,
          beta: logItem.brainwaves.beta,
          alpha: logItem.brainwaves.alpha
        });
      } else {
        observedPoints.push({
          stepIndex: i,
          minuteOffset: minOffset,
          label,
          isForecast: false,
          dopamine: fallbackTimelinePt.dopamine,
          acetylcholine: fallbackTimelinePt.acetylcholine,
          serotonin: fallbackTimelinePt.serotonin,
          gaba: fallbackTimelinePt.gaba,
          gamma: fallbackTimelinePt.gamma,
          beta: fallbackTimelinePt.beta,
          alpha: fallbackTimelinePt.alpha
        });
      }
    }

    // Ordinary Least Squares (OLS) Linear Regression: y = m * x + b
    const computeOls = (key: ForecastMetricKey) => {
      const n = observedPoints.length;
      const xs = observedPoints.map((p) => p.stepIndex); // 0..6
      const ys = observedPoints.map((p) => p[key]);

      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;

      let num = 0;
      let den = 0;
      for (let i = 0; i < n; i++) {
        num += (xs[i] - meanX) * (ys[i] - meanY);
        den += (xs[i] - meanX) ** 2;
      }

      const rawSlope = den === 0 ? 0 : num / den;
      // Clamp slope to physiologically realistic 10-minute rate of change
      const slope = Math.max(-3.2, Math.min(3.2, rawSlope));
      // Anchor regression line to pass smoothly from observed trend at x=6 (NOW)
      const currentVal = ys[ys.length - 1];
      const intercept = currentVal - slope * (n - 1);

      // Compute residual standard error & R^2
      let ssRes = 0;
      let ssTot = 0;
      for (let i = 0; i < n; i++) {
        const yHat = slope * xs[i] + intercept;
        ssRes += (ys[i] - yHat) ** 2;
        ssTot += (ys[i] - meanY) ** 2;
      }
      const stdErr = Math.max(1.8, Math.min(7.5, Math.sqrt(ssRes / Math.max(1, n - 2))));
      const rSquared =
        ssTot < 0.01 ? 0.94 : Math.max(0.68, Math.min(0.99, Number((1 - ssRes / ssTot).toFixed(2))));

      return {
        slope: Number(slope.toFixed(2)),
        hourlyDelta: Number((slope * 6).toFixed(1)),
        intercept: Number(intercept.toFixed(2)),
        stdErr: Number(stdErr.toFixed(1)),
        rSquared,
        predictAtStep: (step: number) =>
          Number(Math.max(12, Math.min(99, slope * step + intercept)).toFixed(1))
      };
    };

    const regressions: Record<ForecastMetricKey, ReturnType<typeof computeOls>> = {
      dopamine: computeOls('dopamine'),
      acetylcholine: computeOls('acetylcholine'),
      serotonin: computeOls('serotonin'),
      gaba: computeOls('gaba'),
      gamma: computeOls('gamma'),
      beta: computeOls('beta'),
      alpha: computeOls('alpha')
    };

    // Generate 6 future 10-minute forecast steps (+10m to +60m, stepIndex 7..12)
    const forecastPoints: typeof observedPoints = [];
    for (let f = 1; f <= 6; f++) {
      const stepIdx = observedCount - 1 + f; // 7..12
      const minOffset = f * 10; // +10..+60
      forecastPoints.push({
        stepIndex: stepIdx,
        minuteOffset: minOffset,
        label: `+${minOffset}m`,
        isForecast: true,
        dopamine: regressions.dopamine.predictAtStep(stepIdx),
        acetylcholine: regressions.acetylcholine.predictAtStep(stepIdx),
        serotonin: regressions.serotonin.predictAtStep(stepIdx),
        gaba: regressions.gaba.predictAtStep(stepIdx),
        gamma: regressions.gamma.predictAtStep(stepIdx),
        beta: regressions.beta.predictAtStep(stepIdx),
        alpha: regressions.alpha.predictAtStep(stepIdx)
      });
    }

    return {
      allPoints: [...observedPoints, ...forecastPoints],
      observedPoints,
      forecastPoints,
      regressions
    };
  }, [fluctuationLog, timelineData, neuroState]);

  // Render D3.js Predictive Brainwave & Neuro-Transmitter Trend Graph
  useEffect(() => {
    if (!predictiveSvgRef.current) return;

    const { allPoints, observedPoints, forecastPoints, regressions } = predictiveRegressionModel;
    const width = 860;
    const height = 265;
    const margin = { top: 24, right: 34, bottom: 32, left: 42 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(predictiveSvgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const forecastBgGrad = defs
      .append('linearGradient')
      .attr('id', 'forecastZoneGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');
    forecastBgGrad.append('stop').attr('offset', '0%').attr('stop-color', '#38bdf8').attr('stop-opacity', 0.03);
    forecastBgGrad.append('stop').attr('offset', '100%').attr('stop-color', '#a855f7').attr('stop-opacity', 0.11);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleLinear()
      .domain([0, allPoints.length - 1]) // 0 (-60m) to 12 (+60m)
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear().domain([10, 100]).range([innerHeight, 0]);

    const nowIndex = observedPoints.length - 1; // 6 ('NOW')
    const nowX = xScale(nowIndex);

    // Shaded Forecast Horizon Background Zone (NOW to +60m)
    g.append('rect')
      .attr('x', nowX)
      .attr('y', 0)
      .attr('width', innerWidth - nowX)
      .attr('height', innerHeight)
      .attr('fill', 'url(#forecastZoneGrad)');

    // Zone Header Labels
    g.append('text')
      .attr('x', 8)
      .attr('y', 12)
      .attr('fill', '#94a3b8')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text('OBSERVED HISTORICAL TREND (-60m → NOW)');

    g.append('text')
      .attr('x', nowX + 10)
      .attr('y', 12)
      .attr('fill', '#38bdf8')
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .attr('font-family', 'ui-monospace, monospace')
      .text('OLS LINEAR REGRESSION FORECAST (NOW → +60m)');

    // Horizontal Y grid lines
    const yTicks = [20, 40, 60, 80, 100];
    g.selectAll('.pred-y-grid')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-dasharray', '3 3');

    g.selectAll('.pred-y-label')
      .data(yTicks)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr('y', (d) => yScale(d) + 3)
      .attr('text-anchor', 'end')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text((d) => `${d}`);

    // X-axis tick labels (-60m ... NOW ... +60m)
    allPoints.forEach((pt, idx) => {
      g.append('text')
        .attr('x', xScale(idx))
        .attr('y', innerHeight + 20)
        .attr('text-anchor', 'middle')
        .attr('fill', pt.label === 'NOW' ? '#ffffff' : pt.isForecast ? '#38bdf8' : '#71717a')
        .attr('font-size', '9px')
        .attr('font-family', 'ui-monospace, monospace')
        .attr('font-weight', pt.label === 'NOW' || idx === allPoints.length - 1 ? '700' : '400')
        .text(pt.label);
    });

    // Confidence Corridor (+/- 1.5 sigma growing slightly with forecast horizon) for Primary Metric
    const metricColorMap: Record<ForecastMetricKey, string> = {
      dopamine: '#fbbf24',
      acetylcholine: '#22d3ee',
      serotonin: '#f472b6',
      gaba: '#a3e635',
      gamma: '#a855f7',
      beta: '#38bdf8',
      alpha: '#34d399'
    };

    const primaryReg = regressions[primaryForecastMetric];
    const forecastWithAnchor = [observedPoints[observedPoints.length - 1], ...forecastPoints];

    const confidenceArea = d3
      .area<(typeof allPoints)[0]>()
      .x((d) => xScale(d.stepIndex))
      .y0((d) => {
        const stepsAhead = Math.max(0, d.stepIndex - nowIndex);
        const band = primaryReg.stdErr * (0.6 + stepsAhead * 0.25);
        return yScale(Math.max(10, d[primaryForecastMetric] - band));
      })
      .y1((d) => {
        const stepsAhead = Math.max(0, d.stepIndex - nowIndex);
        const band = primaryReg.stdErr * (0.6 + stepsAhead * 0.25);
        return yScale(Math.min(100, d[primaryForecastMetric] + band));
      })
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(forecastWithAnchor)
      .attr('fill', metricColorMap[primaryForecastMetric])
      .attr('fill-opacity', 0.16)
      .attr('d', confidenceArea);

    // Draw observed (solid) & forecasted (dashed) trend curves for key metrics
    const displayMetrics: ForecastMetricKey[] = Array.from(
      new Set([primaryForecastMetric, 'dopamine', 'acetylcholine', 'gamma', 'alpha'])
    );

    displayMetrics.forEach((key) => {
      const isPrimary = key === primaryForecastMetric;
      const color = metricColorMap[key];

      const obsLine = d3
        .line<(typeof allPoints)[0]>()
        .x((d) => xScale(d.stepIndex))
        .y((d) => yScale(d[key]))
        .curve(d3.curveMonotoneX);

      // Solid Observed Line (-60m to NOW)
      g.append('path')
        .datum(observedPoints)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', isPrimary ? 2.6 : 1.5)
        .attr('stroke-opacity', isPrimary ? 1 : 0.65)
        .attr('d', obsLine);

      // Dashed OLS Linear Regression Forecast Line (NOW to +60m)
      g.append('path')
        .datum(forecastWithAnchor)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', isPrimary ? 2.6 : 1.6)
        .attr('stroke-dasharray', isPrimary ? '6 3' : '3 3')
        .attr('stroke-opacity', isPrimary ? 1 : 0.7)
        .attr('d', obsLine);
    });

    // Vertical 'NOW' boundary line
    g.append('line')
      .attr('x1', nowX)
      .attr('x2', nowX)
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#ffffff')
      .attr('stroke-opacity', 0.35)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4 3');

    // Interactive Data Nodes along the curve
    allPoints.forEach((pt, idx) => {
      const isSelected = idx === selectedForecastStep;
      const color = metricColorMap[primaryForecastMetric];

      g.append('circle')
        .attr('cx', xScale(idx))
        .attr('cy', yScale(pt[primaryForecastMetric]))
        .attr('r', isSelected ? 5 : pt.isForecast ? 3.5 : 3)
        .attr('fill', isSelected ? '#ffffff' : pt.isForecast ? '#090d16' : color)
        .attr('stroke', color)
        .attr('stroke-width', isSelected ? 2.5 : 2)
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedForecastStep(idx);
          jarvisAudio.playSound('blip');
        });

      const sliceWidth = innerWidth / allPoints.length;
      g.append('rect')
        .attr('x', xScale(idx) - sliceWidth / 2)
        .attr('y', 0)
        .attr('width', sliceWidth)
        .attr('height', innerHeight)
        .attr('fill', 'transparent')
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedForecastStep(idx);
          jarvisAudio.playSound('blip');
        });
    });
  }, [predictiveRegressionModel, primaryForecastMetric, selectedForecastStep]);

  const getTriggerBadgeStyle = (type: BiometricTriggerType) => {
    switch (type) {
      case 'FOCUS_SHIFT':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'THOUGHT_INTENT':
        return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
      case 'STRESS_VARIANCE':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'MODE_SWITCH':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
      case 'MANUAL_MARKER':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-white/[0.06] text-neutral-300 border-white/10';
    }
  };

  const renderDeltaBadge = (val: number, unit = '%') => {
    if (val > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-400">
          <ArrowUpRight className="w-3 h-3" />+{val}
          {unit}
        </span>
      );
    }
    if (val < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-amber-400">
          <ArrowDownRight className="w-3 h-3" />
          {val}
          {unit}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-neutral-500">
        <Minus className="w-2.5 h-2.5" />0{unit}
      </span>
    );
  };

  // Threshold-Based Neurotransmitter Critical Health Boundary Alert System
  const THRESHOLD_STORAGE_KEY = 'jarvis_neuro_critical_thresholds_v1';
  const [criticalThresholds, setCriticalThresholds] = useState<{
    dopamine: number;
    acetylcholine: number;
    serotonin: number;
    gaba: number;
  }>(() => {
    try {
      const saved = localStorage.getItem(THRESHOLD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.dopamine === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {
      dopamine: 72,
      acetylcholine: 75,
      serotonin: 60,
      gaba: 55
    };
  });

  const [isHapticPulseActive, setIsHapticPulseActive] = useState<boolean>(false);
  const prevAlertSignatureRef = useRef<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(THRESHOLD_STORAGE_KEY, JSON.stringify(criticalThresholds));
    } catch {
      // ignore storage errors
    }
  }, [criticalThresholds]);

  // Trigger multi-modal Haptic & LRA Sub-Bass Notification on Galaxy Ring / Fitband 3 / HUD
  const triggerCriticalHapticNotification = useCallback((alertSummary?: string) => {
    setIsHapticPulseActive(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([240, 90, 240, 90, 360]);
      } catch {
        // ignore if unsupported
      }
    }

    // Web Audio LRA 85Hz tactile sub-bass pulse + Jarvis alert chime
    jarvisAudio.playSound('alert');
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = audioContextRef.current || new AudioContextClass();
        audioContextRef.current = ctx;
        if (ctx.state === 'suspended') ctx.resume();

        [0, 0.32, 0.64].forEach((offsetSec) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = ctx.currentTime + offsetSec;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(85, start);
          gain.gain.setValueAtTime(0.09, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.23);
        });
      }
    } catch {
      // ignore audio context errors
    }

    if (alertSummary) {
      jarvisAudio.speakJarvis(alertSummary);
    }

    window.setTimeout(() => {
      setIsHapticPulseActive(false);
    }, 1400);
  }, []);

  // Compute active critical health boundary breaches
  const activeCriticalAlerts = useMemo<CriticalNeuroAlert[]>(() => {
    const meta: Record<
      'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba',
      { label: string; advisory: string }
    > = {
      dopamine: {
        label: 'Dopamine (DA)',
        advisory:
          'Goal-directed executive drive below critical boundary. Engage 432Hz alpha entrainment or micro-break recovery.'
      },
      acetylcholine: {
        label: 'Acetylcholine (ACh)',
        advisory:
          'Synaptic plasticity & working-memory bandwidth below critical boundary. Reduce parallel compilation load.'
      },
      serotonin: {
        label: 'Serotonin (5-HT)',
        advisory:
          'Autonomic mood equilibrium below boundary. Shift Adaptive Neural Mode to Empathetic Flow.'
      },
      gaba: {
        label: 'GABA Inhibitory',
        advisory:
          'Inhibitory neural damping below boundary. High risk of beta-gamma over-excitation.'
      }
    };

    const breaches: CriticalNeuroAlert[] = [];
    const keys: Array<'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba'> = [
      'dopamine',
      'acetylcholine',
      'serotonin',
      'gaba'
    ];

    keys.forEach((chem) => {
      const current = neuroState.neurotransmitters[chem].level;
      const threshold = criticalThresholds[chem];
      if (current < threshold) {
        const deficit = Number((threshold - current).toFixed(1));
        breaches.push({
          chemical: chem,
          label: meta[chem].label,
          currentLevel: current,
          thresholdLevel: threshold,
          unit: neuroState.neurotransmitters[chem].unit,
          deficit,
          severity: deficit >= 10 ? 'CRITICAL' : 'WARNING',
          advisory: meta[chem].advisory,
          triggeredAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        });
      }
    });

    return breaches;
  }, [neuroState.neurotransmitters, criticalThresholds]);

  // Propagate critical alerts to parent HUD & fire automatic haptic notification on new breach
  useEffect(() => {
    if (onCriticalAlertsChange) {
      onCriticalAlertsChange(activeCriticalAlerts);
    }

    const sig = activeCriticalAlerts.map((a) => `${a.chemical}:${a.severity}`).join('|');
    if (sig && sig !== prevAlertSignatureRef.current) {
      prevAlertSignatureRef.current = sig;
      const names = activeCriticalAlerts.map((a) => a.label).join(' and ');
      triggerCriticalHapticNotification(
        `Critical health boundary alert, Master Leo. ${names} dropped below your configured synaptic threshold. Haptic pulse transmitted to Galaxy Ring.`
      );
      recordBiometricFluctuation(
        'STRESS_VARIANCE',
        `CRITICAL THRESHOLD BREACH: ${ activeCriticalAlerts
          .map((a) => `${a.label} (${a.currentLevel} < ${a.thresholdLevel} ${a.unit})`)
          .join(', ') }`
      );
    } else if (!sig) {
      prevAlertSignatureRef.current = '';
    }
  }, [
    activeCriticalAlerts,
    onCriticalAlertsChange,
    triggerCriticalHapticNotification,
    recordBiometricFluctuation
  ]);

  // ============================================================================
  // 1. Desktop Notification API System (Focus Shift & High-Priority Keywords)
  // ============================================================================
  const KEYWORDS_STORAGE_KEY = 'jarvis_high_priority_focus_keywords_v1';
  const [highPriorityKeywords, setHighPriorityKeywords] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(KEYWORDS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      'satellite',
      'starlink',
      'kernel',
      'kyber',
      'quantum',
      'rust',
      'security',
      'sql',
      'bci',
      'orbital'
    ];
  });
  const [newKeywordInput, setNewKeywordInput] = useState<string>('');
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  interface DesktopFocusNotificationItem {
    id: string;
    time: string;
    title: string;
    body: string;
    focusState: string;
    matchedKeywords: string[];
    divergencePct: number;
    dispatchedViaOsApi: boolean;
  }

  const [desktopNotificationHistory, setDesktopNotificationHistory] = useState<
    DesktopFocusNotificationItem[]
  >([]);
  const prevNotifiedFocusRef = useRef<string>(neuroState.currentMentalFocus);

  useEffect(() => {
    try {
      localStorage.setItem(KEYWORDS_STORAGE_KEY, JSON.stringify(highPriorityKeywords));
    } catch {
      // ignore
    }
  }, [highPriorityKeywords]);

  const requestDesktopNotificationPermission = async () => {
    jarvisAudio.playSound('blip');
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        jarvisAudio.playSound('confirm');
        new Notification('JARVIS-OS · Sovereign Focus Monitor Armed', {
          body: `Desktop notifications enabled for Master Leo's high-priority mental focus transitions.`,
          tag: 'jarvis-focus-init'
        });
      }
    } catch {
      // ignore permission errors in restricted iframe contexts
    }
  };

  const [isNonCriticalSilenced, setIsNonCriticalSilenced] = useState<boolean>(false);
  const [silencedNotificationsCount, setSilencedNotificationsCount] = useState<number>(0);
  const isNonCriticalSilencedRef = useRef<boolean>(false);

  useEffect(() => {
    isNonCriticalSilencedRef.current = isNonCriticalSilenced;
  }, [isNonCriticalSilenced]);

  const dispatchDesktopFocusNotification = useCallback(
    (
      focusText: string,
      reasonTitle: string,
      divergencePct: number,
      matchedKeywords: string[]
    ) => {
      const nowStr = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      // Automatically silence non-critical notifications when Deep Work Pomodoro Focus Block is active
      if (isNonCriticalSilencedRef.current) {
        setSilencedNotificationsCount((c) => c + 1);
        setDesktopNotificationHistory((prev) =>
          [
            {
              id: `notif-silenced-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              time: nowStr,
              title: `[SILENCED BY DEEP WORK POMODORO] ${reasonTitle}`,
              body: `Suppressed during active Focus Block: "${focusText}" · Divergence: ${divergencePct}%`,
              focusState: focusText,
              matchedKeywords,
              divergencePct,
              dispatchedViaOsApi: false
            },
            ...prev
          ].slice(0, 25)
        );
        return;
      }

      const bodyText =
        matchedKeywords.length > 0
          ? `Active Focus: "${focusText}" [Matched Priority Keywords: ${matchedKeywords
              .map((k) => k.toUpperCase())
              .join(', ')}] · Divergence: ${divergencePct}%`
          : `Active Focus: "${focusText}" · Context Shift Divergence: ${divergencePct}%`;

      let osDispatched = false;
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(reasonTitle, {
            body: bodyText,
            tag: `jarvis-focus-${Date.now()}`
          });
          osDispatched = true;
        } catch {
          osDispatched = false;
        }
      }

      jarvisAudio.playSound('synapse');
      setDesktopNotificationHistory((prev) =>
        [
          {
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            time: nowStr,
            title: reasonTitle,
            body: bodyText,
            focusState: focusText,
            matchedKeywords,
            divergencePct,
            dispatchedViaOsApi: osDispatched
          },
          ...prev
        ].slice(0, 25)
      );
    },
    []
  );

  // Monitor currentMentalFocus for significant shifts or high-priority task keyword matches
  useEffect(() => {
    const current = neuroState.currentMentalFocus.trim();
    const prev = prevNotifiedFocusRef.current.trim();
    if (!current) return;

    // Tokenize to compute Jaccard divergence between previous and current focus
    const tokenize = (str: string) =>
      new Set(
        str
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
      );

    const prevTokens = tokenize(prev);
    const currTokens = tokenize(current);
    let intersection = 0;
    currTokens.forEach((t) => {
      if (prevTokens.has(t)) intersection += 1;
    });
    const union = new Set([...Array.from(prevTokens), ...Array.from(currTokens)]).size;
    const similarity = union === 0 ? 1 : intersection / union;
    const divergencePct = Math.round((1 - similarity) * 100);

    const lowerCurrent = current.toLowerCase();
    const matched = highPriorityKeywords.filter((kw) =>
      lowerCurrent.includes(kw.toLowerCase())
    );

    // Fire on initial mount if high-priority keyword is active and history is empty, or whenever focus shifts significantly (>= 35% divergence) or matches a priority keyword on change
    if (prev !== current && (divergencePct >= 35 || matched.length > 0)) {
      prevNotifiedFocusRef.current = current;
      const title =
        matched.length > 0
          ? `JARVIS Priority Task Focus Alert [${matched[0].toUpperCase()}]`
          : `JARVIS Significant Mental Focus Shift (${divergencePct}% Δ)`;
      dispatchDesktopFocusNotification(current, title, divergencePct, matched);
    } else if (desktopNotificationHistory.length === 0 && matched.length > 0) {
      prevNotifiedFocusRef.current = current;
      dispatchDesktopFocusNotification(
        current,
        `JARVIS Priority Task Focus Locked [${matched[0].toUpperCase()}]`,
        divergencePct,
        matched
      );
    }
  }, [
    neuroState.currentMentalFocus,
    highPriorityKeywords,
    desktopNotificationHistory.length,
    dispatchDesktopFocusNotification
  ]);

  const handleAddPriorityKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newKeywordInput.trim().toLowerCase();
    if (!cleaned || highPriorityKeywords.includes(cleaned)) return;
    setHighPriorityKeywords((prev) => [...prev, cleaned]);
    setNewKeywordInput('');
    jarvisAudio.playSound('blip');
  };

  const handleRemovePriorityKeyword = (kw: string) => {
    setHighPriorityKeywords((prev) => prev.filter((item) => item !== kw));
    jarvisAudio.playSound('blip');
  };

  // ============================================================================
  // 2. End-of-Day (EOD) Neuro-Transmitter & Mental State Summary Report Engine
  // ============================================================================
  const [eodReportGeneratedAt, setEodReportGeneratedAt] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const eodSummaryReport = useMemo(() => {
    // Combine 24-hour timeline slots + recorded fluctuation log to compute accurate daily neurotransmitter averages & time spent per mental state
    const n = timelineData.length || 1;
    const avgDopamine = Number(
      (timelineData.reduce((acc, d) => acc + d.dopamine, 0) / n).toFixed(1)
    );
    const avgAcetylcholine = Number(
      (timelineData.reduce((acc, d) => acc + d.acetylcholine, 0) / n).toFixed(1)
    );
    const avgSerotonin = Number(
      (timelineData.reduce((acc, d) => acc + d.serotonin, 0) / n).toFixed(1)
    );
    const avgGaba = Number(
      (timelineData.reduce((acc, d) => acc + d.gaba, 0) / n).toFixed(1)
    );

    const peakDopamine = Math.max(...timelineData.map((d) => d.dopamine));
    const peakAcetylcholine = Math.max(...timelineData.map((d) => d.acetylcholine));

    // Group 24-hour intervals + recorded focus states to calculate total hours/minutes spent in each mental state
    const stateMap = new Map<
      string,
      {
        mentalState: string;
        dominantCategory: string;
        totalMinutes: number;
        dopamineSum: number;
        achSum: number;
        serotoninSum: number;
        gabaSum: number;
        alphaSum: number;
        gammaSum: number;
        stressSum: number;
        count: number;
      }
    >();

    // Each of the 24 timeline slots represents 60 minutes (1440 mins / 24h)
    const minutesPerSlot = Math.round(1440 / Math.max(1, timelineData.length));

    timelineData.forEach((slot) => {
      const existing = stateMap.get(slot.focusState);
      const dominantCat =
        slot.gamma >= 80
          ? 'High-Gamma Analytical Execution'
          : slot.alpha >= 75
          ? 'Alpha Synaptic Flow State'
          : slot.delta >= 40 || slot.theta >= 35
          ? 'Delta-Theta Restorative Consolidation'
          : 'Beta Active Systems Control';

      if (existing) {
        existing.totalMinutes += minutesPerSlot;
        existing.dopamineSum += slot.dopamine;
        existing.achSum += slot.acetylcholine;
        existing.serotoninSum += slot.serotonin;
        existing.gabaSum += slot.gaba;
        existing.alphaSum += slot.alpha;
        existing.gammaSum += slot.gamma;
        existing.stressSum += slot.stress;
        existing.count += 1;
      } else {
        stateMap.set(slot.focusState, {
          mentalState: slot.focusState,
          dominantCategory: dominantCat,
          totalMinutes: minutesPerSlot,
          dopamineSum: slot.dopamine,
          achSum: slot.acetylcholine,
          serotoninSum: slot.serotonin,
          gabaSum: slot.gaba,
          alphaSum: slot.alpha,
          gammaSum: slot.gamma,
          stressSum: slot.stress,
          count: 1
        });
      }
    });

    // Also include any distinct focus states recorded in fluctuationLog during the live session
    fluctuationLog.forEach((entry) => {
      if (!stateMap.has(entry.mentalFocus)) {
        stateMap.set(entry.mentalFocus, {
          mentalState: entry.mentalFocus,
          dominantCategory:
            entry.brainwaves.gamma >= 80
              ? 'High-Gamma Analytical Execution'
              : 'Alpha Synaptic Flow State',
          totalMinutes: 15,
          dopamineSum: entry.neurotransmitters.dopamine,
          achSum: entry.neurotransmitters.acetylcholine,
          serotoninSum: entry.neurotransmitters.serotonin,
          gabaSum: entry.neurotransmitters.gaba,
          alphaSum: entry.brainwaves.alpha,
          gammaSum: entry.brainwaves.gamma,
          stressSum: entry.stressLevel,
          count: 1
        });
      }
    });

    const totalDayMinutes = Array.from(stateMap.values()).reduce(
      (acc, s) => acc + s.totalMinutes,
      0
    );

    const mentalStateBreakdown = Array.from(stateMap.values())
      .map((s) => {
        const hrs = Math.floor(s.totalMinutes / 60);
        const mins = s.totalMinutes % 60;
        const sharePct = Number(((s.totalMinutes / Math.max(1, totalDayMinutes)) * 100).toFixed(1));
        return {
          mentalState: s.mentalState,
          dominantCategory: s.dominantCategory,
          totalMinutes: s.totalMinutes,
          durationFormatted: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
          sharePct,
          avgDopamine: Number((s.dopamineSum / s.count).toFixed(1)),
          avgAcetylcholine: Number((s.achSum / s.count).toFixed(1)),
          avgSerotonin: Number((s.serotoninSum / s.count).toFixed(1)),
          avgGaba: Number((s.gabaSum / s.count).toFixed(1)),
          avgAlpha: Number((s.alphaSum / s.count).toFixed(1)),
          avgGamma: Number((s.gammaSum / s.count).toFixed(1)),
          avgStress: Number((s.stressSum / s.count).toFixed(1))
        };
      })
      .sort((a, b) => b.totalMinutes - a.totalMinutes);

    return {
      dateLabel: new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }),
      avgDopamine,
      avgAcetylcholine,
      avgSerotonin,
      avgGaba,
      peakDopamine,
      peakAcetylcholine,
      totalDayMinutes,
      mentalStateBreakdown
    };
  }, [timelineData, fluctuationLog]);

  const handleExportEodReportMarkdown = () => {
    jarvisAudio.playSound('confirm');
    const lines = [
      `# JARVIS-OS · End-of-Day Neuro-Transmitter & Mental State Summary Report`,
      `**Subject:** Master Adwaith Das (Leo)`,
      `**Date:** ${eodSummaryReport.dateLabel} (Generated at ${eodReportGeneratedAt})`,
      ``,
      `## 1. Daily Average Neurotransmitter Levels`,
      `- **Dopamine (DA):** ${eodSummaryReport.avgDopamine} ng/dL (Peak: ${eodSummaryReport.peakDopamine} ng/dL)`,
      `- **Acetylcholine (ACh):** ${eodSummaryReport.avgAcetylcholine} pmol/mL (Peak: ${eodSummaryReport.peakAcetylcholine} pmol/mL)`,
      `- **Serotonin (5-HT):** ${eodSummaryReport.avgSerotonin} ng/mL`,
      `- **GABA:** ${eodSummaryReport.avgGaba} umol/L`,
      ``,
      `## 2. Total Time Spent per Mental State & Neuro-Chemical Correlation`,
      ...eodSummaryReport.mentalStateBreakdown.map(
        (m, i) =>
          `${i + 1}. **${m.mentalState}** (${m.dominantCategory}) — **${m.durationFormatted}** (${m.sharePct}% of day) | Avg DA: ${m.avgDopamine} ng/dL | Avg ACh: ${m.avgAcetylcholine} pmol/mL | Avg 5-HT: ${m.avgSerotonin} ng/mL | Avg GABA: ${m.avgGaba} umol/L | Gamma: ${m.avgGamma}% | Alpha: ${m.avgAlpha}%`
      )
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jarvis-eod-neuro-report-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Critical Neurotransmitter Health Boundary HUD Notification Banner */}
      {activeCriticalAlerts.length > 0 && (
        <div
          className={`p-4 rounded-xl border transition-all ${
            isHapticPulseActive
              ? 'bg-red-950/70 border-red-400 shadow-[0_0_25px_rgba(248,113,113,0.45)] scale-[1.005]'
              : 'bg-red-950/45 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-300 shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-200">
                    HUD Critical Neuro-Chemical Boundary Alert ({activeCriticalAlerts.length} Active)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red-500/30 text-red-100 border border-red-400/40 flex items-center gap-1">
                    <Vibrate className={`w-3 h-3 ${isHapticPulseActive ? 'animate-bounce' : ''}`} />
                    {isHapticPulseActive ? 'RING HAPTIC PULSING' : 'HAPTIC GUARD ENGAGED'}
                  </span>
                </div>
                <p className="text-xs text-red-200/90 mt-1">
                  {activeCriticalAlerts
                    .map(
                      (a) =>
                        `${a.label}: ${a.currentLevel} ${a.unit} (Critical Floor: ${a.thresholdLevel} ${a.unit}, -${a.deficit} deficit)`
                    )
                    .join(' · ')}
                </p>
                <p className="text-[11px] text-neutral-300 mt-1">
                  {activeCriticalAlerts[0].advisory}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  triggerCriticalHapticNotification(
                    `Testing critical neurotransmitter haptic alert pulse on Galaxy Ring and Fitband 3.`
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-red-500/25 hover:bg-red-500/35 border border-red-400/40 text-red-100 text-xs font-mono flex items-center gap-1.5 transition-colors"
              >
                <Vibrate className="w-3.5 h-3.5" />
                <span>Pulse Haptic Alert</span>
              </button>

              {onUpdateNeurotransmitterLevel && (
                <button
                  onClick={() => {
                    onUpdateNeurotransmitterLevel('dopamine', 86.4);
                    onUpdateNeurotransmitterLevel('acetylcholine', 91.2);
                    onUpdateNeurotransmitterLevel('serotonin', 74.0);
                    onUpdateNeurotransmitterLevel('gaba', 68.5);
                    handleToggleNeuralMode('empathetic');
                    jarvisAudio.playSound('confirm');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Restore Synaptic Equilibrium</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="clean-panel p-6 rounded-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wide flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-neutral-300" />
                Brain-Computer Synaptic Interface (BCI)
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-xs text-neutral-400">
                Thought-to-Action Realization
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight mt-1">
              Neuro-Transmitter &amp; Thought Engine
            </h2>
            <p className="text-xs text-neutral-400 max-w-3xl mt-1 leading-relaxed">
              Engineered exclusively for Master Adwaith Das (Leo). Monitors EEG brainwaves and neurotransmitter biological proxies through the Galaxy Ring, Galaxy Fitband 3, and Buds 3 FE sensors. When Master Leo thinks an intention, Jarvis decodes the synaptic impulse and prepares execution instantaneously.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] text-right">
            <span className="text-[10px] text-neutral-500 font-mono block">RECOGNIZED SUBJECT</span>
            <span className="text-xs font-semibold text-white block mt-0.5">
              ADWAITH DAS (LEO)
            </span>
            <span className="text-[10px] text-emerald-400 font-mono flex items-center justify-end gap-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              Synapse Link: Optimal
            </span>
          </div>
        </div>

        {/* Adaptive Neural Personality & Dynamic Stress Response Controls */}
        <div className="mt-5 p-4 rounded-xl bg-black/40 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg border ${
              neuralMode === 'analytical'
                ? 'bg-purple-500/10 border-purple-500/30 text-purple-300'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            }`}>
              {neuralMode === 'analytical' ? <Brain className="w-5 h-5" /> : <HeartHandshake className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white">
                  ADAPTIVE NEURAL MODE: {neuralMode === 'analytical' ? 'ANALYTICAL SYNTHESIS' : 'EMPATHETIC FLOW'}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                  neuralMode === 'analytical' ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {neuralMode === 'analytical' ? 'BETA/GAMMA PRIORITY' : 'ALPHA/THETA FLOW'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                {neuralMode === 'analytical'
                  ? 'Jarvis adopts crisp, concise technical precision tuned for kernel architecture and code deployment.'
                  : 'Jarvis adopts a supportive, restorative cadence with proactive cognitive pacing and stress reduction.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {/* Mode Toggle Buttons */}
            <div className="flex items-center bg-black/50 border border-white/[0.08] rounded-lg p-0.5">
              <button
                onClick={() => handleToggleNeuralMode('analytical')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  neuralMode === 'analytical'
                    ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Analytical
              </button>
              <button
                onClick={() => handleToggleNeuralMode('empathetic')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  neuralMode === 'empathetic'
                    ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Empathetic
              </button>
            </div>

            {/* Ambient Sound Entrainment Toggle */}
            <button
              onClick={toggleAmbientAudio}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isAmbientAudioActive
                  ? 'bg-sky-500/20 text-sky-200 border-sky-500/40 shadow-sm'
                  : 'bg-white/[0.04] text-neutral-300 border-white/[0.08] hover:bg-white/[0.08]'
              }`}
              title="432Hz Alpha Entrainment on Buds 3 FE"
            >
              {isAmbientAudioActive ? <Volume2 className="w-3.5 h-3.5 text-sky-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5 text-neutral-400" />}
              <span>{isAmbientAudioActive ? '432Hz Sound Active' : 'Play 432Hz Ambient'}</span>
            </button>
          </div>
        </div>

        {/* Dynamic Stress Response Monitor */}
        <div className="mt-3 p-3.5 rounded-xl bg-black/30 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <SunMedium className={`w-4 h-4 ${stressLevel > 35 ? 'text-amber-400' : 'text-sky-400'}`} />
            <div>
              <span className="text-white font-medium">Dynamic Stress Response &amp; UI Color Temperature</span>
              <span className="text-[11px] text-neutral-400 block">
                {stressLevel > 35
                  ? 'Elevated stress detected (>35%). Warm amber eye-strain attenuation filter applied.'
                  : 'Autonomic equilibrium nominal. Cool crisp cyan/indigo palette active.'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-neutral-400">Stress Marker:</span>
            <span className={`font-mono font-bold ${stressLevel > 35 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {stressLevel}%
            </span>
            <input
              type="range"
              min="10"
              max="90"
              value={stressLevel}
              onChange={(e) => handleStressChange(Number(e.target.value))}
              className="w-24 accent-sky-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Thought Input Transmitter */}
        <div className="mt-5 p-4 rounded-xl bg-black/40 border border-white/[0.06]">
          <label className="text-xs font-medium text-neutral-300 block mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Transmit Mental Intention</span>
          </label>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleTransmit(thoughtInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={thoughtInput}
              onChange={(e) => setThoughtInput(e.target.value)}
              placeholder="Think or type any command (e.g. 'Reroute satellite telemetry through ThinkPad', 'Mute Buds 3 FE')..."
              className="flex-1 bg-black/50 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
            />
            <button
              type="submit"
              disabled={isTransmitting || !thoughtInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition-colors flex items-center gap-2 disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Transmit</span>
            </button>
          </form>

          {/* Quick thought chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-white/[0.06]">
            <span className="text-[11px] text-neutral-400 font-mono">Quick Thoughts:</span>
            {quickThoughts.map((qt, i) => (
              <button
                key={i}
                onClick={() => handleTransmit(qt)}
                className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.06] transition-colors"
              >
                {qt}
              </button>
            ))}
          </div>

          {lastTransmittedMsg && (
            <div className="mt-3 p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{lastTransmittedMsg}</span>
            </div>
          )}
        </div>

        {/* Daily Target Levels & HUD Progress Rings for Dopamine and Acetylcholine */}
        {(() => {
          const daLevel = neuroState.neurotransmitters.dopamine.level;
          const achLevel = neuroState.neurotransmitters.acetylcholine.level;
          const daTarget = activeDailyTargets.dopamine;
          const achTarget = activeDailyTargets.acetylcholine;

          const daPct = Math.min(100, Math.max(0, Math.round((daLevel / Math.max(1, daTarget)) * 100)));
          const achPct = Math.min(100, Math.max(0, Math.round((achLevel / Math.max(1, achTarget)) * 100)));

          const daAvgPct = Math.min(
            100,
            Math.max(0, Math.round((eodSummaryReport.avgDopamine / Math.max(1, daTarget)) * 100))
          );
          const achAvgPct = Math.min(
            100,
            Math.max(0, Math.round((eodSummaryReport.avgAcetylcholine / Math.max(1, achTarget)) * 100))
          );

          const radius = 38;
          const circumference = 2 * Math.PI * radius;
          const daDashOffset = circumference - (daPct / 100) * circumference;
          const achDashOffset = circumference - (achPct / 100) * circumference;

          return (
            <div className="mt-5 p-5 rounded-xl bg-black/45 border border-sky-500/25 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-semibold text-white">
                      Daily Dopamine &amp; Acetylcholine Target Goals (HUD Progress Rings)
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      SYNCED TO MAIN HUD
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Configure Master Leo&apos;s daily target levels for Dopamine (`ng/dL`) and Acetylcholine (`pmol/mL`). Progress rings update in real time across both this Hub and the main Adaptive HUD.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: 'Balanced Flow (88 / 90)', da: 88, ach: 90 },
                    { label: 'Peak Cognition (94 / 96)', da: 94, ach: 96 },
                    { label: 'Sovereign Overclock (98 / 99)', da: 98, ach: 99 }
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => {
                        jarvisAudio.playSound('blip');
                        updateDailyTargets({ dopamine: preset.da, acetylcholine: preset.ach });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-neutral-300 hover:text-white transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dopamine Daily Target Card + SVG Ring */}
                <div className="p-4 rounded-xl bg-black/50 border border-amber-500/25 flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="7"
                        fill="transparent"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="#fbbf24"
                        strokeWidth="7"
                        strokeDasharray={circumference}
                        strokeDashoffset={daDashOffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-sm font-mono font-bold text-amber-300">{daPct}%</span>
                      <span className="text-[9px] font-mono text-neutral-400">DA GOAL</span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-white uppercase tracking-wide block">
                          Dopamine Daily Goal
                        </span>
                        <span className="text-[11px] font-mono text-amber-300">
                          Current: {daLevel} ng/dL / Target: {daTarget} ng/dL
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          daPct >= 100
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                        }`}
                      >
                        {daPct >= 100 ? 'TARGET ACHIEVED' : `${(daTarget - daLevel).toFixed(1)} ng to Goal`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                        <span>Set Daily Target (60 – 110 ng/dL):</span>
                        <input
                          type="number"
                          min={60}
                          max={110}
                          step={0.5}
                          value={daTarget}
                          onChange={(e) =>
                            updateDailyTargets({
                              ...activeDailyTargets,
                              dopamine: Number(e.target.value)
                            })
                          }
                          className="w-16 bg-black/70 border border-white/15 rounded px-1.5 py-0.5 text-right text-amber-300 font-bold"
                        />
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={110}
                        step={0.5}
                        value={daTarget}
                        onChange={(e) =>
                          updateDailyTargets({
                            ...activeDailyTargets,
                            dopamine: Number(e.target.value)
                          })
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 pt-1 border-t border-white/[0.06]">
                      <span>24h Mean Progress: {daAvgPct}% ({eodSummaryReport.avgDopamine} ng/dL)</span>
                      <span className="text-amber-300">Peak: {eodSummaryReport.peakDopamine} ng/dL</span>
                    </div>
                  </div>
                </div>

                {/* Acetylcholine Daily Target Card + SVG Ring */}
                <div className="p-4 rounded-xl bg-black/50 border border-cyan-500/25 flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="7"
                        fill="transparent"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="#22d3ee"
                        strokeWidth="7"
                        strokeDasharray={circumference}
                        strokeDashoffset={achDashOffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-sm font-mono font-bold text-cyan-300">{achPct}%</span>
                      <span className="text-[9px] font-mono text-neutral-400">ACh GOAL</span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-white uppercase tracking-wide block">
                          Acetylcholine Daily Goal
                        </span>
                        <span className="text-[11px] font-mono text-cyan-300">
                          Current: {achLevel} pmol/mL / Target: {achTarget} pmol/mL
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          achPct >= 100
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-cyan-500/15 text-cyan-200 border-cyan-500/30'
                        }`}
                      >
                        {achPct >= 100 ? 'TARGET ACHIEVED' : `${(achTarget - achLevel).toFixed(1)} pmol to Goal`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                        <span>Set Daily Target (60 – 110 pmol/mL):</span>
                        <input
                          type="number"
                          min={60}
                          max={110}
                          step={0.5}
                          value={achTarget}
                          onChange={(e) =>
                            updateDailyTargets({
                              ...activeDailyTargets,
                              acetylcholine: Number(e.target.value)
                            })
                          }
                          className="w-16 bg-black/70 border border-white/15 rounded px-1.5 py-0.5 text-right text-cyan-300 font-bold"
                        />
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={110}
                        step={0.5}
                        value={achTarget}
                        onChange={(e) =>
                          updateDailyTargets({
                            ...activeDailyTargets,
                            acetylcholine: Number(e.target.value)
                          })
                        }
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 pt-1 border-t border-white/[0.06]">
                      <span>24h Mean Progress: {achAvgPct}% ({eodSummaryReport.avgAcetylcholine} pmol/mL)</span>
                      <span className="text-cyan-300">Peak: {eodSummaryReport.peakAcetylcholine} pmol/mL</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Deep Work Session Timer (Pomodoro Technique, Auto Notification Silence & Dopamine Focus Tracker) */}
      <DeepWorkSessionTimer
        neuroState={neuroState}
        isNonCriticalSilenced={isNonCriticalSilenced}
        silencedNotificationsCount={silencedNotificationsCount}
        onSilenceNonCriticalChange={setIsNonCriticalSilenced}
        onSimulateSuppressedNotification={() => {
          setSilencedNotificationsCount((c) => c + 1);
          dispatchDesktopFocusNotification(
            neuroState.currentMentalFocus,
            'Non-Critical Background Sync Notification',
            42,
            ['sync']
          );
        }}
        onUpdateNeurotransmitterLevel={onUpdateNeurotransmitterLevel}
      />

      {/* Biometric Correlation Report: Galaxy Ring HRV vs. Daily Neurotransmitter Levels & Peak Performance Patterns */}
      <BiometricCorrelationReport
        neuroState={neuroState}
        fluctuationLog={fluctuationLog}
        devices={devices}
        onApplyRecommendedTargets={updateDailyTargets}
      />

      {/* Galaxy Ring 24-Hour Heart-Rate Trend vs. Alpha & Gamma Brainwave Correlation */}
      <GalaxyRingHeartRateChart
        neuroState={neuroState}
        devices={devices}
        fluctuationLog={fluctuationLog}
      />

      {/* D3.js 24-Hour Neuro-Transmitter & Brainwave Timeline Visualization */}
      <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-white">
                D3.js 24-Hour Neuro-Transmitter &amp; Brainwave Correlation Timeline
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                24H LONG-TERM SYNAPTIC MAPPING
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Multi-layered D3.js timeline mapping historical neurotransmitter concentrations (Dopamine, Acetylcholine, Serotonin, GABA) against EEG spectral intensities (Gamma, Beta, Alpha, Theta) across a 24-hour cycle for Master Leo.
            </p>
          </div>

          {/* Horizon & Layer Mode Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-black/50 border border-white/[0.08] rounded-lg p-0.5 text-[11px] font-mono">
              <button
                onClick={() => {
                  setTimelineHorizonMode('24H_WINDOW');
                  setSelectedTimelineIndex(null);
                  jarvisAudio.playSound('blip');
                }}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  timelineHorizonMode === '24H_WINDOW'
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-500/40 font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                24H Horizon
              </button>
              <button
                onClick={() => {
                  setTimelineHorizonMode('RECORDED_STREAM');
                  setSelectedTimelineIndex(null);
                  jarvisAudio.playSound('blip');
                }}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  timelineHorizonMode === 'RECORDED_STREAM'
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-500/40 font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Recorded Stream ({fluctuationLog.length})
              </button>
            </div>

            <div className="flex items-center bg-black/50 border border-white/[0.08] rounded-lg p-0.5 text-[11px] font-mono">
              {(
                [
                  ['ALL', 'Combined Overlay'],
                  ['BRAINWAVES', 'Brainwaves Only'],
                  ['NEUROTRANSMITTERS', 'Neurotransmitters Only']
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => {
                    setTimelineLayerMode(mode);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    timelineLayerMode === mode
                      ? 'bg-purple-500/25 text-purple-200 border border-purple-500/40 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Series Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-black/40 p-3 rounded-xl border border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-neutral-500 uppercase mr-1">
              EEG Bands (Solid):
            </span>
            {[
              { key: 'gamma', label: 'Gamma (42Hz)', color: 'bg-purple-400', text: 'text-purple-300' },
              { key: 'beta', label: 'Beta (22Hz)', color: 'bg-sky-400', text: 'text-sky-300' },
              { key: 'alpha', label: 'Alpha (10.5Hz)', color: 'bg-emerald-400', text: 'text-emerald-300' },
              { key: 'theta', label: 'Theta (6.2Hz)', color: 'bg-indigo-400', text: 'text-indigo-300' }
            ].map((item) => {
              const active = visibleSeries[item.key];
              return (
                <button
                  key={item.key}
                  onClick={() => toggleSeriesVisibility(item.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                    active
                      ? `bg-white/[0.06] border-white/20 ${item.text}`
                      : 'bg-black/30 border-white/[0.04] text-neutral-500 opacity-60'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${item.color}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-neutral-500 uppercase mr-1">
              Neurotransmitters (Dashed):
            </span>
            {[
              { key: 'dopamine', label: 'Dopamine', color: 'bg-amber-400', text: 'text-amber-300' },
              { key: 'acetylcholine', label: 'Acetylcholine', color: 'bg-cyan-400', text: 'text-cyan-300' },
              { key: 'serotonin', label: 'Serotonin', color: 'bg-pink-400', text: 'text-pink-300' },
              { key: 'gaba', label: 'GABA', color: 'bg-lime-400', text: 'text-lime-300' }
            ].map((item) => {
              const active = visibleSeries[item.key];
              return (
                <button
                  key={item.key}
                  onClick={() => toggleSeriesVisibility(item.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                    active
                      ? `bg-white/[0.06] border-white/20 ${item.text}`
                      : 'bg-black/30 border-white/[0.04] text-neutral-500 opacity-60'
                  }`}
                >
                  <span className={`w-2.5 h-0.5 ${item.color}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* D3 SVG Canvas */}
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.06]">
          <div className="w-full overflow-x-auto">
            <svg
              ref={timelineSvgRef}
              viewBox="0 0 860 275"
              className="w-full h-auto min-w-[620px] max-h-[290px]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.05] text-[10px] font-mono text-neutral-400">
            <span>
              Click any point along the 24-hour curve to inspect synchronized neurotransmitter &amp; EEG correlation.
            </span>
            <span className="text-sky-300">
              Inspected Time Slot: <strong>{inspectedTimelinePoint?.label}</strong> ({inspectedTimelinePoint?.sourceType.replace('_', ' ')})
            </span>
          </div>
        </div>

        {/* Inspected Timeline Point + 24-Hour Pearson Correlation Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {inspectedTimelinePoint && (
            <div className="lg:col-span-7 p-3.5 rounded-xl bg-black/40 border border-sky-500/25 space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                <span className="text-xs font-semibold text-white font-mono">
                  TIME SLOT SNAPSHOT · {inspectedTimelinePoint.label}
                </span>
                <span className="text-[10px] font-mono text-emerald-400">
                  Stress Index: {inspectedTimelinePoint.stress}%
                </span>
              </div>

              <p className="text-xs text-neutral-200 font-medium truncate">
                Correlated Focus: <span className="text-sky-300">&ldquo;{inspectedTimelinePoint.focusState}&rdquo;</span>
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono pt-1">
                <div className="p-2 rounded bg-white/[0.02] border border-white/[0.05]">
                  <span className="text-[10px] text-neutral-500 block">GAMMA / BETA</span>
                  <span className="text-purple-300 font-semibold">{inspectedTimelinePoint.gamma}%</span>
                  <span className="text-neutral-500"> / </span>
                  <span className="text-sky-300 font-semibold">{inspectedTimelinePoint.beta}%</span>
                </div>
                <div className="p-2 rounded bg-white/[0.02] border border-white/[0.05]">
                  <span className="text-[10px] text-neutral-500 block">ALPHA / THETA</span>
                  <span className="text-emerald-300 font-semibold">{inspectedTimelinePoint.alpha}%</span>
                  <span className="text-neutral-500"> / </span>
                  <span className="text-indigo-300 font-semibold">{inspectedTimelinePoint.theta}%</span>
                </div>
                <div className="p-2 rounded bg-white/[0.02] border border-white/[0.05]">
                  <span className="text-[10px] text-neutral-500 block">DOPAMINE / ACh</span>
                  <span className="text-amber-300 font-semibold">{inspectedTimelinePoint.dopamine}</span>
                  <span className="text-neutral-500"> / </span>
                  <span className="text-cyan-300 font-semibold">{inspectedTimelinePoint.acetylcholine}</span>
                </div>
                <div className="p-2 rounded bg-white/[0.02] border border-white/[0.05]">
                  <span className="text-[10px] text-neutral-500 block">5-HT / GABA</span>
                  <span className="text-pink-300 font-semibold">{inspectedTimelinePoint.serotonin}</span>
                  <span className="text-neutral-500"> / </span>
                  <span className="text-lime-300 font-semibold">{inspectedTimelinePoint.gaba}</span>
                </div>
              </div>
            </div>
          )}

          {/* 24-Hour Long-Term Pearson Correlation Coefficients */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-neutral-400 block">
                  DOPAMINE ↔ GAMMA COUPLING
                </span>
                <span className="text-[11px] text-neutral-300">
                  Goal-Directed Problem Solving
                </span>
              </div>
              <span className="text-sm font-mono font-bold text-amber-300">
                r = {pearsonMetrics.dopamineGammaR >= 0 ? `+${pearsonMetrics.dopamineGammaR}` : pearsonMetrics.dopamineGammaR}
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-neutral-400 block">
                  ACETYLCHOLINE ↔ BETA COUPLING
                </span>
                <span className="text-[11px] text-neutral-300">
                  Synaptic Plasticity &amp; Execution
                </span>
              </div>
              <span className="text-sm font-mono font-bold text-cyan-300">
                r = {pearsonMetrics.achBetaR >= 0 ? `+${pearsonMetrics.achBetaR}` : pearsonMetrics.achBetaR}
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-neutral-400 block">
                  SEROTONIN ↔ ALPHA FLOW COUPLING
                </span>
                <span className="text-[11px] text-neutral-300">
                  Autonomic Equilibrium &amp; Calm Focus
                </span>
              </div>
              <span className="text-sm font-mono font-bold text-emerald-300">
                r = {pearsonMetrics.serotoninAlphaR >= 0 ? `+${pearsonMetrics.serotoninAlphaR}` : pearsonMetrics.serotoninAlphaR}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* D3.js Predictive Brainwave & Neuro-Transmitter Trend Graph (+60 Min Linear Regression Forecast) */}
      <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                D3.js Predictive Brainwave &amp; Neuro-Transmitter Trend (+60 Min Linear Regression)
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                OLS REGRESSION FORECAST
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Forecasts Master Leo&apos;s neurotransmitter activity and EEG spectral trajectories over the next 60 minutes (`+10m` to `+60m`) using Ordinary Least Squares ($y = mx + b$) linear regression fitted to current historical trends.
            </p>
          </div>

          {/* Primary Regression Target Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-neutral-400 uppercase mr-1">
              Forecast Target:
            </span>
            {(
              [
                { key: 'dopamine', label: 'Dopamine', color: 'text-amber-300 border-amber-500/40 bg-amber-500/15' },
                { key: 'acetylcholine', label: 'Acetylcholine', color: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/15' },
                { key: 'serotonin', label: 'Serotonin', color: 'text-pink-300 border-pink-500/40 bg-pink-500/15' },
                { key: 'gaba', label: 'GABA', color: 'text-lime-300 border-lime-500/40 bg-lime-500/15' },
                { key: 'gamma', label: 'Gamma (42Hz)', color: 'text-purple-300 border-purple-500/40 bg-purple-500/15' },
                { key: 'beta', label: 'Beta (22Hz)', color: 'text-sky-300 border-sky-500/40 bg-sky-500/15' },
                { key: 'alpha', label: 'Alpha (10.5Hz)', color: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15' }
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                onClick={() => {
                  setPrimaryForecastMetric(m.key);
                  jarvisAudio.playSound('blip');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                  primaryForecastMetric === m.key
                    ? `${m.color} font-semibold`
                    : 'bg-black/40 border-white/[0.06] text-neutral-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* D3 Predictive Linear Regression SVG Canvas */}
        <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.06]">
          <div className="w-full overflow-x-auto">
            <svg
              ref={predictiveSvgRef}
              viewBox="0 0 860 265"
              className="w-full h-auto min-w-[620px] max-h-[280px]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.05] text-[10px] font-mono text-neutral-400">
            <span>
              Solid Line: Observed Historical Trend (-60m → NOW) · Dashed Line + Shaded Corridor: OLS Linear Regression Forecast (NOW → +60m, ±1.5σ)
            </span>
            <span className="text-amber-300">
              Model Fit: R² = {predictiveRegressionModel.regressions[primaryForecastMetric].rSquared} · Slope m ={' '}
              {predictiveRegressionModel.regressions[primaryForecastMetric].slope >= 0
                ? `+${predictiveRegressionModel.regressions[primaryForecastMetric].slope}`
                : predictiveRegressionModel.regressions[primaryForecastMetric].slope}{' '}
              / 10min
            </span>
          </div>
        </div>

        {/* Regression Forecast Summary Cards (+60m Projections & Selected Horizon Inspector) */}
        {(() => {
          const activePt =
            predictiveRegressionModel.allPoints[selectedForecastStep] ||
            predictiveRegressionModel.allPoints[predictiveRegressionModel.allPoints.length - 1];
          const reg = predictiveRegressionModel.regressions[primaryForecastMetric];
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] text-neutral-500 block">
                  INSPECTED HORIZON ({activePt.label})
                </span>
                <span className="text-base font-bold text-white block mt-1">
                  {primaryForecastMetric.toUpperCase()}: {activePt[primaryForecastMetric]}
                </span>
                <span className="text-[10px] text-sky-400 block mt-0.5">
                  {activePt.isForecast ? 'Linear Regression Projection' : 'Observed Historical Telemetry'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] text-neutral-500 block">
                  +60 MIN DOPAMINE &amp; ACh FORECAST
                </span>
                <span className="text-base font-bold text-amber-300 block mt-1">
                  DA: {predictiveRegressionModel.forecastPoints[5].dopamine} ng · ACh:{' '}
                  {predictiveRegressionModel.forecastPoints[5].acetylcholine} pmol
                </span>
                <span className="text-[10px] text-neutral-400 block mt-0.5">
                  Hourly Δ: {predictiveRegressionModel.regressions.dopamine.hourlyDelta >= 0 ? '+' : ''}
                  {predictiveRegressionModel.regressions.dopamine.hourlyDelta} ng/hr
                </span>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] text-neutral-500 block">
                  +60 MIN GAMMA &amp; ALPHA FORECAST
                </span>
                <span className="text-base font-bold text-purple-300 block mt-1">
                  Gamma: {predictiveRegressionModel.forecastPoints[5].gamma}% · Alpha:{' '}
                  {predictiveRegressionModel.forecastPoints[5].alpha}%
                </span>
                <span className="text-[10px] text-neutral-400 block mt-0.5">
                  Hourly Δ: {predictiveRegressionModel.regressions.gamma.hourlyDelta >= 0 ? '+' : ''}
                  {predictiveRegressionModel.regressions.gamma.hourlyDelta}% Gamma/hr
                </span>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] text-neutral-500 block">
                  OLS EQUATION &amp; CONFIDENCE
                </span>
                <span className="text-sm font-bold text-emerald-400 block mt-1">
                  y = {reg.slope}x + {reg.intercept}
                </span>
                <span className="text-[10px] text-neutral-400 block mt-0.5">
                  R² = {reg.rSquared} · Residual σ = ±{reg.stdErr}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Scrollable Biometric Fluctuation History Log & Mental Focus Correlation Engine */}
      <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-semibold text-white">
                Biometric Fluctuation History Log &amp; Mental Focus Correlation
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/10 text-sky-300 border border-sky-500/25">
                {fluctuationLog.length} RECORDED POINTS
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Scrollable chronological log of recorded EEG spectral shifts, neurotransmitter proxies, and autonomic stress markers correlated with Master Leo&apos;s active mental focus states.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setIsAutoRecording((prev) => !prev);
                jarvisAudio.playSound('blip');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors flex items-center gap-1.5 ${
                isAutoRecording
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
              }`}
              title="Toggle automatic recording of live biometric fluctuations"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isAutoRecording ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'}`} />
              <span>{isAutoRecording ? 'AUTO-LOG: ON' : 'AUTO-LOG: PAUSED'}</span>
            </button>

            <button
              onClick={() => {
                jarvisAudio.playSound('synapse');
                recordBiometricFluctuation(
                  'MANUAL_MARKER',
                  `Manual correlation checkpoint recorded by Master Leo`
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Record Biometric Point</span>
            </button>

            <button
              onClick={() => {
                jarvisAudio.playSound('blip');
                const now = new Date();
                const resetEntry: BiometricFluctuationEntry = {
                  id: `bio-${now.getTime()}`,
                  timestampIso: now.toISOString(),
                  timeFormatted: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                  triggerType: 'MANUAL_MARKER',
                  triggerNote: 'Biometric history log reset to current live baseline',
                  mentalFocus: neuroState.currentMentalFocus,
                  neuralMode,
                  stressLevel,
                  thoughtConfidence: neuroState.thoughtIntentConfidence,
                  dominantBand: getDominantBand(neuroState.brainwaves),
                  brainwaves: {
                    delta: neuroState.brainwaves.delta.power,
                    theta: neuroState.brainwaves.theta.power,
                    alpha: neuroState.brainwaves.alpha.power,
                    beta: neuroState.brainwaves.beta.power,
                    gamma: neuroState.brainwaves.gamma.power
                  },
                  neurotransmitters: {
                    dopamine: neuroState.neurotransmitters.dopamine.level,
                    acetylcholine: neuroState.neurotransmitters.acetylcholine.level,
                    serotonin: neuroState.neurotransmitters.serotonin.level,
                    gaba: neuroState.neurotransmitters.gaba.level
                  },
                  deltas: {
                    alphaDelta: 0,
                    betaDelta: 0,
                    gammaDelta: 0,
                    dopamineDelta: 0,
                    stressDelta: 0
                  }
                };
                setFluctuationLog([resetEntry]);
                setSelectedEntryId(resetEntry.id);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-red-950/40 border border-white/[0.08] hover:border-red-500/30 text-neutral-400 hover:text-red-300 text-xs transition-colors flex items-center gap-1"
              title="Reset history log to current live baseline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-black/40 p-3 rounded-xl border border-white/[0.06]">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearchQuery}
              onChange={(e) => setLogSearchQuery(e.target.value)}
              placeholder="Search past mental focus states, trigger events, or timestamps..."
              className="w-full bg-black/60 border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono">
              <Filter className="w-3 h-3 text-neutral-500" />
              <span>Trigger:</span>
            </div>
            {(
              [
                ['ALL', 'All'],
                ['FOCUS_SHIFT', 'Focus Shifts'],
                ['THOUGHT_INTENT', 'Thoughts'],
                ['STRESS_VARIANCE', 'Stress'],
                ['LIVE_TELEMETRY', 'Telemetry'],
                ['MANUAL_MARKER', 'Manual']
              ] as Array<['ALL' | BiometricTriggerType, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTriggerFilter(key)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors border ${
                  triggerFilter === key
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    : 'bg-white/[0.02] text-neutral-400 border-white/[0.06] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}

            <div className="h-4 w-[1px] bg-white/10 mx-1 hidden sm:block" />

            <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono">
              <SlidersHorizontal className="w-3 h-3 text-neutral-500" />
              <span>Band:</span>
            </div>
            {(['ALL', 'GAMMA', 'BETA', 'ALPHA'] as const).map((band) => (
              <button
                key={band}
                onClick={() => setBandFilter(band)}
                className={`px-2 py-1 rounded text-[10px] font-mono transition-colors border ${
                  bandFilter === band
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-white/[0.02] text-neutral-400 border-white/[0.06] hover:text-white'
                }`}
              >
                {band}
              </button>
            ))}
          </div>
        </div>

        {/* Main Split View: Scrollable Fluctuation History Log (Left) + Focus Correlation Inspector (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Scrollable Chronological Biometric Fluctuation Log */}
          <div className="lg:col-span-7 flex flex-col bg-black/30 rounded-xl border border-white/[0.06] overflow-hidden">
            <div className="px-4 py-2.5 bg-black/50 border-b border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-400">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span>CHRONOLOGICAL BIOMETRIC STREAM (SCROLLABLE)</span>
              </span>
              <span>Showing {filteredLog.length} of {fluctuationLog.length} entries</span>
            </div>

            <div className="max-h-[430px] overflow-y-auto divide-y divide-white/[0.06] scrollbar-thin">
              {filteredLog.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No recorded biometric fluctuations match the current filter criteria.
                </div>
              ) : (
                filteredLog.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id;
                  return (
                    <div
                      key={entry.id}
                      onClick={() => {
                        setSelectedEntryId(entry.id);
                        jarvisAudio.playSound('blip');
                      }}
                      className={`p-3.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-sky-950/35 border-l-2 border-l-sky-400'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-white">
                            {entry.timeFormatted}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${getTriggerBadgeStyle(
                              entry.triggerType
                            )}`}
                          >
                            {entry.triggerType.replace('_', ' ')}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/[0.05] text-neutral-300 border border-white/[0.08]">
                            DOMINANT: {entry.dominantBand}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span className="text-neutral-400">
                            Confidence: <strong className="text-emerald-400">{entry.thoughtConfidence}%</strong>
                          </span>
                          <span className="text-neutral-500">|</span>
                          <span className="text-neutral-400">
                            Stress: <strong className={entry.stressLevel > 35 ? 'text-amber-400' : 'text-sky-300'}>{entry.stressLevel}%</strong>
                          </span>
                        </div>
                      </div>

                      {/* Mental Focus State correlated at this timestamp */}
                      <div className="p-2 rounded-lg bg-black/40 border border-white/[0.05] mb-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">
                            Correlated Mental Focus State:
                          </span>
                          <span className="text-[10px] font-mono text-purple-300">
                            Mode: {entry.neuralMode.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-white mt-0.5 truncate">
                          &ldquo;{entry.mentalFocus}&rdquo;
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
                          {entry.triggerNote}
                        </p>
                      </div>

                      {/* Biometric Values & Fluctuation Deltas */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                        <div className="px-2 py-1 rounded bg-white/[0.02] border border-white/[0.05] flex items-center justify-between">
                          <span className="text-neutral-400">Alpha:</span>
                          <div className="flex items-center gap-1">
                            <span className="text-emerald-300 font-semibold">{entry.brainwaves.alpha}%</span>
                            {renderDeltaBadge(entry.deltas.alphaDelta)}
                          </div>
                        </div>

                        <div className="px-2 py-1 rounded bg-white/[0.02] border border-white/[0.05] flex items-center justify-between">
                          <span className="text-neutral-400">Gamma:</span>
                          <div className="flex items-center gap-1">
                            <span className="text-purple-300 font-semibold">{entry.brainwaves.gamma}%</span>
                            {renderDeltaBadge(entry.deltas.gammaDelta)}
                          </div>
                        </div>

                        <div className="px-2 py-1 rounded bg-white/[0.02] border border-white/[0.05] flex items-center justify-between">
                          <span className="text-neutral-400">Dopamine:</span>
                          <div className="flex items-center gap-1">
                            <span className="text-sky-300 font-semibold">{entry.neurotransmitters.dopamine}</span>
                            {renderDeltaBadge(entry.deltas.dopamineDelta, '')}
                          </div>
                        </div>

                        <div className="px-2 py-1 rounded bg-white/[0.02] border border-white/[0.05] flex items-center justify-between">
                          <span className="text-neutral-400">ACh:</span>
                          <span className="text-indigo-300 font-semibold">
                            {entry.neurotransmitters.acetylcholine} pmol
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Mental Focus Correlation & Live Delta Inspector */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            {selectedEntry && (
              <div className="p-4 rounded-xl bg-black/40 border border-sky-500/30 space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <div className="flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-semibold text-white">
                      Historical Point vs. Live State Correlation
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-sky-300">
                    {selectedEntry.timeFormatted}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-black/50 border border-white/[0.06] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-neutral-500">
                      HISTORICAL MENTAL FOCUS STATE
                    </span>
                    {onFocusChange && selectedEntry.mentalFocus !== neuroState.currentMentalFocus && (
                      <button
                        onClick={() => {
                          jarvisAudio.playSound('synapse');
                          onFocusChange(selectedEntry.mentalFocus);
                          jarvisAudio.speakJarvis(`Restoring historical mental focus state: ${selectedEntry.mentalFocus}`);
                        }}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Restore Focus</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-white">
                    &ldquo;{selectedEntry.mentalFocus}&rdquo;
                  </p>
                  <p className="text-[11px] text-neutral-400">
                    Event: {selectedEntry.triggerNote}
                  </p>
                </div>

                {/* Side-by-Side Biometric Comparison Table */}
                <div className="space-y-1.5 text-xs font-mono">
                  <div className="grid grid-cols-4 text-[10px] text-neutral-500 pb-1 border-b border-white/[0.06]">
                    <span>BIOMETRIC MARKER</span>
                    <span className="text-right">LOGGED</span>
                    <span className="text-right">CURRENT</span>
                    <span className="text-right">VARIANCE</span>
                  </div>

                  {[
                    {
                      label: 'Alpha Flow (10.5Hz)',
                      past: selectedEntry.brainwaves.alpha,
                      live: neuroState.brainwaves.alpha.power,
                      unit: '%'
                    },
                    {
                      label: 'Beta Cognition (22Hz)',
                      past: selectedEntry.brainwaves.beta,
                      live: neuroState.brainwaves.beta.power,
                      unit: '%'
                    },
                    {
                      label: 'Gamma Peak (42Hz)',
                      past: selectedEntry.brainwaves.gamma,
                      live: neuroState.brainwaves.gamma.power,
                      unit: '%'
                    },
                    {
                      label: 'Dopamine Proxy',
                      past: selectedEntry.neurotransmitters.dopamine,
                      live: neuroState.neurotransmitters.dopamine.level,
                      unit: ' ng'
                    },
                    {
                      label: 'Acetylcholine',
                      past: selectedEntry.neurotransmitters.acetylcholine,
                      live: neuroState.neurotransmitters.acetylcholine.level,
                      unit: ' pmol'
                    },
                    {
                      label: 'Stress Marker',
                      past: selectedEntry.stressLevel,
                      live: stressLevel,
                      unit: '%'
                    }
                  ].map((row) => {
                    const diff = Number((row.live - row.past).toFixed(1));
                    return (
                      <div
                        key={row.label}
                        className="grid grid-cols-4 items-center py-1 border-b border-white/[0.04] text-[11px]"
                      >
                        <span className="text-neutral-300 truncate">{row.label}</span>
                        <span className="text-right text-neutral-400">
                          {row.past}
                          {row.unit}
                        </span>
                        <span className="text-right text-white font-semibold">
                          {row.live}
                          {row.unit}
                        </span>
                        <span className="text-right">
                          {renderDeltaBadge(diff, row.unit)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Aggregated Mental Focus State Correlation Matrix */}
            <div className="p-4 rounded-xl bg-black/40 border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-xs font-semibold text-white">
                    Aggregated Focus-to-Biometric Correlation
                  </span>
                </div>
                <span className="text-[10px] font-mono text-neutral-500">
                  {focusCorrelationSummary.length} Focus States
                </span>
              </div>

              <div className="max-h-[165px] overflow-y-auto space-y-2 pr-1">
                {focusCorrelationSummary.map((item) => (
                  <div
                    key={item.focus}
                    onClick={() => {
                      setLogSearchQuery(item.focus);
                      jarvisAudio.playSound('blip');
                    }}
                    className="p-2.5 rounded-lg bg-black/50 border border-white/[0.06] hover:border-purple-500/40 transition-colors cursor-pointer"
                    title="Click to filter log by this mental focus state"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-white truncate">
                        {item.focus}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 shrink-0">
                        {item.samples} {item.samples === 1 ? 'pt' : 'pts'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mt-1.5 text-[10px] font-mono text-neutral-400">
                      <span>
                        Alpha: <strong className="text-emerald-400">{item.avgAlpha}%</strong>
                      </span>
                      <span>
                        Gamma: <strong className="text-purple-300">{item.avgGamma}%</strong>
                      </span>
                      <span>
                        DA: <strong className="text-sky-300">{item.avgDopamine}</strong>
                      </span>
                      <span>
                        Stress: <strong className="text-neutral-200">{item.avgStress}%</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Notification System (Notification API · Focus Shift & High-Priority Task Keyword Monitor) */}
      <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-semibold text-white">
                Desktop Notification System (Focus Shift &amp; High-Priority Task Keyword Monitor)
              </h3>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                  notificationPermission === 'granted'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                OS NOTIFICATION API: {notificationPermission.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Dispatches native browser `Notification` API desktop alerts whenever `currentMentalFocus` diverges significantly (&ge;35% token shift) or matches a defined high-priority sovereign task keyword.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                onClick={requestDesktopNotificationPermission}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Grant Desktop Notification Permission</span>
              </button>
            )}

            <button
              onClick={() => {
                const lower = neuroState.currentMentalFocus.toLowerCase();
                const matched = highPriorityKeywords.filter((k) => lower.includes(k));
                dispatchDesktopFocusNotification(
                  neuroState.currentMentalFocus,
                  `JARVIS Manual Desktop Focus Alert`,
                  48,
                  matched.length > 0 ? matched : ['sovereign-task']
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-mono flex items-center gap-1.5 transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Test Desktop Notification</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* High-Priority Task Keywords Configurator */}
          <div className="lg:col-span-5 p-3.5 rounded-xl bg-black/40 border border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-purple-400" />
                <span>High-Priority Task Keywords ({highPriorityKeywords.length})</span>
              </span>
              <span className="text-[10px] font-mono text-neutral-500">Auto-Match Active</span>
            </div>

            <form onSubmit={handleAddPriorityKeyword} className="flex gap-2">
              <input
                type="text"
                value={newKeywordInput}
                onChange={(e) => setNewKeywordInput(e.target.value)}
                placeholder="Add priority keyword (e.g. 'docker', 'llm')..."
                className="flex-1 bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-purple-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 text-xs font-mono transition-colors"
              >
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {highPriorityKeywords.map((kw) => {
                const isMatchedNow = neuroState.currentMentalFocus
                  .toLowerCase()
                  .includes(kw.toLowerCase());
                return (
                  <span
                    key={kw}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                      isMatchedNow
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-white/[0.03] border-white/[0.08] text-neutral-300'
                    }`}
                  >
                    <span>#{kw}</span>
                    <button
                      onClick={() => handleRemovePriorityKeyword(kw)}
                      className="text-neutral-500 hover:text-red-400"
                      title={`Remove keyword ${kw}`}
                    >
                      &times;
                    </button>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Dispatched Desktop Notification Feed */}
          <div className="lg:col-span-7 p-3.5 rounded-xl bg-black/40 border border-white/[0.06] space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
              <span className="text-xs font-semibold text-white font-mono">
                DISPATCHED DESKTOP NOTIFICATIONS ({desktopNotificationHistory.length})
              </span>
              <span className="text-[10px] font-mono text-sky-300">
                Active Focus: &ldquo;{neuroState.currentMentalFocus.slice(0, 38)}...&rdquo;
              </span>
            </div>

            <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1">
              {desktopNotificationHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-neutral-500 font-mono">
                  Shift mental focus or click &ldquo;Test Desktop Notification&rdquo; to dispatch a notification.
                </div>
              ) : (
                desktopNotificationHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg bg-black/60 border border-sky-500/25 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-sky-200">{item.title}</span>
                      <div className="flex items-center gap-2 text-[10px] font-mono">
                        <span className="text-emerald-400">
                          {item.dispatchedViaOsApi ? 'OS Pop-up + HUD' : 'HUD Notification'}
                        </span>
                        <span className="text-neutral-500">{item.time}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-neutral-300">{item.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* End-of-Day (EOD) Neuro-Transmitter & Mental State Summary Report */}
      <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
                End-of-Day (EOD) Neuro-Transmitter &amp; Mental State Summary Report
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {eodSummaryReport.dateLabel} · LAST COMPILED {eodReportGeneratedAt}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Synthesizes daily average neurotransmitter concentrations (Dopamine, Acetylcholine, Serotonin, GABA) and correlates them with total time spent across distinct mental states throughout the 24-hour cycle.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                const nowTime = new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit'
                });
                setEodReportGeneratedAt(nowTime);
                jarvisAudio.playSound('synapse');
                jarvisAudio.speakJarvis(
                  `End of day synaptic summary compiled for Master Leo. Daily average dopamine is ${eodSummaryReport.avgDopamine} nanograms, and acetylcholine is ${eodSummaryReport.avgAcetylcholine} picomoles across ${eodSummaryReport.mentalStateBreakdown.length} mental focus states.`
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Compile EOD Summary Now</span>
            </button>

            <button
              onClick={handleExportEodReportMarkdown}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export EOD Report (.md)</span>
            </button>
          </div>
        </div>

        {/* Daily Average Neurotransmitter Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
            <span className="text-[10px] text-neutral-500 block">24H AVG DOPAMINE (DA)</span>
            <span className="text-lg font-bold text-amber-300 block mt-0.5">
              {eodSummaryReport.avgDopamine} <span className="text-xs font-normal text-neutral-400">ng/dL</span>
            </span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">
              Peak: {eodSummaryReport.peakDopamine} ng/dL · Executive Drive
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
            <span className="text-[10px] text-neutral-500 block">24H AVG ACETYLCHOLINE</span>
            <span className="text-lg font-bold text-cyan-300 block mt-0.5">
              {eodSummaryReport.avgAcetylcholine} <span className="text-xs font-normal text-neutral-400">pmol/mL</span>
            </span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">
              Peak: {eodSummaryReport.peakAcetylcholine} pmol/mL · Synaptic Speed
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
            <span className="text-[10px] text-neutral-500 block">24H AVG SEROTONIN (5-HT)</span>
            <span className="text-lg font-bold text-pink-300 block mt-0.5">
              {eodSummaryReport.avgSerotonin} <span className="text-xs font-normal text-neutral-400">ng/mL</span>
            </span>
            <span className="text-[10px] text-neutral-400 block mt-0.5">
              Autonomic Mood Equilibrium
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06]">
            <span className="text-[10px] text-neutral-500 block">24H AVG GABA INHIBITORY</span>
            <span className="text-lg font-bold text-lime-300 block mt-0.5">
              {eodSummaryReport.avgGaba} <span className="text-xs font-normal text-neutral-400">umol/L</span>
            </span>
            <span className="text-[10px] text-neutral-400 block mt-0.5">
              Neural Over-Excitation Guard
            </span>
          </div>
        </div>

        {/* Correlation Table: Time Spent in Different Mental States vs. Neurotransmitter Averages */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">
              Daily Time Allocation by Mental State &amp; Correlated Neurotransmitter Averages
            </span>
            <span className="text-[10px] font-mono text-neutral-400">
              Total Tracked Window: {Math.round(eodSummaryReport.totalDayMinutes / 60)} Hours ({eodSummaryReport.totalDayMinutes} mins)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] text-neutral-500 uppercase">
                  <th className="py-2 pr-3">Mental Focus State &amp; Neural Regime</th>
                  <th className="py-2 px-2 text-right">Time Spent</th>
                  <th className="py-2 px-2 text-right">Day Share</th>
                  <th className="py-2 px-2 text-right">Avg DA</th>
                  <th className="py-2 px-2 text-right">Avg ACh</th>
                  <th className="py-2 px-2 text-right">Avg 5-HT</th>
                  <th className="py-2 px-2 text-right">Avg GABA</th>
                  <th className="py-2 pl-2 text-right">Gamma / Alpha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {eodSummaryReport.mentalStateBreakdown.map((row) => (
                  <tr key={row.mentalState} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <span className="text-white font-semibold block truncate max-w-[320px]">
                        {row.mentalState}
                      </span>
                      <span className="text-[10px] text-purple-300 block">
                        {row.dominantCategory}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right text-sky-300 font-bold">
                      {row.durationFormatted}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <div className="w-12 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 rounded-full"
                            style={{ width: `${Math.min(100, row.sharePct)}%` }}
                          />
                        </div>
                        <span className="text-neutral-300">{row.sharePct}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right text-amber-300">
                      {row.avgDopamine} ng
                    </td>
                    <td className="py-2.5 px-2 text-right text-cyan-300">
                      {row.avgAcetylcholine} pmol
                    </td>
                    <td className="py-2.5 px-2 text-right text-pink-300">
                      {row.avgSerotonin} ng
                    </td>
                    <td className="py-2.5 px-2 text-right text-lime-300">
                      {row.avgGaba} umol
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <span className="text-purple-300">{row.avgGamma}%</span>
                      <span className="text-neutral-500"> / </span>
                      <span className="text-emerald-300">{row.avgAlpha}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recharts Real-Time Heart Rate & HRV (galaxy-fitband + samsung-ring) vs. Alpha Brainwave Frequency (Hz) */}
      <WearableAlphaRechartsHub neuroState={neuroState} devices={devices} />

      {/* Lightweight Browser Voice Recognition (annyang) for Emergency Offline Satellite/Device Commands During Latency Spikes */}
      <EmergencyOfflineVoiceEngine onFocusChange={onFocusChange} />

      {/* D3.js Real-Time Temporal Spectrum Heatmap (Alpha / Beta / Gamma Intensity) */}
      <TemporalSpectralHeatmap
        neuroState={neuroState}
        neuralMode={neuralMode}
      />

      {/* Proactive Data Synchronization Engine */}
      <ProactiveSyncEngine
        neuroState={neuroState}
        onFocusChange={onFocusChange}
      />

      {/* 24-Hour Emotional State & Flow Patterns Spline Section */}
      <EmotionalStateSplineChart />

      {/* HRV-Adaptive Cognitive Resilience & Deep-Breathing Recovery Module */}
      <CognitiveResilienceModule />

      {/* Cognitive Overload Heatmap & Mandatory Break Section */}
      <CognitiveOverloadHeatmap />

      {/* 24-Hour HRV vs Neural Exertion Dual-Overlay Chart */}
      <HrvNeuralOverlayChart />

      {/* 30-Day Long-Term Neural Memory Archive & Productivity Analysis */}
      <NeuralMemoryArchive currentNeuroState={neuroState} />

      {/* Real-Time Brainwave Bands & Neurochemistry Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EEG Wave Frequency Spectrum */}
        <div className="clean-panel p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="text-xs font-semibold text-white flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-neutral-400" />
              <span>Real-Time EEG Spectral Bands</span>
            </h3>
            <span className="text-[10px] font-mono text-neutral-500">
              64-Channel @ 250Hz
            </span>
          </div>

          <div className="space-y-2.5">
            {Object.entries(neuroState.brainwaves).map(([band, data]) => {
              const isGamma = band === 'gamma';
              const isAlpha = band === 'alpha';
              return (
                <div key={band} className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium uppercase text-neutral-200">
                        {band} Wave ({data.freq})
                      </span>
                      {isGamma && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-950/50 text-purple-300 border border-purple-500/30 text-[9px] font-mono">
                          COGNITION
                        </span>
                      )}
                      {isAlpha && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950/50 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono">
                          FLOW STATE
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-neutral-300">
                      {data.power}% Power
                    </span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-white/[0.05] overflow-hidden mb-1">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isGamma ? 'bg-purple-400' : isAlpha ? 'bg-emerald-400' : 'bg-neutral-300'
                      }`}
                      style={{ width: `${data.power}%` }}
                    />
                  </div>

                  <span className="text-[11px] text-neutral-400">
                    {data.desc}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Biological Neurotransmitters Proxy & Critical Health Boundary Alert Thresholds */}
        <div className="clean-panel p-5 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h3 className="text-xs font-semibold text-white flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Synaptic Neuromodulation &amp; Critical Health Boundaries</span>
            </h3>
            <div className="flex items-center gap-2">
              {onUpdateNeurotransmitterLevel && (
                <button
                  onClick={() => {
                    // Simulate a critical dopamine & acetylcholine dip below boundary to test visual + haptic HUD alert
                    onUpdateNeurotransmitterLevel('dopamine', 58.5);
                    onUpdateNeurotransmitterLevel('acetylcholine', 64.0);
                  }}
                  className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-mono flex items-center gap-1 transition-colors"
                  title="Simulate Dopamine & Acetylcholine dropping below critical health boundary"
                >
                  <BellRing className="w-3 h-3" />
                  <span>Simulate Critical Drop</span>
                </button>
              )}
              <span className="text-[10px] font-mono text-neutral-500">
                Galaxy Ring &amp; Fitband 3 PPG
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              Object.entries(neuroState.neurotransmitters) as Array<
                [
                  'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba',
                  NeuroState['neurotransmitters']['dopamine']
                ]
              >
            ).map(([chemical, item]) => {
              const threshold = criticalThresholds[chemical];
              const isBelowThreshold = item.level < threshold;
              return (
                <div
                  key={chemical}
                  className={`p-3.5 rounded-lg border transition-all ${
                    isBelowThreshold
                      ? 'bg-red-950/35 border-red-500/50 shadow-[0_0_12px_rgba(239,68,68,0.2)]'
                      : 'bg-black/40 border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold uppercase text-neutral-100">
                        {chemical}
                      </span>
                      {isBelowThreshold && (
                        <span className="px-1.5 py-0.5 rounded bg-red-500/30 border border-red-400/40 text-red-200 text-[9px] font-mono animate-pulse">
                          CRITICAL LOW
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-mono font-bold ${
                        isBelowThreshold ? 'text-red-300' : 'text-neutral-200'
                      }`}
                    >
                      {item.level} {item.unit}
                    </span>
                  </div>

                  {/* Progress bar with Critical Threshold Marker Line */}
                  <div className="relative w-full h-2 rounded-full bg-white/[0.06] overflow-hidden my-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isBelowThreshold ? 'bg-red-400' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.min(100, item.level)}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-amber-400"
                      style={{ left: `${Math.min(98, threshold)}%` }}
                      title={`Critical Health Boundary: ${threshold} ${item.unit}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 mt-1">
                    <span>Critical Floor: {threshold} {item.unit}</span>
                    <span className={isBelowThreshold ? 'text-red-300 font-semibold' : 'text-emerald-400'}>
                      {isBelowThreshold
                        ? `-${(threshold - item.level).toFixed(1)} Below Floor`
                        : `+${(item.level - threshold).toFixed(1)} Safe Margin`}
                    </span>
                  </div>

                  {/* Interactive Critical Boundary Slider & Live Level Adjuster */}
                  <div className="mt-2.5 pt-2 border-t border-white/[0.05] space-y-1.5 text-[10px] font-mono">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-500">Alert Boundary:</span>
                      <input
                        type="range"
                        min={35}
                        max={90}
                        step={1}
                        value={threshold}
                        onChange={(e) =>
                          setCriticalThresholds((prev) => ({
                            ...prev,
                            [chemical]: Number(e.target.value)
                          }))
                        }
                        className="w-24 accent-amber-400 cursor-pointer"
                        title={`Adjust critical health boundary for ${chemical}`}
                      />
                    </div>

                    {onUpdateNeurotransmitterLevel && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-500">Test Live Level:</span>
                        <input
                          type="range"
                          min={40}
                          max={98}
                          step={0.5}
                          value={item.level}
                          onChange={(e) =>
                            onUpdateNeurotransmitterLevel(chemical, Number(e.target.value))
                          }
                          className="w-24 accent-sky-400 cursor-pointer"
                          title={`Adjust live ${chemical} level to test critical boundary alert`}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Safety Interlock Note */}
          <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.08] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-200">
              <Fingerprint className="w-4 h-4 text-neutral-400" />
              <span>Sovereign Thought Interlock &amp; Haptic Boundary Guard</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              When Dopamine, Acetylcholine, Serotonin, or GABA drops below your configured critical health boundary, Jarvis triggers a synchronized LRA haptic sequence on the Samsung Galaxy Ring and displays an immediate warning in the main Adaptive HUD.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
