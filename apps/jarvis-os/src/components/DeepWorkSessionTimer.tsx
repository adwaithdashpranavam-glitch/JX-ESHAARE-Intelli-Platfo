import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  BellOff,
  BellRing,
  Zap,
  Sparkles,
  CheckCircle2,
  Coffee,
  TrendingUp,
  FastForward
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import type { NeuroState } from './NeuroTransmitterHub';

export interface DopamineFocusSample {
  elapsedSec: number;
  timeLabel: string;
  dopamineLevel: number;
  acetylcholineLevel: number;
  focusTask: string;
}

export interface CompletedPomodoroSession {
  id: string;
  completedAt: string;
  presetLabel: string;
  durationMinutes: number;
  focusTask: string;
  startDopamine: number;
  endDopamine: number;
  avgDopamine: number;
  peakDopamine: number;
  dopamineDelta: number;
  silencedNotificationsCount: number;
}

interface DeepWorkSessionTimerProps {
  neuroState: NeuroState;
  isNonCriticalSilenced: boolean;
  silencedNotificationsCount: number;
  onSilenceNonCriticalChange: (silenced: boolean) => void;
  onSimulateSuppressedNotification?: () => void;
  onUpdateNeurotransmitterLevel?: (
    chemical: 'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba',
    level: number
  ) => void;
}

const POMODORO_ARCHIVE_STORAGE_KEY = 'jarvis_deep_work_pomodoro_real_v1';

export const DeepWorkSessionTimer: React.FC<DeepWorkSessionTimerProps> = ({
  neuroState,
  isNonCriticalSilenced,
  silencedNotificationsCount,
  onSilenceNonCriticalChange,
  onSimulateSuppressedNotification,
  onUpdateNeurotransmitterLevel
}) => {
  const [phase, setPhase] = useState<'FOCUS' | 'SHORT_BREAK'>('FOCUS');
  const [presetMode, setPresetMode] = useState<'25_5' | '50_10' | 'CUSTOM_1M'>('25_5');
  const [focusDurationSec, setFocusDurationSec] = useState<number>(25 * 60);
  const [breakDurationSec, setBreakDurationSec] = useState<number>(5 * 60);
  const [remainingSec, setRemainingSec] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [cycleCount, setCycleCount] = useState<number>(1);
  const [autoSilenceEnabled, setAutoSilenceEnabled] = useState<boolean>(true);

  const currentDopamine = neuroState.neurotransmitters.dopamine.level;
  const currentAcetylcholine = neuroState.neurotransmitters.acetylcholine.level;

  const [sessionStartDopamine, setSessionStartDopamine] = useState<number>(currentDopamine);
  const [dopamineSamples, setDopamineSamples] = useState<DopamineFocusSample[]>(() => [
    {
      elapsedSec: 0,
      timeLabel: '00:00',
      dopamineLevel: currentDopamine,
      acetylcholineLevel: currentAcetylcholine,
      focusTask: neuroState.currentMentalFocus
    }
  ]);

  // Real completed Pomodoro sessions only (no pre-seeded fake records)
  const [completedSessions, setCompletedSessions] = useState<CompletedPomodoroSession[]>(() => {
    try {
      const saved = localStorage.getItem(POMODORO_ARCHIVE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        POMODORO_ARCHIVE_STORAGE_KEY,
        JSON.stringify(completedSessions.slice(0, 20))
      );
    } catch {
      // ignore
    }
  }, [completedSessions]);

  const latestDopamineRef = useRef<number>(currentDopamine);
  const latestAchRef = useRef<number>(currentAcetylcholine);
  const latestFocusRef = useRef<string>(neuroState.currentMentalFocus);

  useEffect(() => {
    latestDopamineRef.current = currentDopamine;
    latestAchRef.current = currentAcetylcholine;
    latestFocusRef.current = neuroState.currentMentalFocus;
  }, [currentDopamine, currentAcetylcholine, neuroState.currentMentalFocus]);

  // Automatically silence non-critical notifications when Focus Session is active
  useEffect(() => {
    const shouldSilence = isRunning && phase === 'FOCUS' && autoSilenceEnabled;
    onSilenceNonCriticalChange(shouldSilence);
  }, [isRunning, phase, autoSilenceEnabled, onSilenceNonCriticalChange]);

  const totalPhaseSec = phase === 'FOCUS' ? focusDurationSec : breakDurationSec;
  const elapsedSec = Math.max(0, totalPhaseSec - remainingSec);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((elapsedSec / Math.max(1, totalPhaseSec)) * 100))
  );

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectPreset = (preset: '25_5' | '50_10' | 'CUSTOM_1M') => {
    jarvisAudio.playSound('blip');
    setIsRunning(false);
    setPresetMode(preset);
    setPhase('FOCUS');
    if (preset === '25_5') {
      setFocusDurationSec(25 * 60);
      setBreakDurationSec(5 * 60);
      setRemainingSec(25 * 60);
    } else if (preset === '50_10') {
      setFocusDurationSec(50 * 60);
      setBreakDurationSec(10 * 60);
      setRemainingSec(50 * 60);
    } else {
      setFocusDurationSec(60);
      setBreakDurationSec(15);
      setRemainingSec(60);
    }
    setSessionStartDopamine(currentDopamine);
    setDopamineSamples([
      {
        elapsedSec: 0,
        timeLabel: '00:00',
        dopamineLevel: currentDopamine,
        acetylcholineLevel: currentAcetylcholine,
        focusTask: neuroState.currentMentalFocus
      }
    ]);
  };

  const handleToggleStartPause = () => {
    if (!isRunning) {
      jarvisAudio.playSound('confirm');
      if (elapsedSec === 0 && phase === 'FOCUS') {
        setSessionStartDopamine(currentDopamine);
        setDopamineSamples([
          {
            elapsedSec: 0,
            timeLabel: '00:00',
            dopamineLevel: currentDopamine,
            acetylcholineLevel: currentAcetylcholine,
            focusTask: neuroState.currentMentalFocus
          }
        ]);
      }
      setIsRunning(true);
      if (phase === 'FOCUS') {
        jarvisAudio.speakJarvis(
          `Deep work Pomodoro focus block engaged. Non-critical notifications are silenced. Tracking live dopamine levels.`
        );
      }
    } else {
      jarvisAudio.playSound('blip');
      setIsRunning(false);
    }
  };

  const handleResetTimer = () => {
    jarvisAudio.playSound('blip');
    setIsRunning(false);
    const targetSec = phase === 'FOCUS' ? focusDurationSec : breakDurationSec;
    setRemainingSec(targetSec);
    setSessionStartDopamine(currentDopamine);
    setDopamineSamples([
      {
        elapsedSec: 0,
        timeLabel: '00:00',
        dopamineLevel: currentDopamine,
        acetylcholineLevel: currentAcetylcholine,
        focusTask: neuroState.currentMentalFocus
      }
    ]);
  };

  const finalizeFocusBlock = () => {
    const daValues = dopamineSamples.map((s) => s.dopamineLevel);
    if (daValues.length === 0) daValues.push(latestDopamineRef.current);

    const avgDa = Number(
      (daValues.reduce((a, b) => a + b, 0) / daValues.length).toFixed(1)
    );
    const peakDa = Number(Math.max(...daValues, latestDopamineRef.current).toFixed(1));
    const endDa = latestDopamineRef.current;
    const deltaDa = Number((endDa - sessionStartDopamine).toFixed(1));

    const newCompleted: CompletedPomodoroSession = {
      id: `pomo-${Date.now()}`,
      completedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }),
      presetLabel:
        presetMode === '25_5'
          ? '25m Classic Pomodoro'
          : presetMode === '50_10'
          ? '50m Deep Architecture'
          : '1m Focus Block',
      durationMinutes: Math.max(1, Math.round(focusDurationSec / 60)),
      focusTask: latestFocusRef.current,
      startDopamine: sessionStartDopamine,
      endDopamine: endDa,
      avgDopamine: avgDa,
      peakDopamine: peakDa,
      dopamineDelta: deltaDa,
      silencedNotificationsCount
    };

    setCompletedSessions((prev) => [newCompleted, ...prev.slice(0, 19)]);
    jarvisAudio.playSound('synapse');
    jarvisAudio.speakJarvis(
      `Pomodoro focus block complete. Session average dopamine was ${avgDa} nanograms per deciliter.`
    );

    setPhase('SHORT_BREAK');
    setRemainingSec(breakDurationSec);
    setIsRunning(false);
  };

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (phase === 'FOCUS') {
            setTimeout(() => finalizeFocusBlock(), 50);
          } else {
            jarvisAudio.playSound('confirm');
            setPhase('FOCUS');
            setCycleCount((c) => c + 1);
            setIsRunning(false);
            return focusDurationSec;
          }
          return 0;
        }

        const nextRemaining = prev - 1;
        const nextElapsed =
          (phase === 'FOCUS' ? focusDurationSec : breakDurationSec) - nextRemaining;

        if (phase === 'FOCUS' && nextElapsed % 5 === 0) {
          setDopamineSamples((oldSamples) => [
            ...oldSamples.slice(-29),
            {
              elapsedSec: nextElapsed,
              timeLabel: formatTime(nextElapsed),
              dopamineLevel: latestDopamineRef.current,
              acetylcholineLevel: latestAchRef.current,
              focusTask: latestFocusRef.current
            }
          ]);
        }

        return nextRemaining;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, phase, focusDurationSec, breakDurationSec]);

  const focusDopamineStats = useMemo(() => {
    const levels = dopamineSamples.map((s) => s.dopamineLevel);
    levels.push(currentDopamine);
    const avg = Number((levels.reduce((a, b) => a + b, 0) / levels.length).toFixed(1));
    const peak = Number(Math.max(...levels).toFixed(1));
    const delta = Number((currentDopamine - sessionStartDopamine).toFixed(1));
    return { avg, peak, delta };
  }, [dopamineSamples, currentDopamine, sessionStartDopamine]);

  const sparklinePoints = useMemo(() => {
    if (dopamineSamples.length < 2) return '';
    const width = 320;
    const height = 70;
    return dopamineSamples
      .map((p, idx) => {
        const x = (idx / Math.max(1, dopamineSamples.length - 1)) * width;
        const clamped = Math.max(50, Math.min(105, p.dopamineLevel));
        const y = height - ((clamped - 50) / 55) * (height - 14) - 7;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [dopamineSamples]);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference - (progressPct / 100) * ringCircumference;

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#DFD3C3] bg-white space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E6DEC8] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Timer className="w-4 h-4 text-[#8B5E34]" />
            <h3 className="text-sm font-semibold text-[#2C221E]">
              Deep Work Session Timer (Pomodoro Technique &amp; Dopamine Focus Tracker)
            </h3>
            <span className="text-xs font-mono text-[#6E5A4F]">
              · Cycle #{cycleCount} ·{' '}
              {isNonCriticalSilenced
                ? 'Non-Critical Notifications Silenced'
                : 'Notifications Normal'}
            </span>
          </div>
          <p className="text-xs text-[#6E5A4F] mt-1">
            Uses the Pomodoro technique to structure deep work blocks, automatically silencing non-critical notifications while active and tracking{' '}
            <strong className="text-[#2C221E]">Dopamine (ng/dL)</strong> levels during the focus block.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#F5EFE6] border border-[#DFD3C3] rounded-lg p-0.5 text-xs font-mono">
            {(
              [
                ['25_5', '25m / 5m'],
                ['50_10', '50m / 10m'],
                ['CUSTOM_1M', '1m Quick Block']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => handleSelectPreset(key)}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  presetMode === key
                    ? 'bg-[#8B5E34] text-white font-semibold'
                    : 'text-[#6E5A4F] hover:text-[#2C221E]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              jarvisAudio.playSound('blip');
              setAutoSilenceEnabled(!autoSilenceEnabled);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
              autoSilenceEnabled
                ? 'bg-[#F5EFE6] border-[#C19A6B] text-[#4A3728] font-semibold'
                : 'bg-white border-[#DFD3C3] text-[#6E5A4F]'
            }`}
          >
            {autoSilenceEnabled ? (
              <BellOff className="w-3.5 h-3.5 text-[#8B5E34]" />
            ) : (
              <BellRing className="w-3.5 h-3.5 text-[#6E5A4F]" />
            )}
            <span>Auto-Silence: {autoSilenceEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Pomodoro Countdown Ring & Controls */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {phase === 'FOCUS' ? (
                <Zap className="w-4 h-4 text-[#8B5E34]" />
              ) : (
                <Coffee className="w-4 h-4 text-emerald-700" />
              )}
              <span className="text-xs font-mono font-bold uppercase text-[#2C221E]">
                {phase === 'FOCUS' ? 'POMODORO FOCUS BLOCK' : 'RESTORATIVE BREAK'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setIsRunning(false);
                  setPhase('FOCUS');
                  setRemainingSec(focusDurationSec);
                }}
                className={`px-2.5 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                  phase === 'FOCUS'
                    ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                    : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                }`}
              >
                Focus
              </button>
              <button
                onClick={() => {
                  setIsRunning(false);
                  setPhase('SHORT_BREAK');
                  setRemainingSec(breakDurationSec);
                }}
                className={`px-2.5 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                  phase !== 'FOCUS'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                }`}
              >
                Break
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 py-1">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  stroke="#E6DEC8"
                  strokeWidth="7"
                  fill="transparent"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  stroke={phase === 'FOCUS' ? '#8B5E34' : '#15803D'}
                  strokeWidth="7"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-mono font-bold text-[#2C221E] tracking-tight">
                  {formatTime(remainingSec)}
                </span>
                <span className="text-[10px] font-mono text-[#8B5E34]">
                  {progressPct}% Elapsed
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 w-full">
              <div className="p-2.5 rounded-lg bg-white border border-[#DFD3C3]">
                <span className="text-[10px] font-mono text-[#6E5A4F] block">
                  ACTIVE FOCUS DIRECTIVE
                </span>
                <p className="text-xs font-medium text-[#2C221E] truncate mt-0.5">
                  {neuroState.currentMentalFocus || 'No active focus directive'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div className="p-2 rounded-lg bg-white border border-[#DFD3C3]">
                  <span className="text-[#6E5A4F] block">DND SHIELD</span>
                  <span className="font-bold text-[#2C221E]">
                    {isNonCriticalSilenced ? 'SILENCING ACTIVE' : 'STANDBY'}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-white border border-[#DFD3C3]">
                  <span className="text-[#6E5A4F] block">SILENCED ALERTS</span>
                  <span className="font-bold text-[#8B5E34]">
                    {silencedNotificationsCount} Muted
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6DEC8]">
            <button
              onClick={handleToggleStartPause}
              className={`flex-1 px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isRunning
                  ? 'bg-rose-700 hover:bg-rose-800 text-white'
                  : 'bg-[#8B5E34] hover:bg-[#734B28] text-white'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause Focus Block</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Focus Block</span>
                </>
              )}
            </button>

            <button
              onClick={handleResetTimer}
              className="px-3 py-2 rounded-xl bg-white hover:bg-[#F5EFE6] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {phase === 'FOCUS' && (
              <button
                onClick={finalizeFocusBlock}
                className="px-3 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EBE0D0] border border-[#C19A6B] text-[#4A3728] text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
                title="Log and complete current focus block"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Log Block</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Focus Block Dopamine Tracker & Completed Sessions */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#2C221E] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#8B5E34]" />
                <span>Focus Block Dopamine (DA) Telemetry</span>
              </span>
              <span className="text-[11px] text-[#6E5A4F] block">
                Samples Dopamine (`ng/dL`) every 5 seconds while a Pomodoro Focus Block is running.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  setDopamineSamples((prev) => [
                    ...prev.slice(-29),
                    {
                      elapsedSec,
                      timeLabel: formatTime(elapsedSec),
                      dopamineLevel: currentDopamine,
                      acetylcholineLevel: currentAcetylcholine,
                      focusTask: neuroState.currentMentalFocus
                    }
                  ]);
                  jarvisAudio.playSound('blip');
                }}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5EFE6] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#8B5E34]" />
                <span>Sample Current DA</span>
              </button>

              {onSimulateSuppressedNotification && (
                <button
                  onClick={onSimulateSuppressedNotification}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5EFE6] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <BellOff className="w-3 h-3 text-[#8B5E34]" />
                  <span>Test Notification Silence</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
            <div className="p-2.5 rounded-lg bg-white border border-[#DFD3C3]">
              <span className="text-[10px] text-[#6E5A4F] block">BLOCK START DA</span>
              <span className="text-sm font-bold text-[#2C221E]">
                {sessionStartDopamine} ng/dL
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#DFD3C3]">
              <span className="text-[10px] text-[#6E5A4F] block">CURRENT DA</span>
              <span className="text-sm font-bold text-[#8B5E34]">
                {currentDopamine} ng/dL
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#DFD3C3]">
              <span className="text-[10px] text-[#6E5A4F] block">BLOCK AVG / PEAK</span>
              <span className="text-sm font-bold text-[#2C221E]">
                {focusDopamineStats.avg} / {focusDopamineStats.peak}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#DFD3C3]">
              <span className="text-[10px] text-[#6E5A4F] block">BLOCK DELTA (Δ)</span>
              <span className="text-sm font-bold text-[#2C221E]">
                {focusDopamineStats.delta >= 0
                  ? `+${focusDopamineStats.delta}`
                  : focusDopamineStats.delta}{' '}
                ng/dL
              </span>
            </div>
          </div>

          {/* Sparkline or Truthful Empty State */}
          <div className="p-3 rounded-xl bg-white border border-[#DFD3C3]">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#6E5A4F] mb-1">
              <span>IN-SESSION DOPAMINE SAMPLES ({dopamineSamples.length})</span>
              <span>Range: 50–105 ng/dL</span>
            </div>
            {dopamineSamples.length < 2 ? (
              <div className="py-4 text-center text-xs text-[#6E5A4F] font-mono">
                Not enough data to display this chart. Start the Pomodoro Focus Block or click &ldquo;Sample Current DA&rdquo; to record at least 2 points.
              </div>
            ) : (
              <svg viewBox="0 0 320 70" className="w-full h-14 overflow-visible">
                <line
                  x1="0"
                  y1="35"
                  x2="320"
                  y2="35"
                  stroke="#E6DEC8"
                  strokeDasharray="3 3"
                />
                <polyline
                  fill="none"
                  stroke="#8B5E34"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparklinePoints}
                />
              </svg>
            )}
          </div>

          {/* Completed Pomodoro Sessions Log */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#6E5A4F]">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#8B5E34]" />
                <span>COMPLETED POMODORO SESSIONS</span>
              </span>
              <span>{completedSessions.length} Recorded</span>
            </div>

            {completedSessions.length === 0 ? (
              <div className="p-3 rounded-lg bg-white border border-[#DFD3C3] text-center text-xs text-[#6E5A4F] font-mono">
                No activity yet — Complete a focus block to log dopamine retention.
              </div>
            ) : (
              <div className="max-h-[100px] overflow-y-auto space-y-1.5 pr-1">
                {completedSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-2 rounded-lg bg-white border border-[#DFD3C3] flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[#2C221E]">
                        {sess.completedAt} · {sess.presetLabel}
                      </span>
                      <p className="text-[11px] text-[#6E5A4F] truncate">
                        {sess.focusTask}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#4A3728]">
                      <span>Avg DA: {sess.avgDopamine}</span>
                      <span>·</span>
                      <span>
                        Δ {sess.dopamineDelta >= 0 ? `+${sess.dopamineDelta}` : sess.dopamineDelta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
