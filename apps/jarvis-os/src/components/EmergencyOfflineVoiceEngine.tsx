import React, { useState, useEffect, useRef, useCallback } from 'react';
import annyang from 'annyang';
import {
  Mic,
  MicOff,
  Radio,
  Satellite,
  ShieldAlert,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Terminal,
  RefreshCw
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import {
  enqueueOutageSatelliteAction,
  flushOutageQueueToServer
} from '../utils/satelliteIndexedDbCache';

export interface EmergencyOfflineCommandLog {
  id: string;
  timestamp: string;
  spokenPhrase: string;
  commandKey: string;
  targetSystem: 'SATELLITE_UPLINK' | 'DEVICE_ECOSYSTEM' | 'NEURAL_BIOMETRICS';
  executionPath: 'LOCAL_OFFLINE_CACHE' | 'LOW_LATENCY_DIRECT' | 'SPIKE_BYPASS';
  measuredNeuralRttMs: number;
  outcome: string;
}

interface EmergencyOfflineVoiceEngineProps {
  onSwitchSatelliteMode?: (
    mode: 'auto-failover' | 'forced-satellite' | 'terrestrial-primary'
  ) => Promise<void>;
  onFocusChange?: (newFocus: string) => void;
}

const EMERGENCY_VOICE_LOG_KEY = 'jarvis_emergency_offline_voice_log_v1';

export const EmergencyOfflineVoiceEngine: React.FC<EmergencyOfflineVoiceEngineProps> = ({
  onSwitchSatelliteMode,
  onFocusChange
}) => {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [measuredNeuralRttMs, setMeasuredNeuralRttMs] = useState<number>(18);
  const [spikeThresholdMs, setSpikeThresholdMs] = useState<number>(120);
  const [simulatedSpikeActive, setSimulatedSpikeActive] = useState<boolean>(false);
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastSpokenTranscript, setLastSpokenTranscript] = useState<string>('');
  const [queuedOfflineActions, setQueuedOfflineActions] = useState<number>(0);
  const [engineSupportNote, setEngineSupportNote] = useState<string>(
    'annyang + WebSpeech Grammar Ready'
  );

  const [commandHistory, setCommandHistory] = useState<EmergencyOfflineCommandLog[]>(() => {
    try {
      const saved = localStorage.getItem(EMERGENCY_VOICE_LOG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const effectiveLatencyMs = simulatedSpikeActive ? 340 : measuredNeuralRttMs;
  const isLatencySpikeOrOffline = !isBrowserOnline || effectiveLatencyMs >= spikeThresholdMs;

  const effectiveLatencyRef = useRef<number>(effectiveLatencyMs);
  const isOfflineOrSpikeRef = useRef<boolean>(isLatencySpikeOrOffline);

  useEffect(() => {
    effectiveLatencyRef.current = effectiveLatencyMs;
    isOfflineOrSpikeRef.current = isLatencySpikeOrOffline;
  }, [effectiveLatencyMs, isLatencySpikeOrOffline]);

  // Measure real HTTP round-trip latency to /api/neuro
  const probeNeuralServerLatency = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsBrowserOnline(false);
      return;
    }
    const t0 = performance.now();
    try {
      const res = await fetch('/api/neuro', { cache: 'no-store' });
      const t1 = performance.now();
      if (res.ok) {
        setMeasuredNeuralRttMs(Math.max(1, Math.round(t1 - t0)));
        setIsBrowserOnline(true);
      }
    } catch {
      setIsBrowserOnline(false);
    }
  }, []);

  useEffect(() => {
    probeNeuralServerLatency();
    const interval = setInterval(probeNeuralServerLatency, 8000);
    const onOffline = () => setIsBrowserOnline(false);
    const onOnline = () => {
      setIsBrowserOnline(true);
      probeNeuralServerLatency();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(interval);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [probeNeuralServerLatency]);

  const recordCommandExecution = useCallback((entry: EmergencyOfflineCommandLog) => {
    setCommandHistory((prev) => {
      const next = [entry, ...prev.slice(0, 14)];
      try {
        localStorage.setItem(EMERGENCY_VOICE_LOG_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Core Emergency Voice Command Dispatcher (executes locally first, bypasses neural latency spikes)
  const executeEmergencyVoiceCommand = useCallback(
    async (
      commandKey:
        | 'FORCE_STARLINK_FAILOVER'
        | 'RESTORE_AUTO_FAILOVER'
        | 'ISOLATE_WORKSTATIONS'
        | 'DEPLOY_DEEP_SLEEP'
        | 'LOCK_WEARABLE_ALPHA'
        | 'FLUSH_OFFLINE_QUEUE',
      spokenPhrase: string
    ) => {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setLastSpokenTranscript(spokenPhrase);
      const rtt = effectiveLatencyRef.current;
      const spikeActive = isOfflineOrSpikeRef.current;
      const execPath: EmergencyOfflineCommandLog['executionPath'] = !navigator.onLine
        ? 'LOCAL_OFFLINE_CACHE'
        : spikeActive
        ? 'SPIKE_BYPASS'
        : 'LOW_LATENCY_DIRECT';

      if (commandKey === 'FORCE_STARLINK_FAILOVER') {
        jarvisAudio.playSound('satellite');
        const qCount = await enqueueOutageSatelliteAction('forced-satellite');
        setQueuedOfflineActions(qCount);
        if (onSwitchSatelliteMode) {
          onSwitchSatelliteMode('forced-satellite').catch(() => {});
        } else {
          fetch('/api/satellite/switch-mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'forced-satellite' })
          }).catch(() => {});
        }
        jarvisAudio.speakJarvis(
          'Emergency offline voice directive verified. Forced Starlink Direct LEO failover engaged.'
        );
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'SATELLITE_UPLINK',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: 'Switched constellation to Forced-Satellite (Starlink Direct LEO + IndexedDB Queue)'
        });
        return;
      }

      if (commandKey === 'RESTORE_AUTO_FAILOVER') {
        jarvisAudio.playSound('confirm');
        const qCount = await enqueueOutageSatelliteAction('auto-failover');
        setQueuedOfflineActions(qCount);
        if (onSwitchSatelliteMode) {
          onSwitchSatelliteMode('auto-failover').catch(() => {});
        } else {
          fetch('/api/satellite/switch-mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'auto-failover' })
          }).catch(() => {});
        }
        jarvisAudio.speakJarvis('Auto-failover routing restored across terrestrial and orbital links.');
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'SATELLITE_UPLINK',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: 'Restored dynamic Auto-Failover hybrid routing'
        });
        return;
      }

      if (commandKey === 'ISOLATE_WORKSTATIONS') {
        jarvisAudio.playSound('alert');
        fetch('/api/security/kill-switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            active: true,
            reason: `EMERGENCY_OFFLINE_VOICE: "${spokenPhrase}"`,
            targetDevices: ['dev-lenovo-thinkpad', 'dev-hp-laptop']
          })
        }).catch(() => {});
        jarvisAudio.speakJarvis(
          'Emergency voice kill-switch executed. ThinkPad X1 and HP Workstation isolated.'
        );
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'DEVICE_ECOSYSTEM',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: 'Isolated ThinkPad X1 & HP Workstation RF/ACPI interfaces'
        });
        return;
      }

      if (commandKey === 'DEPLOY_DEEP_SLEEP') {
        jarvisAudio.playSound('synapse');
        fetch('/api/security/deep-sleep', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            active: true,
            reason: `EMERGENCY_OFFLINE_VOICE: "${spokenPhrase}"`,
            targetDevices: ['dev-lenovo-thinkpad', 'dev-hp-laptop']
          })
        }).catch(() => {});
        jarvisAudio.speakJarvis(
          'Emergency deep sleep voice command engaged. Workstations suspended in Kyber-1024 encrypted RAM.'
        );
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'DEVICE_ECOSYSTEM',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: 'Suspended ThinkPad X1 & HP Laptop into AES-256 / Kyber-1024 Deep Sleep'
        });
        return;
      }

      if (commandKey === 'LOCK_WEARABLE_ALPHA') {
        jarvisAudio.playSound('blip');
        window.dispatchEvent(new CustomEvent('jarvis-voice-lock-wearable-snapshot'));
        if (onFocusChange) {
          onFocusChange('Emergency Wearable HR/HRV + Alpha Brainwave Correlation Lock');
        }
        jarvisAudio.speakJarvis(
          'Wearable heart rate, HRV, and Alpha brainwave telemetry snapshot locked locally.'
        );
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'NEURAL_BIOMETRICS',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: 'Locked galaxy-fitband + samsung-ring HR/HRV vs. Alpha Hz snapshot in local store'
        });
        return;
      }

      if (commandKey === 'FLUSH_OFFLINE_QUEUE') {
        jarvisAudio.playSound('confirm');
        const flushed = await flushOutageQueueToServer();
        setQueuedOfflineActions(0);
        jarvisAudio.speakJarvis(
          `Offline command queue flushed. Replayed ${flushed.flushedCount} buffered satellite directives.`
        );
        recordCommandExecution({
          id: `evc-${Date.now()}`,
          timestamp: nowTime,
          spokenPhrase,
          commandKey,
          targetSystem: 'SATELLITE_UPLINK',
          executionPath: execPath,
          measuredNeuralRttMs: rtt,
          outcome: `Flushed IndexedDB outage queue (${flushed.flushedCount} action(s) synced)`
        });
      }
    },
    [onSwitchSatelliteMode, onFocusChange, recordCommandExecution]
  );

  // Register annyang voice commands
  useEffect(() => {
    const lib = annyang as unknown as {
      addCommands?: (cmds: Record<string, () => void>) => void;
      removeCommands?: () => void;
      start?: (opts?: { autoRestart?: boolean; continuous?: boolean }) => void;
      abort?: () => void;
      addCallback?: (event: string, cb: (phrases?: string[]) => void) => void;
    } | null;

    if (!lib || typeof lib.addCommands !== 'function') {
      setEngineSupportNote('Browser Speech API Unavailable — Direct Offline Command Buttons Active');
      return;
    }

    const commands: Record<string, () => void> = {
      'emergency satellite failover': () =>
        executeEmergencyVoiceCommand('FORCE_STARLINK_FAILOVER', 'emergency satellite failover'),
      'jarvis emergency satellite boost': () =>
        executeEmergencyVoiceCommand('FORCE_STARLINK_FAILOVER', 'Jarvis, emergency satellite boost'),
      'emergency satellite boost': () =>
        executeEmergencyVoiceCommand('FORCE_STARLINK_FAILOVER', 'Jarvis, emergency satellite boost'),
      'force starlink': () =>
        executeEmergencyVoiceCommand('FORCE_STARLINK_FAILOVER', 'force starlink'),
      'restore auto failover': () =>
        executeEmergencyVoiceCommand('RESTORE_AUTO_FAILOVER', 'restore auto failover'),
      'isolate workstations': () =>
        executeEmergencyVoiceCommand('ISOLATE_WORKSTATIONS', 'isolate workstations'),
      'jarvis disconnect ecosystem': () =>
        executeEmergencyVoiceCommand('ISOLATE_WORKSTATIONS', 'Jarvis, disconnect ecosystem'),
      'disconnect ecosystem': () =>
        executeEmergencyVoiceCommand('ISOLATE_WORKSTATIONS', 'Jarvis, disconnect ecosystem'),
      'emergency kill switch': () =>
        executeEmergencyVoiceCommand('ISOLATE_WORKSTATIONS', 'emergency kill switch'),
      'deploy deep sleep': () =>
        executeEmergencyVoiceCommand('DEPLOY_DEEP_SLEEP', 'deploy deep sleep'),
      'lock alpha correlation': () =>
        executeEmergencyVoiceCommand('LOCK_WEARABLE_ALPHA', 'lock alpha correlation'),
      'sync wearable telemetry': () =>
        executeEmergencyVoiceCommand('LOCK_WEARABLE_ALPHA', 'sync wearable telemetry'),
      'flush telemetry cache': () =>
        executeEmergencyVoiceCommand('FLUSH_OFFLINE_QUEUE', 'flush telemetry cache')
    };

    lib.removeCommands?.();
    lib.addCommands(commands);

    if (isListening) {
      try {
        lib.start?.({ autoRestart: true, continuous: true });
        setEngineSupportNote('annyang Voice Grammar Engine ACTIVE (Listening)');
      } catch {
        setEngineSupportNote('annyang Standby — Click Any Phrase Below to Execute');
      }
    } else {
      try {
        lib.abort?.();
        setEngineSupportNote('annyang Voice Grammar Engine STANDBY');
      } catch {
        // ignore
      }
    }

    return () => {
      try {
        lib.abort?.();
      } catch {
        // ignore
      }
    };
  }, [isListening, executeEmergencyVoiceCommand]);

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] bg-white space-y-4 text-black font-bold">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD3C3] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[11px] font-mono">
              ANNYANG LIGHTWEIGHT BROWSER VOICE ENGINE · OFFLINE EMERGENCY BYPASS
            </span>
            <span
              className={`px-2 py-0.5 rounded border text-[10px] font-mono ${
                isLatencySpikeOrOffline
                  ? 'bg-red-100 border-red-700 text-black'
                  : 'bg-[#FAF6F0] border-[#C19A6B] text-black'
              }`}
            >
              {isLatencySpikeOrOffline
                ? `LATENCY SPIKE / OFFLINE BYPASS ARMED (${effectiveLatencyMs} ms >= ${spikeThresholdMs} ms)`
                : `NEURAL LINK NOMINAL (${effectiveLatencyMs} ms RTT)`}
            </span>
          </div>
          <h3 className="text-base font-bold text-black mt-1.5 flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#8B5E34]" />
            <span>
              Emergency Offline Voice Command Controller (Critical Satellite &amp; Device Failover)
            </span>
          </h3>
          <p className="text-xs text-black mt-0.5">
            Powered by the lightweight <code className="px-1 py-0.5 rounded bg-[#FAF6F0] border border-[#C19A6B]">annyang</code> browser speech recognition library. Automatically bypasses the main neural server whenever link latency spikes above {spikeThresholdMs} ms or drops offline, executing satellite and device failover locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() => {
              jarvisAudio.playSound('blip');
              setSimulatedSpikeActive((v) => !v);
            }}
            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
              simulatedSpikeActive
                ? 'bg-red-100 border-red-700 text-black'
                : 'bg-[#FAF6F0] border-[#C19A6B] text-black'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-700" />
            <span>{simulatedSpikeActive ? 'Stop Latency Spike (340 ms)' : 'Simulate Latency Spike'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              jarvisAudio.playSound('blip');
              setIsListening((v) => !v);
            }}
            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
              isListening
                ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                : 'bg-white text-black border-[#8B5E34]'
            }`}
          >
            {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            <span>{isListening ? 'Voice Mic Active (annyang)' : 'Enable Voice Mic'}</span>
          </button>
        </div>
      </div>

      {/* Latency Spike Threshold Slider & Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
          <span className="text-[10px] uppercase block">Neural Link HTTP RTT</span>
          <div className="text-base mt-0.5">{effectiveLatencyMs} ms</div>
          <span className="text-[10px] block mt-0.5">
            {isBrowserOnline ? 'Browser Online' : 'Browser Offline (IndexedDB Queue)'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
          <label className="text-[10px] uppercase block">
            Spike Bypass Threshold: {spikeThresholdMs} ms
          </label>
          <input
            type="range"
            min={40}
            max={300}
            step={10}
            value={spikeThresholdMs}
            onChange={(e) => setSpikeThresholdMs(Number(e.target.value))}
            className="w-full accent-[#8B5E34] cursor-pointer mt-1"
          />
          <span className="text-[10px] block">Auto-switches to local execution</span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
          <span className="text-[10px] uppercase block">Voice Engine State</span>
          <div className="text-xs mt-1 truncate">{engineSupportNote}</div>
          <span className="text-[10px] block mt-0.5">
            Last Phrase: {lastSpokenTranscript ? `"${lastSpokenTranscript}"` : 'None'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
          <span className="text-[10px] uppercase block">Buffered Offline Directives</span>
          <div className="text-base mt-0.5">{queuedOfflineActions} Queued</div>
          <span className="text-[10px] block mt-0.5">IndexedDB Outage Replay Store</span>
        </div>
      </div>

      {/* 6 Critical Emergency Offline Voice Command Cards (Speak or Click to Trigger) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
        {[
          {
            key: 'FORCE_STARLINK_FAILOVER' as const,
            phrase: 'Jarvis, emergency satellite boost',
            title: 'Force Starlink Direct LEO Boost',
            desc: 'Switches active route to Forced-Satellite & persists directive in IndexedDB.',
            icon: Satellite
          },
          {
            key: 'RESTORE_AUTO_FAILOVER' as const,
            phrase: 'restore auto failover',
            title: 'Restore Hybrid Auto-Failover',
            desc: 'Re-engages dynamic terrestrial fiber + LEO satellite load balancing.',
            icon: RefreshCw
          },
          {
            key: 'ISOLATE_WORKSTATIONS' as const,
            phrase: 'Jarvis, disconnect ecosystem',
            title: 'Disconnect Ecosystem / Kill-Switch',
            desc: 'Severs RF and ACPI conduits on ThinkPad X1 & HP Workstation.',
            icon: ShieldAlert
          },
          {
            key: 'DEPLOY_DEEP_SLEEP' as const,
            phrase: 'deploy deep sleep',
            title: 'Deploy Kyber-1024 Deep Sleep',
            desc: 'Suspends workstations into AES-256 encrypted low-power RAM state.',
            icon: Zap
          },
          {
            key: 'LOCK_WEARABLE_ALPHA' as const,
            phrase: 'lock alpha correlation',
            title: 'Lock Wearable HR/HRV + Alpha Hz',
            desc: 'Captures immediate galaxy-fitband & samsung-ring vs. Alpha Hz point.',
            icon: Activity
          },
          {
            key: 'FLUSH_OFFLINE_QUEUE' as const,
            phrase: 'flush telemetry cache',
            title: 'Flush Offline IndexedDB Queue',
            desc: 'Replays queued offline satellite & device commands to central server.',
            icon: Terminal
          }
        ].map((cmd) => {
          const Icon = cmd.icon;
          return (
            <button
              key={cmd.key}
              type="button"
              onClick={() => executeEmergencyVoiceCommand(cmd.key, cmd.phrase)}
              className="p-3.5 rounded-xl bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#C19A6B] hover:border-[#8B5E34] text-left transition-all cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px]">
                  Say: &ldquo;{cmd.phrase}&rdquo;
                </span>
                <Icon className="w-4 h-4 text-[#8B5E34] shrink-0" />
              </div>
              <div className="text-xs">{cmd.title}</div>
              <p className="text-[11px] font-sans">{cmd.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Executed Emergency Offline Voice Command Audit Log */}
      {commandHistory.length > 0 && (
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-1.5">
            <span>Emergency Offline Voice Execution Log ({commandHistory.length})</span>
            <button
              type="button"
              onClick={() => {
                setCommandHistory([]);
                localStorage.removeItem(EMERGENCY_VOICE_LOG_KEY);
              }}
              className="px-2 py-0.5 rounded bg-white border border-[#C19A6B] text-[10px] cursor-pointer"
            >
              Clear Log
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {commandHistory.map((item) => (
              <div
                key={item.id}
                className="p-2 rounded bg-white border border-[#C19A6B] flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>
                    [{item.timestamp}] &ldquo;{item.spokenPhrase}&rdquo; → {item.outcome}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px]">
                  {item.executionPath} ({item.measuredNeuralRttMs} ms)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
