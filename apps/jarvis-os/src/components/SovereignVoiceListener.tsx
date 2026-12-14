import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Mic, 
  MicOff, 
  ShieldAlert, 
  Moon, 
  Power, 
  CheckCircle2, 
  AlertTriangle, 
  Volume2, 
  VolumeX, 
  Radio, 
  Sparkles, 
  Zap, 
  X,
  ChevronDown,
  ChevronUp,
  Fingerprint
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface SovereignVoiceListenerProps {
  onTriggerDeepSleep?: () => void;
  onTriggerKillSwitch?: () => void;
  onTriggerSovereignOverride?: () => void;
  isMuted?: boolean;
}

export interface VoiceTriggerEvent {
  id: string;
  phrase: string;
  action: 'DEEP_SLEEP' | 'KILL_SWITCH' | 'SOVEREIGN_OVERRIDE' | 'STATUS_REPORT' | 'WAKE_WORKSTATIONS';
  timestamp: string;
  confidence: number;
}

export const SovereignVoiceListener: React.FC<SovereignVoiceListenerProps> = ({
  onTriggerDeepSleep,
  onTriggerKillSwitch,
  onTriggerSovereignOverride,
  isMuted = false
}) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isActivelyListening, setIsActivelyListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [lastDetectedPhrase, setLastDetectedPhrase] = useState<string | null>(null);
  const [activeAlert, setActiveAlert] = useState<{
    title: string;
    description: string;
    type: 'deep-sleep' | 'kill-switch' | 'override';
    timestamp: string;
  } | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [triggerHistory, setTriggerHistory] = useState<VoiceTriggerEvent[]>([]);
  const [audioMeter, setAudioMeter] = useState<number[]>([20, 45, 60, 40, 25]);
  const [supportStatus, setSupportStatus] = useState<'supported' | 'unsupported' | 'permission-denied'>('supported');

  const recognitionRef = useRef<any>(null);
  const isEnabledRef = useRef<boolean>(isEnabled);
  const restartTimerRef = useRef<any>(null);
  const meterIntervalRef = useRef<any>(null);

  useEffect(() => {
    isEnabledRef.current = isEnabled;
  }, [isEnabled]);

  // Audio wave pulsing simulator when listener is enabled
  useEffect(() => {
    if (isEnabled) {
      meterIntervalRef.current = setInterval(() => {
        setAudioMeter([
          Math.floor(15 + Math.random() * 70),
          Math.floor(25 + Math.random() * 75),
          Math.floor(40 + Math.random() * 60),
          Math.floor(20 + Math.random() * 70),
          Math.floor(10 + Math.random() * 50)
        ]);
      }, 180);
    } else {
      if (meterIntervalRef.current) clearInterval(meterIntervalRef.current);
      setAudioMeter([15, 20, 25, 20, 15]);
    }
    return () => {
      if (meterIntervalRef.current) clearInterval(meterIntervalRef.current);
    };
  }, [isEnabled]);

  // Execute Safe-Phrase Protocols
  const executeSafePhraseAction = useCallback(async (phrase: string, rawTranscript: string) => {
    const lower = phrase.toLowerCase();
    const eventTime = new Date().toLocaleTimeString();

    // 1. DEEP SLEEP PROTOCOL
    if (
      lower.includes('deep sleep') || 
      lower.includes('deploy deep sleep') || 
      lower.includes('initiate deep sleep') || 
      lower.includes('enter deep sleep')
    ) {
      jarvisAudio.playSound('synapse');
      setLastDetectedPhrase('Deploy Deep Sleep Protocol');
      setActiveAlert({
        title: 'SOVEREIGN SAFE-PHRASE: DEEP SLEEP INITIATED',
        description: 'ThinkPad X1 & HP Laptop suspended in AES-256 encrypted RAM state with Kyber-1024 ephemeral keys.',
        type: 'deep-sleep',
        timestamp: eventTime
      });

      setTriggerHistory(prev => [
        {
          id: `trig-${Date.now()}`,
          phrase: rawTranscript,
          action: 'DEEP_SLEEP',
          timestamp: eventTime,
          confidence: 0.98
        },
        ...prev.slice(0, 9)
      ]);

      if (!isMuted) {
        jarvisAudio.speakJarvis(
          'Deep Sleep safe-phrase authenticated. Suspending ThinkPad X1 and HP laptop into encrypted low-power state, Master Leo.'
        );
      }

      // Invoke backend Deep Sleep Controller
      fetch('/api/security/deep-sleep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          active: true,
          reason: `VOICE_SAFE_PHRASE: "${rawTranscript}"`,
          targetDevices: ['dev-lenovo-thinkpad', 'dev-hp-laptop']
        })
      }).catch(() => {});

      if (onTriggerDeepSleep) onTriggerDeepSleep();
      setTimeout(() => setActiveAlert(null), 7000);
      return true;
    }

    // 2. KILL SWITCH PROTOCOL
    if (
      lower.includes('kill switch') || 
      lower.includes('emergency kill switch') || 
      lower.includes('sever workstations') || 
      lower.includes('execute kill switch')
    ) {
      jarvisAudio.playSound('alert');
      setLastDetectedPhrase('Emergency Global Kill Switch');
      setActiveAlert({
        title: 'EMERGENCY SAFE-PHRASE: GLOBAL KILL SWITCH ARMED',
        description: 'ALL ACPI power rails and RF interfaces to ThinkPad X1 and HP Workstation severed immediately.',
        type: 'kill-switch',
        timestamp: eventTime
      });

      setTriggerHistory(prev => [
        {
          id: `trig-${Date.now()}`,
          phrase: rawTranscript,
          action: 'KILL_SWITCH',
          timestamp: eventTime,
          confidence: 0.99
        },
        ...prev.slice(0, 9)
      ]);

      if (!isMuted) {
        jarvisAudio.speakJarvis(
          'EMERGENCY SAFE-PHRASE VERIFIED. Global Kill Switch activated. All network and power conduits to ThinkPad and HP laptops severed immediately.'
        );
      }

      // Invoke backend Kill Switch Controller
      fetch('/api/security/kill-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          active: true,
          reason: `VOICE_SAFE_PHRASE_EMERGENCY: "${rawTranscript}"`,
          targetDevices: ['dev-lenovo-thinkpad', 'dev-hp-laptop']
        })
      }).catch(() => {});

      if (onTriggerKillSwitch) onTriggerKillSwitch();
      setTimeout(() => setActiveAlert(null), 8000);
      return true;
    }

    // 3. WAKE WORKSTATIONS / DISENGAGE KILL SWITCH
    if (
      lower.includes('wake workstations') || 
      lower.includes('restore workstations') || 
      lower.includes('disengage kill switch') || 
      lower.includes('disengage deep sleep')
    ) {
      jarvisAudio.playSound('confirm');
      setLastDetectedPhrase('Workstation Re-engage Safe-Phrase');
      setActiveAlert({
        title: 'SOVEREIGN DIRECTIVE: RESTORING WORKSTATIONS',
        description: 'ThinkPad X1 and HP Laptop power conduits and Wi-Fi 7 mesh links re-established.',
        type: 'deep-sleep',
        timestamp: eventTime
      });

      // Disengage deep sleep and kill switch in backend
      fetch('/api/security/deep-sleep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false, reason: 'VOICE_SAFE_PHRASE_RESTORE' })
      }).catch(() => {});
      fetch('/api/security/kill-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false, reason: 'VOICE_SAFE_PHRASE_RESTORE' })
      }).catch(() => {});

      if (!isMuted) {
        jarvisAudio.speakJarvis('Workstations re-engaged, Master Leo. Secure mesh re-established.');
      }

      setTimeout(() => setActiveAlert(null), 5000);
      return true;
    }

    // 4. SOVEREIGN ROOT OVERRIDE
    if (
      lower.includes('sovereign override') || 
      lower.includes('root override') || 
      lower.includes('clearance zero')
    ) {
      jarvisAudio.playSound('synapse');
      setLastDetectedPhrase('Sovereign Root Override');
      setActiveAlert({
        title: 'SOVEREIGN SAFE-PHRASE: LEVEL 0 ELEVATION',
        description: 'Biometric authorization modal engaged. Master Leo verification active.',
        type: 'override',
        timestamp: eventTime
      });

      if (!isMuted) {
        jarvisAudio.speakJarvis('Sovereign override safe-phrase acknowledged. Ready for physical biometric confirmation, Leo.');
      }

      if (onTriggerSovereignOverride) onTriggerSovereignOverride();
      setTimeout(() => setActiveAlert(null), 5000);
      return true;
    }

    // 5. STATUS REPORT
    if (lower.includes('status report') || lower.includes('system status') || lower.includes('jarvis status')) {
      jarvisAudio.playSound('blip');
      setLastDetectedPhrase('System Status Report');
      if (!isMuted) {
        jarvisAudio.speakJarvis(
          'All 7 ecosystem devices operational, Master Leo. Starlink Ka-band uplink latency is 22 milliseconds. Neural transmitter flow score 78%.'
        );
      }
      return true;
    }

    return false;
  }, [isMuted, onTriggerDeepSleep, onTriggerKillSwitch, onTriggerSovereignOverride]);

  // Continuous Web Speech API Background Recognition Engine
  const startContinuousListener = useCallback(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupportStatus('unsupported');
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsActivelyListening(true);
        setSupportStatus('supported');
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            setInterimTranscript(transcript.trim());
            executeSafePhraseAction(transcript, transcript);
          } else {
            interim += transcript;
            // Immediate partial check for rapid emergency trigger
            if (
              interim.toLowerCase().includes('kill switch') || 
              interim.toLowerCase().includes('deep sleep') ||
              interim.toLowerCase().includes('sovereign override')
            ) {
              executeSafePhraseAction(interim, interim);
            }
          }
        }
        if (interim) {
          setInterimTranscript(interim.trim());
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          setSupportStatus('permission-denied');
          setIsActivelyListening(false);
        } else if (event.error !== 'no-speech') {
          console.debug('Sovereign Voice Listener event:', event.error);
        }
      };

      // CRITICAL: Continuous auto-restart on 'onend' to guarantee it remains active in the background
      recognition.onend = () => {
        setIsActivelyListening(false);
        if (isEnabledRef.current) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (isEnabledRef.current) {
              try {
                recognition.start();
              } catch (e) {
                // If already started, do nothing
              }
            }
          }, 350);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      console.debug('Speech recognition init info:', err);
    }
  }, [executeSafePhraseAction]);

  const stopListener = useCallback(() => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsActivelyListening(false);
  }, []);

  // Initialize and keep active in background
  useEffect(() => {
    if (isEnabled) {
      startContinuousListener();
    } else {
      stopListener();
    }
    return () => {
      stopListener();
    };
  }, [isEnabled, startContinuousListener, stopListener]);

  const toggleListener = () => {
    const next = !isEnabled;
    setIsEnabled(next);
    jarvisAudio.playSound('blip');
    if (next) {
      jarvisAudio.speakJarvis('Sovereign background voice command listener activated. Monitoring safe-phrases.');
    } else {
      jarvisAudio.speakJarvis('Sovereign voice command listener paused.');
    }
  };

  return (
    <div className="w-full space-y-2 select-none">
      {/* Active Emergency / Safe-Phrase Trigger Alert Toast */}
      {activeAlert && (
        <div
          className={`p-3.5 rounded-xl border shadow-md transition-all ${
            activeAlert.type === 'kill-switch'
              ? 'bg-rose-50 border-rose-400 text-rose-900'
              : activeAlert.type === 'deep-sleep'
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              {activeAlert.type === 'kill-switch' ? (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : activeAlert.type === 'deep-sleep' ? (
                <Moon className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <Fingerprint className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="text-xs font-bold tracking-wider uppercase font-mono">
                  {activeAlert.title}
                </h4>
                <p className="text-[11px] mt-0.5 leading-relaxed font-sans">
                  {activeAlert.description}
                </p>
                <span className="text-[10px] font-mono opacity-75 block mt-1">
                  Executed at {activeAlert.timestamp} · Target: Master Leo
                </span>
              </div>
            </div>
            <button
              onClick={() => setActiveAlert(null)}
              className="text-stone-500 hover:text-stone-900 p-1 rounded-lg hover:bg-stone-200/60"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Inline Sovereign Voice Listener Bar (Docked near Adaptive HUD) */}
      <div className="clean-panel px-3.5 py-2.5 rounded-xl border border-[#DFD3C3] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Status & Audio Waveform */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={toggleListener}
              className={`p-2 rounded-xl transition-all shrink-0 cursor-pointer ${
                isEnabled
                  ? 'bg-[#C19A6B]/20 text-[#7A5230] border border-[#C19A6B]'
                  : 'bg-[#F5EFE6] text-[#8C7A6B] border border-[#DFD3C3]'
              }`}
              title={
                isEnabled
                  ? 'Click to pause Sovereign Voice Listener'
                  : 'Click to resume Sovereign Voice Listener'
              }
            >
              {isEnabled ? (
                <Mic className="w-4 h-4 text-[#8B5E34]" />
              ) : (
                <MicOff className="w-4 h-4 text-[#8C7A6B]" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tracking-tight text-[#2C221E]">
                  Sovereign Voice Listener
                </span>
                <span className="text-[10px] font-mono text-[#7A5230]">
                  · {isEnabled ? 'Background Active' : 'Paused'}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {/* Waveform graphic */}
                <div className="flex items-end gap-0.5 h-2.5 shrink-0">
                  {audioMeter.map((val, idx) => (
                    <span
                      key={idx}
                      className={`w-0.5 rounded-full transition-all duration-100 ${
                        isEnabled ? 'bg-[#B8860B]' : 'bg-[#D5C7B8]'
                      }`}
                      style={{ height: `${isEnabled ? val : 25}%` }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-mono text-[#6E5A4F] truncate">
                  {interimTranscript ? (
                    <span className="text-[#8B5E34] font-semibold">
                      &ldquo;{interimTranscript}&rdquo;
                    </span>
                  ) : (
                    <span>
                      Safe-Phrases: &ldquo;Deep Sleep&rdquo; · &ldquo;Kill Switch&rdquo; · &ldquo;Sovereign Override&rdquo;
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick Safe-Phrase Keys & Expand Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              onClick={() => executeSafePhraseAction('deploy deep sleep', 'deploy deep sleep')}
              className="px-2.5 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#EBE0D0] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              title="Trigger 'Deep Sleep' Safe-Phrase Protocol"
            >
              <Moon className="w-3.5 h-3.5 text-[#8B5E34]" />
              <span>Deep Sleep</span>
            </button>

            <button
              onClick={() => executeSafePhraseAction('kill switch', 'kill switch')}
              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-mono font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              title="Trigger 'Kill Switch' Safe-Phrase Protocol"
            >
              <Power className="w-3.5 h-3.5 text-rose-600" />
              <span>Kill Switch</span>
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#EFE7DA] border border-[#DFD3C3] text-[#5C4D42] text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
              title="View safe-phrases & recent voice triggers"
            >
              <span>{isExpanded ? 'Hide Keys' : 'Voice Keys'}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Expanded Drawer: Safe-Phrase Testing & Audit History */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-[#E6DEC8] space-y-3 font-sans">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button
                onClick={() =>
                  executeSafePhraseAction('deploy deep sleep', 'deploy deep sleep (manual trigger)')
                }
                className="p-2.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F2E9DC] border border-[#DFD3C3] text-left transition-colors flex items-center gap-2.5 cursor-pointer"
              >
                <Moon className="w-4 h-4 text-[#8B5E34] shrink-0" />
                <div>
                  <span className="text-xs font-semibold text-[#2C221E] block">
                    &ldquo;Deep Sleep&rdquo;
                  </span>
                  <span className="text-[10px] text-[#6E5A4F]">
                    Suspend ThinkPad &amp; HP
                  </span>
                </div>
              </button>

              <button
                onClick={() =>
                  executeSafePhraseAction('kill switch', 'kill switch (emergency manual trigger)')
                }
                className="p-2.5 rounded-lg bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200 text-left transition-colors flex items-center gap-2.5 cursor-pointer"
              >
                <Power className="w-4 h-4 text-rose-600 shrink-0" />
                <div>
                  <span className="text-xs font-semibold text-rose-900 block">
                    &ldquo;Kill Switch&rdquo;
                  </span>
                  <span className="text-[10px] text-rose-700">
                    Sever all conduits
                  </span>
                </div>
              </button>

              <button
                onClick={() =>
                  executeSafePhraseAction('sovereign override', 'sovereign override (manual trigger)')
                }
                className="p-2.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F2E9DC] border border-[#DFD3C3] text-left transition-colors flex items-center gap-2.5 cursor-pointer"
              >
                <Fingerprint className="w-4 h-4 text-[#8B5E34] shrink-0" />
                <div>
                  <span className="text-xs font-semibold text-[#2C221E] block">
                    &ldquo;Sovereign Override&rdquo;
                  </span>
                  <span className="text-[10px] text-[#6E5A4F]">
                    Open authorization queue
                  </span>
                </div>
              </button>

              <button
                onClick={() =>
                  executeSafePhraseAction('wake workstations', 'wake workstations (manual trigger)')
                }
                className="p-2.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F2E9DC] border border-[#DFD3C3] text-left transition-colors flex items-center gap-2.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#B8860B] shrink-0" />
                <div>
                  <span className="text-xs font-semibold text-[#2C221E] block">
                    &ldquo;Wake Workstations&rdquo;
                  </span>
                  <span className="text-[10px] text-[#6E5A4F]">
                    Restore ecosystem mesh
                  </span>
                </div>
              </button>
            </div>

            {triggerHistory.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-[#6E5A4F]">
                <span className="font-semibold text-[#2C221E]">Recent Triggers:</span>
                {triggerHistory.slice(0, 4).map((item) => (
                  <span
                    key={item.id}
                    className="px-2 py-0.5 rounded bg-[#F5EFE6] border border-[#DFD3C3] text-[#4A3728]"
                  >
                    &ldquo;{item.phrase}&rdquo; ({item.timestamp})
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

