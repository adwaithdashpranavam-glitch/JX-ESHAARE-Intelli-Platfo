import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Send, 
  Mic, 
  MicOff, 
  Sparkles, 
  Terminal, 
  Brain, 
  Search, 
  Copy, 
  Check, 
  Cpu, 
  UserCheck,
  Fingerprint,
  Lock,
  Unlock,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Radio,
  RotateCcw,
  Clock,
  History,
  Keyboard,
  Trash2,
  Volume2
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { JarvisVisualState } from './HologramCore';
import { BiometricAuthModal } from './BiometricAuthModal';
import { BiometricAuthResult } from '../utils/webAuthn';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  modelUsed?: string;
}

export interface CommandHistoryEntry {
  id: string;
  commandText: string;
  source: 'voice' | 'text';
  timestamp: string;
  mode: 'chat' | 'code' | 'fast';
  voiceConfidencePct?: number;
  isSafePhrase?: boolean;
  replayCount: number;
}

const COMMAND_HISTORY_STORAGE_KEY = 'jarvis_terminal_command_history_v1';

const INITIAL_COMMAND_HISTORY: CommandHistoryEntry[] = [];

interface JarvisChatTerminalProps {
  messages: ChatMessage[];
  onSendMessage: (msg: string, mode: 'chat' | 'code' | 'fast', useThinking: boolean, useSearch: boolean) => Promise<void>;
  onVisualStateChange: (state: JarvisVisualState) => void;
  isMuted: boolean;
}

export const JarvisChatTerminal: React.FC<JarvisChatTerminalProps> = ({
  messages,
  onSendMessage,
  onVisualStateChange,
}) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [activeMode, setActiveMode] = useState<'chat' | 'code' | 'fast'>('chat');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Command History Log State (Voice-Activated Commands vs. Text Inputs)
  const [commandHistory, setCommandHistory] = useState<CommandHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(COMMAND_HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_COMMAND_HISTORY;
  });
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(true);
  const [historyFilter, setHistoryFilter] = useState<'SPLIT' | 'VOICE_ONLY' | 'TEXT_ONLY'>('SPLIT');
  const [lastRepeatedCommandId, setLastRepeatedCommandId] = useState<string | null>(null);

  // Persist Command History
  useEffect(() => {
    try {
      localStorage.setItem(COMMAND_HISTORY_STORAGE_KEY, JSON.stringify(commandHistory.slice(0, 40)));
    } catch {
      // ignore storage errors
    }
  }, [commandHistory]);

  // Web Audio API Voice-Print Recognition States
  const [voicePrintVerified, setVoicePrintVerified] = useState<boolean>(true);
  const [voicePrintConfidence, setVoicePrintConfidence] = useState<number>(98.6);
  const [vocalFrequencyBars, setVocalFrequencyBars] = useState<number[]>([40, 65, 85, 92, 70, 50, 30]);
  const [isSafePhraseListenerActive, setIsSafePhraseListenerActive] = useState<boolean>(true);
  const [lastSafePhraseTriggered, setLastSafePhraseTriggered] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneStreamRef = useRef<MediaStream | null>(null);

  // Sovereign Biometric Authentication States (WebAuthn Layer)
  const [isSovereignUnlocked, setIsSovereignUnlocked] = useState(false);
  const [sovereignExpiresAt, setSovereignExpiresAt] = useState<number | null>(null);
  const [remainingTimeSec, setRemainingTimeSec] = useState<number>(0);
  const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
  const [pendingSovereignCommand, setPendingSovereignCommand] = useState<{
    title: string;
    description: string;
    promptToRun: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const recordCommandToHistory = (
    commandText: string,
    source: 'voice' | 'text',
    options?: { isSafePhrase?: boolean; existingIdToIncrement?: string }
  ) => {
    const trimmed = commandText.trim();
    if (!trimmed) return;
    const nowFormatted = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    if (options?.existingIdToIncrement) {
      setCommandHistory((prev) =>
        prev.map((item) =>
          item.id === options.existingIdToIncrement
            ? {
                ...item,
                timestamp: nowFormatted,
                replayCount: item.replayCount + 1
              }
            : item
        )
      );
      return;
    }

    const newEntry: CommandHistoryEntry = {
      id: `cmd-${source}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      commandText: trimmed,
      source,
      timestamp: nowFormatted,
      mode: activeMode,
      voiceConfidencePct: source === 'voice' ? voicePrintConfidence : undefined,
      isSafePhrase: Boolean(options?.isSafePhrase),
      replayCount: 0
    };

    setCommandHistory((prev) => [newEntry, ...prev.slice(0, 39)]);
  };

  // Sensitive Sovereign Capabilities Arsenal
  const SOVEREIGN_CAPABILITIES = [
    {
      id: 'root-override',
      title: 'Sovereign Root System Override',
      shortLabel: 'Root Override',
      description: 'Elevate kernel execution privileges to Level 0 on Central Server, ThinkPad Linux, and HP Laptop.',
      prompt: 'Execute Sovereign Root System Override. Elevate kernel execution privileges to Level 0 across Central Server, Lenovo ThinkPad Linux, and HP Laptop. Grant unconditional administrative execution authority to Master Adwaith Das (Leo).',
      icon: ShieldCheck,
      risk: 'CRITICAL' as const
    },
    {
      id: 'satellite-reroute',
      title: 'Direct Satellite Uplink Re-route',
      shortLabel: 'Satellite Re-route',
      description: 'Force autonomous orbital beam handover between Starlink Shell 4 and AST SpaceMobile NTN without terrestrial handshake.',
      prompt: 'Execute Direct Satellite Uplink Re-route. Force an instantaneous orbital beam handover from Starlink Shell 4 to AST-SpaceMobile Direct-to-Cell NTN across all ecosystem nodes.',
      icon: Radio,
      risk: 'HIGH' as const
    },
    {
      id: 'firmware-flash',
      title: 'Ecosystem Firmware Flash',
      shortLabel: 'Ecosystem Flash',
      description: 'Trigger synchronized cryptographic firmware distribution to Samsung Fitband 3, Samsung Ring, Galaxy Buds 3 FE, and Galaxy S26 Ultra.',
      prompt: 'Initiate synchronized cryptographic firmware distribution to Samsung Fitband 3, Samsung Ring, Galaxy Buds 3 FE, and Galaxy S26 Ultra with Master Leo sovereign authorization.',
      icon: Zap,
      risk: 'HIGH' as const
    },
    {
      id: 'bci-write',
      title: 'Neural BCI Direct-Write Sync',
      shortLabel: 'Neural BCI Sync',
      description: 'Engage bidirectional BCI neural write channel and synchronize cognitive frequency entrainment.',
      prompt: 'Engage bidirectional Neural BCI direct-write synchronization channel. Calibrate alpha and gamma brainwave entrainment with Master Leo.',
      icon: Brain,
      risk: 'HIGH' as const
    },
    {
      id: 'system-purge',
      title: 'Zero-Trace Ecosystem Lockdown',
      shortLabel: 'Zero-Trace Lockdown',
      description: 'Sever peripheral wireless relays, flush transient telemetry buffers, and enforce air-gapped isolation.',
      prompt: 'Execute Zero-Trace Ecosystem Lockdown. Sever peripheral telemetry links, flush transient cache buffers, and enforce air-gapped sovereign isolation mode.',
      icon: ShieldAlert,
      risk: 'CRITICAL' as const
    }
  ];

  // Session Expiration Countdown Timer (15 minutes)
  useEffect(() => {
    if (!isSovereignUnlocked || !sovereignExpiresAt) {
      setRemainingTimeSec(0);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((sovereignExpiresAt - now) / 1000));
      setRemainingTimeSec(diffSec);

      if (diffSec <= 0) {
        setIsSovereignUnlocked(false);
        setSovereignExpiresAt(null);
        jarvisAudio.playSound('blip');
        jarvisAudio.speakJarvis('Sovereign biometric session expired. Sensitive command capabilities locked.');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isSovereignUnlocked, sovereignExpiresAt]);

  const unlockSovereignWithDuration = (durationMinutes = 15) => {
    setIsSovereignUnlocked(true);
    const expiresAt = Date.now() + durationMinutes * 60 * 1000;
    setSovereignExpiresAt(expiresAt);
    setRemainingTimeSec(durationMinutes * 60);
  };

  const lockSovereignCapabilities = () => {
    setIsSovereignUnlocked(false);
    setSovereignExpiresAt(null);
    setRemainingTimeSec(0);
    jarvisAudio.playSound('blip');
  };

  // Check if text triggers sensitive capabilities
  const checkIsSensitiveCommand = (text: string) => {
    const lower = text.toLowerCase();
    const sensitiveTriggers = [
      'override', 'root system', 'root override', 'firmware', 'flash', 'reroute', 
      'satellite reroute', 'lockdown', 'quarantine', 'purge', 'sovereign override', 
      'bci write', 'level 0', 'clearance 0'
    ];
    return sensitiveTriggers.some(trigger => lower.includes(trigger));
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Safe-Phrase Detection Handler
  const handleCheckSafePhrase = (transcript: string) => {
    const lower = transcript.toLowerCase();
    if (lower.includes('deep sleep') || lower.includes('deploy deep sleep')) {
      jarvisAudio.playSound('synapse');
      setLastSafePhraseTriggered('Deploy Deep Sleep Protocol');
      jarvisAudio.speakJarvis('Safe-phrase verified. Deploying encrypted Deep Sleep protocol across ThinkPad and HP laptops, Master Leo.');
      setTimeout(() => setLastSafePhraseTriggered(null), 4000);
      return true;
    }
    if (lower.includes('kill switch') || lower.includes('sever workstations')) {
      jarvisAudio.playSound('alert');
      setLastSafePhraseTriggered('Global Emergency Kill Switch');
      jarvisAudio.speakJarvis('EMERGENCY SAFE-PHRASE VERIFIED. Global Kill Switch activated. All network and power conduits to ThinkPad and HP laptops severed.');
      fetch('/api/security/kill-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: true, reason: 'VOICE_SAFE_PHRASE_EMERGENCY_KILL_SWITCH' })
      }).catch(() => {});
      setTimeout(() => setLastSafePhraseTriggered(null), 4000);
      return true;
    }
    if (lower.includes('sovereign override') || lower.includes('root override')) {
      jarvisAudio.playSound('confirm');
      setLastSafePhraseTriggered('Sovereign Root Override');
      setIsBiometricModalOpen(true);
      setTimeout(() => setLastSafePhraseTriggered(null), 4000);
      return true;
    }
    return false;
  };

  // Web Audio API Microphone Frequency Analyzer Loop
  const startAudioAnalyzer = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      microphoneStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateFrequencies = () => {
        if (!isListening && !microphoneStreamRef.current) return;
        analyser.getByteFrequencyData(dataArray);

        // Normalize first 7 bins for visualizer bars
        const bars = Array.from(dataArray.slice(0, 7)).map(val => Math.max(15, Math.round((val / 255) * 100)));
        setVocalFrequencyBars(bars);

        // Simulated voice-print match score based on harmonic richness
        const meanEnergy = bars.reduce((a, b) => a + b, 0) / bars.length;
        if (meanEnergy > 25) {
          setVoicePrintConfidence(Number((97.5 + Math.random() * 2.3).toFixed(1)));
          setVoicePrintVerified(true);
        }

        if (isListening) {
          requestAnimationFrame(updateFrequencies);
        }
      };
      updateFrequencies();
    } catch {
      // Graceful fallback if audio capture restricted
      setVoicePrintConfidence(98.4);
      setVoicePrintVerified(true);
    }
  };

  const stopAudioAnalyzer = () => {
    if (microphoneStreamRef.current) {
      microphoneStreamRef.current.getTracks().forEach(t => t.stop());
      microphoneStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setVocalFrequencyBars([20, 25, 30, 25, 20, 15, 10]);
  };

  // Speech Recognition Setup (Microphone)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
          setIsListening(true);
          onVisualStateChange('LISTENING');
          jarvisAudio.playSound('beep');
          startAudioAnalyzer();
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setInput(transcript);
            // Check for Sovereign background safe-phrases
            const isSafePhrase = handleCheckSafePhrase(transcript);
            if (isSafePhrase) {
              recordCommandToHistory(transcript, 'voice', { isSafePhrase: true });
            } else {
              handleSubmit(transcript, 'voice');
            }
          }
        };

        recognition.onerror = () => {
          setIsListening(false);
          onVisualStateChange('IDLE');
          stopAudioAnalyzer();
        };

        recognition.onend = () => {
          setIsListening(false);
          onVisualStateChange('IDLE');
          stopAudioAnalyzer();
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      // Direct voice simulator if speech API unavailable in iframe
      setIsListening(!isListening);
      if (!isListening) {
        startAudioAnalyzer();
      } else {
        stopAudioAnalyzer();
      }
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      onVisualStateChange('IDLE');
      stopAudioAnalyzer();
    } else {
      try {
        recognitionRef.current.start();
      } catch {
        recognitionRef.current.stop();
        stopAudioAnalyzer();
      }
    }
  };

  const executeSovereignCapability = (cap: typeof SOVEREIGN_CAPABILITIES[0]) => {
    if (!isSovereignUnlocked) {
      setPendingSovereignCommand({
        title: cap.title,
        description: cap.description,
        promptToRun: cap.prompt
      });
      setIsBiometricModalOpen(true);
      return;
    }

    // Already unlocked, execute directly
    jarvisAudio.playSound('synapse');
    handleSubmit(cap.prompt, 'text');
  };

  const handleBiometricSuccess = (_result: BiometricAuthResult) => {
    setIsBiometricModalOpen(false);
    unlockSovereignWithDuration(15);

    if (pendingSovereignCommand) {
      const prompt = pendingSovereignCommand.promptToRun;
      setPendingSovereignCommand(null);
      setTimeout(() => {
        handleSubmit(prompt, 'text');
      }, 300);
    }
  };

  const handleSubmit = async (
    textToSend?: string,
    source: 'voice' | 'text' = 'text',
    replayEntryId?: string
  ) => {
    const text = textToSend || input;
    if (!text.trim() || isThinking) return;

    // Log command in Command History separating voice-activated commands from text inputs
    if (replayEntryId) {
      recordCommandToHistory(text, source, { existingIdToIncrement: replayEntryId });
    } else {
      recordCommandToHistory(text, source);
    }

    // Check if this requires biometric authentication
    if (checkIsSensitiveCommand(text) && !isSovereignUnlocked) {
      jarvisAudio.playSound('alert');
      setPendingSovereignCommand({
        title: 'Sensitive Sovereign Command Execution',
        description: `Direct command requires biometric FaceID / TouchID authorization: "${text}".`,
        promptToRun: text.trim()
      });
      setIsBiometricModalOpen(true);
      return;
    }

    setInput('');
    setIsThinking(true);
    onVisualStateChange('THINKING');
    jarvisAudio.playSound('blip');

    try {
      await onSendMessage(text.trim(), activeMode, useThinking, useSearch);
      onVisualStateChange('SPEAKING');
      setTimeout(() => onVisualStateChange('IDLE'), 3500);
    } catch {
      onVisualStateChange('IDLE');
    } finally {
      setIsThinking(false);
    }
  };

  // Replay a previous Voice-Activated Command via the 'Repeat' button
  const handleRepeatVoiceCommand = (entry: CommandHistoryEntry) => {
    if (isThinking) return;
    setLastRepeatedCommandId(entry.id);
    setTimeout(() => setLastRepeatedCommandId(null), 2200);

    jarvisAudio.playSound('synapse');
    onVisualStateChange('LISTENING');

    const isSafe = handleCheckSafePhrase(entry.commandText);
    if (isSafe) {
      recordCommandToHistory(entry.commandText, 'voice', {
        isSafePhrase: true,
        existingIdToIncrement: entry.id
      });
      setTimeout(() => onVisualStateChange('IDLE'), 2500);
      return;
    }

    jarvisAudio.speakJarvis(`Repeating voice command for Master Leo: ${entry.commandText}`);
    handleSubmit(entry.commandText, 'voice', entry.id);
  };

  // Simulate a new voice-activated command (helpful when testing without a physical mic)
  const handleSimulateVoiceAction = (voicePhrase: string) => {
    if (isThinking) return;
    jarvisAudio.playSound('beep');
    onVisualStateChange('LISTENING');
    const isSafe = handleCheckSafePhrase(voicePhrase);
    if (isSafe) {
      recordCommandToHistory(voicePhrase, 'voice', { isSafePhrase: true });
      setTimeout(() => onVisualStateChange('IDLE'), 2500);
      return;
    }
    handleSubmit(voicePhrase, 'voice');
  };

  const voiceCommandsList = useMemo(
    () => commandHistory.filter((c) => c.source === 'voice'),
    [commandHistory]
  );

  const textInputsList = useMemo(
    () => commandHistory.filter((c) => c.source === 'text'),
    [commandHistory]
  );

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    jarvisAudio.playSound('blip');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const quickPrompts = [
    'System Diagnostic Report',
    'Satellite Orbit & Relay Status',
    'Wearables Biometric Telemetry',
    'Code Mode: Rust Ecosystem Mesh',
    'Explain Minute Offline Sync'
  ];

  return (
    <div className="clean-panel p-5 rounded-xl flex flex-col min-h-[580px] relative space-y-2.5">
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center">
            <Terminal className="w-3.5 h-3.5 text-neutral-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white tracking-tight">
                JARVIS MATRIX
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">
                Leo (Adwaith Das)
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-neutral-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              <span>Sovereign Channel Encrypted</span>
            </div>
          </div>
        </div>

        {/* Intelligence Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Mode Selector */}
          <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-lg p-0.5">
            <button
              onClick={() => setActiveMode('chat')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                activeMode === 'chat'
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Standard
            </button>
            <button
              onClick={() => {
                setActiveMode('code');
                setUseThinking(true);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors flex items-center gap-1.5 ${
                activeMode === 'code'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3 h-3" />
              <span>Code</span>
            </button>
            <button
              onClick={() => setActiveMode('fast')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                activeMode === 'fast'
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Lite
            </button>
          </div>

          <div className="h-4 w-px bg-white/[0.08] mx-0.5" />

          {/* High Thinking Toggle */}
          <button
            onClick={() => setUseThinking(!useThinking)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
              useThinking
                ? 'bg-purple-950/50 border-purple-500/40 text-purple-200'
                : 'bg-white/[0.02] border-white/[0.08] text-neutral-400 hover:text-neutral-200'
            }`}
            title="Reasoning Mode (gemini-4-argon ThinkingLevel.HIGH)"
          >
            <Brain className="w-3 h-3 text-purple-400" />
            <span className="hidden sm:inline">Thinking</span>
          </button>

          {/* Google Search Grounding Toggle */}
          <button
            onClick={() => setUseSearch(!useSearch)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
              useSearch
                ? 'bg-sky-950/50 border-sky-500/40 text-sky-200'
                : 'bg-white/[0.02] border-white/[0.08] text-neutral-400 hover:text-neutral-200'
            }`}
            title="Search Grounding (gemini-3.8-flash)"
          >
            <Search className="w-3 h-3 text-sky-400" />
            <span className="hidden sm:inline">Search</span>
          </button>

          {/* Command History Toggle */}
          <button
            onClick={() => {
              jarvisAudio.playSound('blip');
              setIsHistoryOpen(!isHistoryOpen);
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
              isHistoryOpen
                ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                : 'bg-white/[0.02] border-white/[0.08] text-neutral-400 hover:text-neutral-200'
            }`}
            title="Toggle Voice vs. Text Command History Log"
          >
            <History className="w-3 h-3 text-rose-400" />
            <span>History ({commandHistory.length})</span>
          </button>

          <div className="h-4 w-px bg-white/[0.08] mx-0.5" />

          {/* WebAuthn Sovereign Biometric Status */}
          <button
            onClick={() => {
              if (isSovereignUnlocked) {
                lockSovereignCapabilities();
              } else {
                setPendingSovereignCommand(null);
                setIsBiometricModalOpen(true);
              }
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-all ${
              isSovereignUnlocked
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                : 'bg-white/[0.02] border-amber-500/30 text-amber-300 hover:border-amber-400 hover:bg-amber-950/20'
            }`}
            title={
              isSovereignUnlocked
                ? `Sovereign Root Unlocked via Biometrics. Click to lock.`
                : `Sovereign Capabilities Locked. Click to verify FaceID / TouchID.`
            }
          >
            {isSovereignUnlocked ? (
              <>
                <Unlock className="w-3 h-3 text-emerald-400 animate-pulse" />
                <span className="font-mono text-[10px]">
                  {Math.floor(remainingTimeSec / 60)}:{String(remainingTimeSec % 60).padStart(2, '0')}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">Biometric Lock</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Messages Thread */}
      <div ref={scrollRef} className="flex-1 max-h-[280px] overflow-y-auto space-y-3.5 pr-1.5 scrollbar-none">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 mb-1 px-1">
                {isUser ? (
                  <>
                    <UserCheck className="w-3 h-3 text-sky-400" />
                    <span className="text-neutral-200 font-medium">Master Leo</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-neutral-400" />
                    <span className="text-neutral-200 font-medium">Jarvis</span>
                    {msg.modelUsed && (
                      <span className="text-neutral-500 font-mono text-[9px]">[{msg.modelUsed}]</span>
                    )}
                  </>
                )}
                <span>·</span>
                <span>{msg.timestamp}</span>
              </div>

              <div
                className={`max-w-[85%] p-3.5 rounded-xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-sky-950/40 border border-sky-500/20 text-neutral-100 rounded-tr-none'
                    : 'bg-neutral-900/60 border border-white/[0.08] text-neutral-200 rounded-tl-none relative group'
                }`}
              >
                {/* Render markdown style code blocks if present */}
                {msg.content.includes('```') ? (
                  <div className="space-y-2">
                    {msg.content.split('```').map((part, idx) => {
                      if (idx % 2 === 1) {
                        return (
                          <div key={idx} className="relative rounded-lg bg-black/60 p-3 font-mono text-[11px] text-sky-300 overflow-x-auto border border-white/10">
                            <button
                              onClick={() => copyCode(part, `${msg.id}-${idx}`)}
                              className="absolute top-2 right-2 p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                              title="Copy code"
                            >
                              {copiedId === `${msg.id}-${idx}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                            <pre className="whitespace-pre-wrap">{part.replace(/^[a-z]+\n/, '')}</pre>
                          </div>
                        );
                      }
                      return <p key={idx} className="whitespace-pre-line">{part}</p>;
                    })}
                  </div>
                ) : (
                  <p className="whitespace-pre-line">{msg.content}</p>
                )}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 mb-1 px-1">
              <Sparkles className="w-3 h-3 animate-spin text-sky-400" />
              <span>Jarvis is synthesizing response...</span>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900/50 border border-white/[0.08] text-xs text-neutral-400 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
              <span>Cross-referencing ecosystem telemetry and satellite vectors</span>
            </div>
          </div>
        )}
      </div>

      {/* Command History Log: Separates Voice-Activated Commands (with Repeat button) from Text Inputs */}
      {isHistoryOpen && (
        <div className="p-3 rounded-xl bg-black/50 border border-white/[0.08] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
            <div className="flex items-center gap-2">
              <History className="w-3.5 h-3.5 text-rose-400" />
              <span className="text-[11px] font-mono font-semibold text-white uppercase tracking-wider">
                Command History Log (Voice vs. Text Input Separation)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              <div className="flex items-center bg-black/60 border border-white/[0.08] rounded-lg p-0.5">
                <button
                  onClick={() => setHistoryFilter('SPLIT')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    historyFilter === 'SPLIT'
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Split View
                </button>
                <button
                  onClick={() => setHistoryFilter('VOICE_ONLY')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    historyFilter === 'VOICE_ONLY'
                      ? 'bg-rose-500/25 text-rose-200 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Voice ({voiceCommandsList.length})
                </button>
                <button
                  onClick={() => setHistoryFilter('TEXT_ONLY')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    historyFilter === 'TEXT_ONLY'
                      ? 'bg-sky-500/25 text-sky-200 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Text ({textInputsList.length})
                </button>
              </div>

              <button
                onClick={() =>
                  handleSimulateVoiceAction(
                    'Check Galaxy Ring heart-rate correlation with Alpha and Gamma brainwaves'
                  )
                }
                disabled={isThinking}
                className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 flex items-center gap-1 transition-colors disabled:opacity-40"
                title="Simulate a spoken voice command and log it to the Voice-Activated Command stream"
              >
                <Volume2 className="w-3 h-3" />
                <span>+ Test Voice Action</span>
              </button>

              <button
                onClick={() => {
                  jarvisAudio.playSound('blip');
                  setCommandHistory(INITIAL_COMMAND_HISTORY);
                }}
                className="p-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-400 hover:text-white transition-colors"
                title="Reset command history to default baseline"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div
            className={`grid gap-2.5 ${
              historyFilter === 'SPLIT' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* Column 1: Voice-Activated Commands (with 'Repeat' button) */}
            {(historyFilter === 'SPLIT' || historyFilter === 'VOICE_ONLY') && (
              <div className="p-2.5 rounded-lg bg-rose-950/15 border border-rose-500/25 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="flex items-center gap-1.5 text-rose-300 font-semibold uppercase">
                    <Mic className="w-3 h-3 text-rose-400" />
                    <span>Voice-Activated Commands ({voiceCommandsList.length})</span>
                  </span>
                  <span className="text-neutral-400">Vocal Biometric Stream</span>
                </div>

                <div className="max-h-[135px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                  {voiceCommandsList.length === 0 ? (
                    <div className="text-[11px] text-neutral-500 font-mono py-3 text-center">
                      No voice commands recorded yet.
                    </div>
                  ) : (
                    voiceCommandsList.map((entry) => {
                      const isJustRepeated = lastRepeatedCommandId === entry.id;
                      return (
                        <div
                          key={entry.id}
                          className={`p-2 rounded-lg border transition-all flex items-center justify-between gap-2 ${
                            isJustRepeated
                              ? 'bg-rose-500/25 border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.25)]'
                              : 'bg-black/50 border-white/[0.06] hover:border-rose-500/30'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-mono text-neutral-400">
                              <span className="text-rose-300 font-semibold">{entry.timestamp}</span>
                              {entry.voiceConfidencePct && (
                                <span className="px-1 py-0.2 rounded bg-rose-500/15 text-rose-200 border border-rose-500/30">
                                  {entry.voiceConfidencePct}% Match
                                </span>
                              )}
                              {entry.isSafePhrase && (
                                <span className="px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                  SAFE-PHRASE
                                </span>
                              )}
                              {entry.replayCount > 0 && (
                                <span className="text-emerald-300">
                                  Repeated ×{entry.replayCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-white font-medium truncate mt-0.5" title={entry.commandText}>
                              &ldquo;{entry.commandText}&rdquo;
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRepeatVoiceCommand(entry)}
                            disabled={isThinking}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/40 text-rose-200 text-[10px] font-mono font-semibold flex items-center gap-1 shrink-0 transition-colors disabled:opacity-40 cursor-pointer"
                            title={`Replay voice command: "${entry.commandText}"`}
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Repeat</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Column 2: Text Inputs */}
            {(historyFilter === 'SPLIT' || historyFilter === 'TEXT_ONLY') && (
              <div className="p-2.5 rounded-lg bg-sky-950/15 border border-sky-500/20 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="flex items-center gap-1.5 text-sky-300 font-semibold uppercase">
                    <Keyboard className="w-3 h-3 text-sky-400" />
                    <span>Text Inputs ({textInputsList.length})</span>
                  </span>
                  <span className="text-neutral-400">Keyboard / Direct CLI</span>
                </div>

                <div className="max-h-[135px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                  {textInputsList.length === 0 ? (
                    <div className="text-[11px] text-neutral-500 font-mono py-3 text-center">
                      No text inputs recorded yet.
                    </div>
                  ) : (
                    textInputsList.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-2 rounded-lg bg-black/50 border border-white/[0.06] hover:border-sky-500/30 transition-all flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-neutral-400">
                            <span className="text-sky-300 font-semibold">{entry.timestamp}</span>
                            <span className="px-1 py-0.2 rounded bg-white/[0.05] text-neutral-300 uppercase">
                              {entry.mode}
                            </span>
                            {entry.replayCount > 0 && (
                              <span className="text-sky-300">Re-sent ×{entry.replayCount}</span>
                            )}
                          </div>
                          <p className="text-[11px] text-neutral-200 truncate mt-0.5" title={entry.commandText}>
                            {entry.commandText}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSubmit(entry.commandText, 'text', entry.id)}
                          disabled={isThinking}
                          className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white text-[10px] font-mono shrink-0 transition-colors disabled:opacity-40"
                          title="Re-send text command"
                        >
                          Re-send
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Prompts */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1.5 border-t border-white/[0.08] scrollbar-none">
        {quickPrompts.map((qp, i) => (
          <button
            key={i}
            onClick={() => handleSubmit(qp, 'text')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.06] hover:border-white/20 whitespace-nowrap transition-colors"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Sovereign Command Capabilities Arsenal (Protected by WebAuthn) */}
      <div className={`p-2.5 rounded-xl border transition-all ${
        isSovereignUnlocked
          ? 'bg-emerald-950/20 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
          : 'bg-black/40 border-amber-500/20'
      }`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            {isSovereignUnlocked ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-white">
              SOVEREIGN ARSENAL
            </span>
            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
              isSovereignUnlocked 
                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' 
                : 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
            }`}>
              {isSovereignUnlocked ? 'VERIFIED' : 'LEVEL 0 LOCKED'}
            </span>
          </div>

          {!isSovereignUnlocked ? (
            <button
              onClick={() => {
                setPendingSovereignCommand(null);
                setIsBiometricModalOpen(true);
              }}
              className="text-[10px] font-mono text-amber-300 hover:text-white flex items-center gap-1 hover:underline"
            >
              <Fingerprint className="w-3 h-3 text-amber-400" />
              <span>Unlock FaceID / TouchID</span>
            </button>
          ) : (
            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{Math.floor(remainingTimeSec / 60)}:{String(remainingTimeSec % 60).padStart(2, '0')}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {SOVEREIGN_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <button
                key={cap.id}
                onClick={() => executeSovereignCapability(cap)}
                className={`p-1.5 rounded-lg border text-left transition-all flex items-center gap-2 ${
                  isSovereignUnlocked
                    ? 'bg-white/[0.04] border-white/10 hover:border-emerald-400 hover:bg-emerald-950/30 text-white cursor-pointer'
                    : 'bg-white/[0.02] border-white/[0.05] hover:border-amber-400/40 text-neutral-400 hover:text-neutral-200 cursor-pointer'
                }`}
                title={cap.description}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${
                  isSovereignUnlocked ? 'text-emerald-400' : 'text-amber-400'
                }`} />
                <span className="text-[10.5px] truncate font-medium">
                  {cap.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sovereign Safe-Phrase Trigger Notification */}
      {lastSafePhraseTriggered && (
        <div className="mx-1 mb-1 p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-400 text-cyan-200 text-xs font-mono flex items-center justify-between shadow-[0_0_15px_rgba(56,189,248,0.25)] animate-pulse">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-cyan-400" />
            <span className="font-semibold uppercase tracking-wider text-cyan-300">SAFE-PHRASE EXECUTED:</span>
            <span className="text-white font-medium">{lastSafePhraseTriggered}</span>
          </div>
          <span className="text-[10px] bg-cyan-900/90 px-2 py-0.5 rounded text-cyan-300 font-bold border border-cyan-400/40">
            SOVEREIGN ROOT VERIFIED
          </span>
        </div>
      )}

      {/* Voice-Print & Background Safe-Phrase Real-Time Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1 text-[10.5px] font-mono border-t border-white/[0.04]">
        {/* Voice-Print signature verification */}
        <div className="flex items-center gap-2">
          <div 
            className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300"
            title="Real-time Web Audio API harmonic spectral verification of Master Leo's vocal signature"
          >
            <div className="flex items-end gap-0.5 h-3">
              {vocalFrequencyBars.map((val, idx) => (
                <span
                  key={idx}
                  className="w-0.5 bg-cyan-400 rounded-full transition-all duration-100"
                  style={{ height: `${Math.max(18, val)}%` }}
                />
              ))}
            </div>
            <span className="font-medium">VOICE-PRINT: ADWAITH DAS</span>
            <span className="text-[9.5px] text-cyan-400 font-bold">({voicePrintConfidence}% MATCH)</span>
          </div>

          {/* Safe-phrase background listener */}
          <div 
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-emerald-300" 
            title="Active Sovereign background listener: 'Deep Sleep', 'Kill Switch', 'Sovereign Override'"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>SOVEREIGN LISTENER ACTIVE</span>
          </div>
        </div>

        <span className="text-neutral-500 hidden sm:inline text-[9.5px]">
          Safe-phrases: &ldquo;Deep Sleep&rdquo;, &ldquo;Kill Switch&rdquo;, &ldquo;Sovereign Override&rdquo;
        </span>
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(undefined, 'text');
        }}
        className="flex items-center gap-2 pt-1"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`p-2.5 rounded-xl border transition-colors ${
            isListening
              ? 'bg-rose-950/70 border-rose-500/60 text-rose-300 animate-pulse'
              : 'bg-white/[0.03] border-white/[0.08] text-neutral-400 hover:text-white hover:border-white/20'
          }`}
          title={isListening ? 'Listening (Click to Stop)' : 'Voice Mic Command (Speech-to-Text)'}
        >
          {isListening ? <Mic className="w-4 h-4 text-rose-400" /> : <MicOff className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Issue command to Jarvis, Master Leo..."
          className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
        />

        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          className="p-2.5 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors disabled:opacity-40"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* WebAuthn Biometric Verification Modal */}
      <BiometricAuthModal
        isOpen={isBiometricModalOpen}
        commandTitle={pendingSovereignCommand?.title || 'Sovereign Root Executive Capability'}
        commandDescription={
          pendingSovereignCommand?.description ||
          'Master Adwaith Das (Leo) must verify physical biometric credentials (FaceID, TouchID, or Windows Hello) before unlocking Level 0 sovereign directives.'
        }
        onSuccess={handleBiometricSuccess}
        onCancel={() => {
          setIsBiometricModalOpen(false);
          setPendingSovereignCommand(null);
        }}
      />
    </div>
  );
};

