import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  Wind, 
  Sparkles, 
  Play, 
  Pause, 
  RotateCcw, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Volume2,
  Shield,
  Clock
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface BreathingPattern {
  id: string;
  name: string;
  subtitle: string;
  recommendedWhen: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  holdAfterExhaleSec: number;
  targetHrvBoostMs: number;
  stressReductionPct: number;
  description: string;
}

export const CognitiveResilienceModule: React.FC = () => {
  // Breathing Patterns Library
  const patterns: BreathingPattern[] = [
    {
      id: 'coherent-01',
      name: 'Coherent Resonance (0.1 Hz)',
      subtitle: 'Optimal HRV & Baroreflex Synchronization',
      recommendedWhen: 'HRV < 55ms with sustained cognitive exertion',
      inhaleSec: 5.5,
      holdSec: 0,
      exhaleSec: 5.5,
      holdAfterExhaleSec: 0,
      targetHrvBoostMs: 24,
      stressReductionPct: 28,
      description: 'Breathing at precisely 5.5 to 6 breaths per minute synchronizes heart rate variability with blood pressure oscillations for maximum parasympathetic recovery.'
    },
    {
      id: 'box-tactical',
      name: 'Tactical Box Breathing (4-4-4-4)',
      subtitle: 'Acute Stress Control & Neural Grounding',
      recommendedWhen: 'Sudden high-stress spikes or critical system alerts',
      inhaleSec: 4,
      holdSec: 4,
      exhaleSec: 4,
      holdAfterExhaleSec: 4,
      targetHrvBoostMs: 18,
      stressReductionPct: 35,
      description: 'Equalized autonomic intervals stabilize the sympathetic nervous system and recalibrate executive decision-making under intense cognitive pressure.'
    },
    {
      id: 'vagus-478',
      name: '4-7-8 Parasympathetic Reset',
      subtitle: 'Deep Vagal Nerve Entrainment',
      recommendedWhen: 'Fitband 3 detects elevated HR (>95 BPM) or restlessness',
      inhaleSec: 4,
      holdSec: 7,
      exhaleSec: 8,
      holdAfterExhaleSec: 0,
      targetHrvBoostMs: 26,
      stressReductionPct: 40,
      description: 'Prolonged 8-second exhalation triggers the acetylcholine vagus nerve response, decelerating cardiac pacing and inducing rapid physiological calm.'
    },
    {
      id: 'physio-sigh',
      name: 'Neuro Physiological Sigh',
      subtitle: 'Instant Amygdala Down-Regulation',
      recommendedWhen: 'Acute mental tension or shallow breathing detected',
      inhaleSec: 3,
      holdSec: 1,
      exhaleSec: 6,
      holdAfterExhaleSec: 0,
      targetHrvBoostMs: 15,
      stressReductionPct: 32,
      description: 'Double inhalation reinflates collapsed alveoli, offloading accumulated carbon dioxide and normalizing cerebral blood flow in under 90 seconds.'
    }
  ];

  const [currentHrv, setCurrentHrv] = useState<number>(52); // Baseline RMSSD in ms
  const [currentStress, setCurrentStress] = useState<number>(38); // % stress marker
  const [selectedPattern, setSelectedPattern] = useState<BreathingPattern>(patterns[0]);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [currentPhase, setCurrentPhase] = useState<'INHALE' | 'HOLD' | 'EXHALE' | 'HOLD_POST'>('INHALE');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(5.5);
  const [completedCycles, setCompletedCycles] = useState<number>(0);
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState<number>(2);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Biofeedback live recovery metrics
  const [recoveredHrv, setRecoveredHrv] = useState<number>(52);
  const [recoveredStress, setRecoveredStress] = useState<number>(38);

  const timerRef = useRef<any>(null);

  // Auto-recommend pattern based on current biological markers
  useEffect(() => {
    if (currentStress >= 40 && currentHrv < 50) {
      setSelectedPattern(patterns[1]); // Box breathing for acute stress
    } else if (currentHrv < 55) {
      setSelectedPattern(patterns[0]); // Coherent resonance
    }
  }, [currentHrv, currentStress]);

  // Breathing Engine Tick Loop
  useEffect(() => {
    if (!isActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsedSeconds(prev => {
        const nextSec = prev + 0.1;
        if (nextSec >= sessionDurationMinutes * 60) {
          handleStopSession(true);
        }
        return nextSec;
      });

      setPhaseSecondsLeft(prev => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        if (next <= 0) {
          // Transition to next phase
          advancePhase();
          return 0;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(timerRef.current);
  }, [isActive, currentPhase, selectedPattern]);

  const advancePhase = () => {
    jarvisAudio.playSound('blip');

    if (currentPhase === 'INHALE') {
      if (selectedPattern.holdSec > 0) {
        setCurrentPhase('HOLD');
        setPhaseSecondsLeft(selectedPattern.holdSec);
      } else {
        setCurrentPhase('EXHALE');
        setPhaseSecondsLeft(selectedPattern.exhaleSec);
      }
    } else if (currentPhase === 'HOLD') {
      setCurrentPhase('EXHALE');
      setPhaseSecondsLeft(selectedPattern.exhaleSec);
    } else if (currentPhase === 'EXHALE') {
      if (selectedPattern.holdAfterExhaleSec > 0) {
        setCurrentPhase('HOLD_POST');
        setPhaseSecondsLeft(selectedPattern.holdAfterExhaleSec);
      } else {
        completeCycle();
      }
    } else if (currentPhase === 'HOLD_POST') {
      completeCycle();
    }
  };

  const completeCycle = () => {
    setCompletedCycles(c => c + 1);
    setCurrentPhase('INHALE');
    setPhaseSecondsLeft(selectedPattern.inhaleSec);

    // Boost biofeedback recovery simulation
    setRecoveredHrv(prev => Math.min(88, prev + 3.2));
    setRecoveredStress(prev => Math.max(16, prev - 2.8));
  };

  const handleStartSession = () => {
    setIsActive(true);
    setCurrentPhase('INHALE');
    setPhaseSecondsLeft(selectedPattern.inhaleSec);
    jarvisAudio.playSound('synapse');
    jarvisAudio.speakJarvis(`Cognitive Resilience session active. Commencing ${selectedPattern.name}. Inhale deeply with the rhythm.`);
  };

  const handleStopSession = (isCompleted = false) => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);

    if (isCompleted) {
      jarvisAudio.playSound('synapse');
      jarvisAudio.speakJarvis(`Breathing session completed. Autonomic resilience restored. Heart rate variability boosted to ${Math.round(recoveredHrv)} milliseconds.`);
    } else {
      jarvisAudio.playSound('blip');
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setCurrentPhase('INHALE');
    setPhaseSecondsLeft(selectedPattern.inhaleSec);
    setCompletedCycles(0);
    setElapsedSeconds(0);
    setRecoveredHrv(currentHrv);
    setRecoveredStress(currentStress);
  };

  const handleSimulateStressSpike = () => {
    jarvisAudio.playSound('alert');
    setCurrentHrv(42);
    setCurrentStress(54);
    setRecoveredHrv(42);
    setRecoveredStress(54);
    setSelectedPattern(patterns[1]); // Recommend Box Breathing immediately
    jarvisAudio.speakJarvis('ALERT. Acute stress marker spike detected on Galaxy Fitband 3. HRV dropped to 42 milliseconds. Recommending Tactical Box Breathing protocol for immediate autonomic recovery.');
  };

  // Orb scale calculation for smooth visual feedback
  const getOrbScale = () => {
    if (!isActive) return 1.0;
    if (currentPhase === 'INHALE') {
      const progress = 1 - (phaseSecondsLeft / selectedPattern.inhaleSec);
      return 1.0 + (progress * 0.45); // Expand to 1.45
    }
    if (currentPhase === 'HOLD') {
      return 1.45; // Stay expanded
    }
    if (currentPhase === 'EXHALE') {
      const progress = 1 - (phaseSecondsLeft / selectedPattern.exhaleSec);
      return 1.45 - (progress * 0.45); // Contract back to 1.0
    }
    return 1.0;
  };

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-5">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold text-white">
              Cognitive Resilience &amp; HRV-Adaptive Vagal Entrainment
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              BIOFEEDBACK PRIMED
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Suggests personalized autonomic breathing rhythms calibrated against Master Leo&apos;s real-time HRV and cardiovascular markers from the Galaxy Fitband 3 and Galaxy Ring.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={handleSimulateStressSpike}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-medium transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Simulate Stress Spike</span>
          </button>
        </div>
      </div>

      {/* Real-Time Biological State & Recommendation Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-neutral-500 font-mono block">CURRENT HRV (RMSSD)</span>
            <span className="text-lg font-bold font-mono text-emerald-400 mt-0.5 block">
              {isActive ? Math.round(recoveredHrv) : currentHrv} <span className="text-xs font-normal text-neutral-400">ms</span>
            </span>
            <span className="text-[10px] text-neutral-400 block mt-0.5">
              {currentHrv < 55 ? 'Parasympathetic Depressed' : 'Autonomic Equilibrium'}
            </span>
          </div>
          <Heart className={`w-6 h-6 ${currentHrv < 50 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`} />
        </div>

        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-neutral-500 font-mono block">COGNITIVE STRESS MARKER</span>
            <span className={`text-lg font-bold font-mono mt-0.5 block ${
              (isActive ? recoveredStress : currentStress) > 35 ? 'text-amber-400' : 'text-emerald-400'
            }`}>
              {isActive ? Math.round(recoveredStress) : currentStress}%
            </span>
            <span className="text-[10px] text-neutral-400 block mt-0.5">
              {currentStress > 35 ? 'High-Stress Alert' : 'Flow Baseline'}
            </span>
          </div>
          <Activity className="w-6 h-6 text-sky-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-500 font-mono block">AI RECOMMENDED PROTOCOL</span>
          <span className="text-xs font-bold text-white block truncate mt-1">
            {selectedPattern.name}
          </span>
          <span className="text-[10px] text-emerald-300 font-mono block mt-1">
            Target Boost: +{selectedPattern.targetHrvBoostMs}ms HRV
          </span>
        </div>
      </div>

      {/* Main Breathing Visualizer Canvas & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left: Interactive Pulsating Breathing Orb */}
        <div className="lg:col-span-6 clean-panel p-6 rounded-2xl bg-[#080d1a] border border-white/[0.08] flex flex-col items-center justify-center relative min-h-[300px] overflow-hidden">
          {/* Concentric guidance rings */}
          <div className="absolute w-56 h-56 rounded-full border border-emerald-500/10 pointer-events-none" />
          <div className="absolute w-40 h-40 rounded-full border border-emerald-500/15 pointer-events-none" />

          {/* Central Pulsating Orb */}
          <div
            className="w-32 h-32 rounded-full bg-gradient-to-tr from-emerald-500/40 via-sky-500/40 to-indigo-500/40 border-2 border-emerald-400/80 shadow-[0_0_35px_rgba(52,211,153,0.3)] flex flex-col items-center justify-center transition-transform duration-300 ease-out select-none"
            style={{ transform: `scale(${getOrbScale()})` }}
          >
            <span className="text-xs font-bold tracking-widest text-white uppercase font-mono">
              {isActive ? currentPhase.replace('_POST', '') : 'READY'}
            </span>
            <span className="text-lg font-mono font-bold text-emerald-300 mt-0.5">
              {isActive ? `${phaseSecondsLeft}s` : 'START'}
            </span>
          </div>

          {/* Phase instruction banner */}
          <div className="mt-6 text-center space-y-1">
            <span className="text-xs font-semibold text-white block">
              {isActive ? (
                currentPhase === 'INHALE' ? 'Inhale deeply through the nose into the diaphragm' :
                currentPhase === 'HOLD' ? 'Gently hold breath with relaxed shoulders' :
                currentPhase === 'EXHALE' ? 'Slow, steady exhale through pursed lips' :
                'Pause before the next inhalation'
              ) : (
                'Select a pattern and press Start Session'
              )}
            </span>
            <span className="text-[11px] text-neutral-400 font-mono block">
              Cycle: {completedCycles} Completed · Elapsed: {Math.floor(elapsedSeconds)}s / {sessionDurationMinutes * 60}s
            </span>
          </div>
        </div>

        {/* Right: Pattern Selector & Controls */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-white/[0.06]">
            <span className="font-semibold text-white">Personalized Protocols</span>
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-neutral-500">Duration:</span>
              {[1, 2, 5].map(d => (
                <button
                  key={d}
                  onClick={() => setSessionDurationMinutes(d)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    sessionDurationMinutes === d
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-white/[0.04] text-neutral-400'
                  }`}
                >
                  {d}m
                </button>
              ))}
            </div>
          </div>

          {/* Pattern Cards List */}
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {patterns.map(p => {
              const isSelected = selectedPattern.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    if (!isActive) setSelectedPattern(p);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-400/50 text-white'
                      : 'bg-black/30 border-white/[0.06] hover:bg-white/[0.03] text-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{p.name}</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">
                      +{p.targetHrvBoostMs}ms HRV
                    </span>
                  </div>
                  <span className="text-[11px] text-neutral-400 block mt-0.5">{p.subtitle}</span>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-500 font-mono">
                    <span>Inhale: {p.inhaleSec}s · Hold: {p.holdSec}s · Exhale: {p.exhaleSec}s</span>
                    <span className="text-sky-300">-{p.stressReductionPct}% Stress</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Session Actions */}
          <div className="flex items-center gap-2 pt-2">
            {!isActive ? (
              <button
                onClick={handleStartSession}
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Begin Guided Breathing</span>
              </button>
            ) : (
              <button
                onClick={() => handleStopSession(false)}
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg transition-colors"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause Session</span>
              </button>
            )}

            <button
              onClick={handleReset}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 transition-colors"
              title="Reset Session"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
