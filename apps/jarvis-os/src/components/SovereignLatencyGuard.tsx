import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Bell, 
  BellRing, 
  BellOff, 
  AlertTriangle, 
  ShieldAlert, 
  ShieldCheck, 
  Volume2, 
  VolumeX, 
  Radio, 
  CheckCircle2, 
  X, 
  ArrowRight, 
  Sliders, 
  Clock, 
  Flame, 
  Zap, 
  Activity
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface LatencyBreachEvent {
  id: string;
  timestamp: string;
  latencyMs: number;
  thresholdMs: number;
  deltaMs: number;
  satelliteName: string;
  status: 'ACTIVE_BREACH' | 'RE_ROUTED' | 'NORMALIZED';
}

interface SovereignLatencyGuardProps {
  currentLatencyMs: number;
  activeSatelliteName?: string;
  onTriggerFailover?: () => Promise<void>;
}

export const SovereignLatencyGuard: React.FC<SovereignLatencyGuardProps> = ({
  currentLatencyMs,
  activeSatelliteName = 'Starlink V3-Direct SV-418',
  onTriggerFailover
}) => {
  // Sovereign threshold configuration (default 35ms)
  const [thresholdMs, setThresholdMs] = useState<number>(35);
  const [isMonitoring, setIsMonitoring] = useState<boolean>(true);
  const [voiceAlertsEnabled, setVoiceAlertsEnabled] = useState<boolean>(true);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>('default');
  const [activeBreach, setActiveBreach] = useState<LatencyBreachEvent | null>(null);
  const [breachHistory, setBreachHistory] = useState<LatencyBreachEvent[]>([
    {
      id: 'breach-init',
      timestamp: new Date(Date.now() - 180000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      latencyMs: 44,
      thresholdMs: 35,
      deltaMs: 9,
      satelliteName: 'AST SpaceMobile BlueBird-1',
      status: 'NORMALIZED'
    }
  ]);
  const [simulatedSpikeActive, setSimulatedSpikeActive] = useState<boolean>(false);
  const lastAlertTimeRef = useRef<number>(0);

  // Check browser Notification support
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushPermission(Notification.permission);
    }
  }, []);

  // Request native Web Push Notification permission
  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert('Desktop/Mobile Web Push Notifications are not supported in this browser.');
      return;
    }

    jarvisAudio.playSound('blip');
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission === 'granted') {
        jarvisAudio.playSound('synapse');
        jarvisAudio.speakJarvis('Push notifications enabled, Master Leo. You will be alerted instantaneously if orbital latency breaches your threshold.');
        new Notification('🛡️ JARVIS Sovereign Latency Guard Active', {
          body: `Real-time push notifications locked to Master Leo. Sovereign threshold: ${thresholdMs}ms.`,
          icon: '/favicon.ico'
        });
      }
    } catch (err) {
      console.warn('Error requesting notification permission:', err);
    }
  };

  // Dispatch push notification + vocal alert
  const dispatchBreachAlert = useCallback((breach: LatencyBreachEvent) => {
    // 1. In-App Banner
    setActiveBreach(breach);

    // 2. Native OS Push Notification
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('⚠️ SOVEREIGN MESH LATENCY BREACH', {
          body: `Orbital latency spiked to ${breach.latencyMs}ms (Threshold: ${breach.thresholdMs}ms) on ${breach.satelliteName}.`,
          icon: '/favicon.ico',
          tag: 'sovereign-latency-breach'
        });
      } catch (err) {
        console.warn('Push notification delivery error:', err);
      }
    }

    // 3. Audio & Voice Synthesis
    jarvisAudio.playSound('alert');
    if (voiceAlertsEnabled) {
      jarvisAudio.speakJarvis(`Warning: Satellite mesh latency of ${breach.latencyMs} milliseconds has breached your Sovereign threshold of ${breach.thresholdMs} milliseconds, Master Leo.`);
    }

    // 4. Log to history
    setBreachHistory(prev => [breach, ...prev.slice(0, 7)]);
  }, [voiceAlertsEnabled]);

  // Monitor latency against sovereign threshold
  useEffect(() => {
    if (!isMonitoring) return;

    const effectiveLatency = simulatedSpikeActive ? 52 : currentLatencyMs;

    if (effectiveLatency > thresholdMs) {
      const now = Date.now();
      // Throttle alerts to once every 12 seconds unless new peak spike
      if (now - lastAlertTimeRef.current > 12000) {
        lastAlertTimeRef.current = now;

        const newBreach: LatencyBreachEvent = {
          id: `breach-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          latencyMs: effectiveLatency,
          thresholdMs,
          deltaMs: effectiveLatency - thresholdMs,
          satelliteName: activeSatelliteName,
          status: 'ACTIVE_BREACH'
        };

        dispatchBreachAlert(newBreach);
      }
    } else if (activeBreach && !simulatedSpikeActive) {
      // Latency returned back under threshold
      setActiveBreach(null);
    }
  }, [currentLatencyMs, thresholdMs, isMonitoring, simulatedSpikeActive, activeSatelliteName, activeBreach, dispatchBreachAlert]);

  // Test simulation spike trigger
  const handleSimulateSpike = () => {
    if (simulatedSpikeActive) {
      setSimulatedSpikeActive(false);
      setActiveBreach(null);
      jarvisAudio.playSound('blip');
      return;
    }

    setSimulatedSpikeActive(true);
    jarvisAudio.playSound('beep');

    const breachEvent: LatencyBreachEvent = {
      id: `breach-sim-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      latencyMs: 54,
      thresholdMs,
      deltaMs: 54 - thresholdMs,
      satelliteName: `${activeSatelliteName} (Test Surge)`,
      status: 'ACTIVE_BREACH'
    };

    dispatchBreachAlert(breachEvent);

    // Auto-normalize after 7 seconds
    setTimeout(() => {
      setSimulatedSpikeActive(false);
      setActiveBreach(prev => prev?.id === breachEvent.id ? { ...prev, status: 'NORMALIZED' } : prev);
      setTimeout(() => setActiveBreach(null), 3000);
    }, 7000);
  };

  const handleResolveBreach = async () => {
    jarvisAudio.playSound('satellite');
    if (onTriggerFailover) {
      await onTriggerFailover();
    }
    setActiveBreach(prev => prev ? { ...prev, status: 'RE_ROUTED' } : null);
    jarvisAudio.speakJarvis('Autonomous orbital handover executed. Link routed to lowest latency LEO satellite bird, Master Leo.');
    setTimeout(() => {
      setActiveBreach(null);
      setSimulatedSpikeActive(false);
    }, 2500);
  };

  const effectiveLatency = simulatedSpikeActive ? 52 : currentLatencyMs;
  const isOverThreshold = effectiveLatency > thresholdMs;

  return (
    <div className="space-y-4">
      {/* Active Breach Alert Notification Banner */}
      {activeBreach && (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-500/50 text-white shadow-[0_0_25px_rgba(244,63,94,0.3)] animate-fadeIn relative overflow-hidden">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-rose-500 animate-pulse" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 shrink-0 mt-0.5">
                <ShieldAlert className="w-5 h-5 text-rose-400 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono tracking-wider text-rose-300 uppercase">
                    SOVEREIGN LATENCY THRESHOLD BREACH DETECTED
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rose-900/80 text-rose-200 border border-rose-500/40 font-mono">
                    +{activeBreach.deltaMs} ms SPIKE
                  </span>
                </div>
                <p className="text-xs text-rose-100/90 mt-1 leading-relaxed">
                  Orbital mesh latency on <span className="font-semibold text-white">{activeBreach.satelliteName}</span> reached{' '}
                  <span className="font-mono font-bold text-rose-300 text-sm">{activeBreach.latencyMs} ms</span>, exceeding Master Leo&apos;s Sovereign limit of{' '}
                  <span className="font-mono font-bold text-white">{activeBreach.thresholdMs} ms</span>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                onClick={handleResolveBreach}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Re-Route Constellation Beam</span>
              </button>

              <button
                onClick={() => {
                  setActiveBreach(null);
                  setSimulatedSpikeActive(false);
                }}
                className="p-1.5 rounded-lg text-rose-300 hover:text-white hover:bg-rose-900/50 transition-colors"
                title="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Latency Guard Control Card */}
      <div className="clean-panel p-5 rounded-xl space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              isOverThreshold
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-400'
                : 'bg-sky-500/10 border border-sky-500/30 text-sky-400'
            }`}>
              {isOverThreshold ? (
                <BellRing className="w-5 h-5 animate-pulse text-rose-400" />
              ) : (
                <Bell className="w-5 h-5 text-sky-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  SOVEREIGN LATENCY GUARD &amp; REAL-TIME PUSH ALERTS
                </h3>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  isOverThreshold
                    ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                }`}>
                  {isOverThreshold ? 'BREACH DETECTED' : 'HEALTHY MESH'}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Warns Master Leo instantaneously via web push notifications and Jarvis audio synthesis if mesh latency crosses your defined threshold.
              </p>
            </div>
          </div>

          {/* Action Toggles: Push & Voice */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Native Browser Push Permission Button */}
            <button
              onClick={requestPushPermission}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                pushPermission === 'granted'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 shadow-sm'
                  : 'bg-white/[0.04] border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08]'
              }`}
              title={pushPermission === 'granted' ? 'Native Web Push Notifications Active' : 'Enable Native Web Push Notifications'}
            >
              {pushPermission === 'granted' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Push: Active</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Enable Push Alerts</span>
                </>
              )}
            </button>

            {/* Vocal Alerts Toggle */}
            <button
              onClick={() => {
                setVoiceAlertsEnabled(!voiceAlertsEnabled);
                jarvisAudio.playSound('blip');
              }}
              className={`p-1.5 rounded-lg border transition-colors ${
                voiceAlertsEnabled
                  ? 'bg-sky-500/20 border-sky-500/30 text-sky-200'
                  : 'bg-white/[0.02] border-white/[0.08] text-neutral-500'
              }`}
              title={voiceAlertsEnabled ? 'Jarvis Vocal Alerts: Enabled' : 'Jarvis Vocal Alerts: Muted'}
            >
              {voiceAlertsEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Real-Time Latency vs Threshold Hero Gauge */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Current Live vs Threshold Display */}
          <div className="md:col-span-5 p-4 rounded-xl bg-black/50 border border-white/[0.08] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-neutral-400">CURRENT ORBITAL LATENCY</span>
              <span className="text-[10px] font-mono text-neutral-500">{activeSatelliteName.split(' ')[0]}</span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`text-4xl font-extrabold font-mono transition-colors ${
                isOverThreshold ? 'text-rose-400 animate-pulse' : 'text-white'
              }`}>
                {effectiveLatency}
              </span>
              <span className="text-sm font-mono text-neutral-400">ms</span>
              <span className="text-xs font-mono text-neutral-500 ml-auto">
                Threshold: <span className="text-sky-300 font-semibold">{thresholdMs} ms</span>
              </span>
            </div>

            {/* Visual Delta Bar */}
            <div>
              <div className="w-full h-2 rounded-full bg-black/60 border border-white/[0.08] overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-300 ${
                    isOverThreshold ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, (effectiveLatency / 80) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-1">
                <span>0 ms</span>
                <span className="text-sky-400">Sovereign Target: {thresholdMs}ms</span>
                <span>80 ms Max</span>
              </div>
            </div>
          </div>

          {/* Threshold Tuning & Presets */}
          <div className="md:col-span-7 p-4 rounded-xl bg-black/30 border border-white/[0.06] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white font-mono flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-sky-400" />
                <span>Configure Sovereign Threshold</span>
              </span>
              <span className="text-xs font-mono font-bold text-sky-300">{thresholdMs} ms</span>
            </div>

            {/* Slider */}
            <input
              type="range"
              min="20"
              max="80"
              step="1"
              value={thresholdMs}
              onChange={(e) => {
                setThresholdMs(Number(e.target.value));
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />

            {/* Quick Presets */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Strict 25ms', val: 25 },
                  { label: 'Sovereign 35ms', val: 35 },
                  { label: 'Tolerant 50ms', val: 50 }
                ].map(p => (
                  <button
                    key={p.val}
                    onClick={() => {
                      setThresholdMs(p.val);
                      jarvisAudio.playSound('blip');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors border ${
                      thresholdMs === p.val
                        ? 'bg-sky-500/20 border-sky-500/40 text-sky-200 font-semibold'
                        : 'bg-white/[0.02] border-white/[0.06] text-neutral-400 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Spike Simulation Test Button */}
              <button
                onClick={handleSimulateSpike}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                  simulatedSpikeActive
                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-300 shadow-sm'
                    : 'bg-white/[0.04] border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08]'
                }`}
                title="Test trigger a latency surge to verify push notifications and voice warnings"
              >
                <Flame className={`w-3.5 h-3.5 ${simulatedSpikeActive ? 'text-rose-400 animate-pulse' : 'text-neutral-400'}`} />
                <span>{simulatedSpikeActive ? 'End Spike Surge' : 'Simulate Latency Spike (Test Alert)'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Breach Event History Log */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-neutral-500" />
              <span>Sovereign Threshold Breach History Log</span>
            </span>
            <span className="text-neutral-500">{breachHistory.length} Recorded Events</span>
          </div>

          <div className="space-y-1.5">
            {breachHistory.map(evt => (
              <div
                key={evt.id}
                className="p-2.5 rounded-lg bg-black/40 border border-white/[0.05] flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${
                    evt.status === 'ACTIVE_BREACH' ? 'bg-rose-500 animate-ping' :
                    evt.status === 'RE_ROUTED' ? 'bg-sky-400' : 'bg-emerald-400'
                  }`} />
                  <span className="text-white font-medium">{evt.satelliteName}</span>
                  <span className="text-neutral-500 text-[11px]">{evt.timestamp}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-rose-400 font-semibold">{evt.latencyMs} ms</span>
                  <span className="text-neutral-500">(&gt; {evt.thresholdMs}ms)</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded border ${
                    evt.status === 'ACTIVE_BREACH'
                      ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                      : evt.status === 'RE_ROUTED'
                      ? 'bg-sky-950/60 border-sky-500/40 text-sky-300'
                      : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                  }`}>
                    {evt.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
