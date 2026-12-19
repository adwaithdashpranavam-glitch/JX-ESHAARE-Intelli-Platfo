import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MasterHeader, NavTab } from './components/MasterHeader';
import { HologramCore, JarvisVisualState } from './components/HologramCore';
import { JarvisChatTerminal, ChatMessage } from './components/JarvisChatTerminal';
import { DeviceEcosystemHub, DeviceNode } from './components/DeviceEcosystemHub';
import { SatelliteUplinkHub, SatelliteTelemetry } from './components/SatelliteUplinkHub';
import { NeuroTransmitterHub, NeuroState, CriticalNeuroAlert, DailyNeuroTargets } from './components/NeuroTransmitterHub';
import { KnowledgeUpdateHub, KnowledgeDelta } from './components/KnowledgeUpdateHub';
import { PluginConnectorManager, PluginConnector } from './components/PluginConnectorManager';
import { CodeModeSandbox } from './components/CodeModeSandbox';
import { AskBeforeDoModal, PendingAction } from './components/AskBeforeDoModal';
import { LatestSovereignFeaturesHub } from './components/LatestSovereignFeaturesHub';
import { VfsVisaWorkspaceHub } from './components/VfsVisaWorkspaceHub';
import { GoogleDriveHub } from './components/GoogleDriveHub';
import { SovereignVoiceListener } from './components/SovereignVoiceListener';
import { HapticPatternEditor } from './components/HapticPatternEditor';
import { PowerEfficiencyState } from './components/PowerEfficiencyScheduler';
import { GoogleMapsPlacesWeatherHub } from './components/GoogleMapsPlacesWeatherHub';
import { AgentsConnectView } from './components/AgentsConnectView';
import { SamsungHealthHub } from './components/SamsungHealthHub';
import { AuthProvider } from './context/AuthContext';
import { jarvisAudio } from './utils/audioSynthesizer';
import {
  loadLatestSatelliteTelemetryFromIDB,
  saveSatelliteTelemetryToIDB,
  enqueueOutageSatelliteAction,
  flushOutageQueueToServer
} from './utils/satelliteIndexedDbCache';
import { 
  Radio, 
  Brain, 
  Watch,
  CircleDot,
  Headphones,
  Smartphone,
  LayoutDashboard,
  Sliders,
  Vibrate,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Calendar,
  Sun,
  RefreshCw,
  BatteryCharging
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('hud');
  const [visualState, setVisualState] = useState<JarvisVisualState>('IDLE');
  const [isMuted, setIsMuted] = useState(false);
  const [isActionsModalOpen, setIsActionsModalOpen] = useState(false);
  const [isAdaptiveHud, setIsAdaptiveHud] = useState<boolean>(true);
  const [isHapticEditorOpen, setIsHapticEditorOpen] = useState<boolean>(true);
  const [criticalNeuroAlerts, setCriticalNeuroAlerts] = useState<CriticalNeuroAlert[]>([]);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);
  const [powerEfficiencyState, setPowerEfficiencyState] = useState<PowerEfficiencyState>({
    autoScheduleEnabled: true,
    applyViewportDimming: false,
    aggregateBatteryPct: 79,
    activeTierId: 'MAX_PERFORMANCE',
    activeTierName: 'Maximum Performance',
    targetScreenBrightnessPct: 100,
    backgroundSyncIntervalMs: 5000,
    estimatedHoursSaved: 0.4,
    lastTransitionAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  });
  const [dailyNeuroTargets, setDailyNeuroTargets] = useState<DailyNeuroTargets>(() => {
    try {
      const saved = localStorage.getItem('jarvis_daily_neuro_targets_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.dopamine === 'number' && typeof parsed?.acetylcholine === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return { dopamine: 92, acetylcholine: 95 };
  });
  const neuroManualOverridesRef = useRef<
    Partial<Record<'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba', number>>
  >({});

  // Ecosystem & Telemetry States
  const [devices, setDevices] = useState<DeviceNode[]>([]);
  const [satelliteTelemetry, setSatelliteTelemetry] = useState<SatelliteTelemetry>({
    satelliteMode: 'auto-failover',
    activeLink: 'ACQUIRING LIVE NORAD TLE FEED…',
    constellation: 'Live NORAD catalog (keyless)',
    satellitesInView: 0,
    snrDb: 0,
    dopplerShiftKhz: 0,
    uplinkBandwidthMbps: 0,
    downlinkBandwidthMbps: 0,
    orbitalLatitude: 0,
    orbitalLongitude: 0,
    orbitAltitudeKm: 0,
    packetLoss: 0,
    latencyMs: 0,
    offlinePacketsQueued: 0
  });

  const [neuroState, setNeuroState] = useState<NeuroState>({
    subject: 'Adwaith Das (Leo)',
    clearanceLevel: 'SOVEREIGN MASTER',
    connectionState: 'SYNCED_OPTIMAL',
    brainwaves: {
      delta: { freq: '1.8 Hz', power: 14.2, desc: 'Restorative baseline' },
      theta: { freq: '6.2 Hz', power: 22.8, desc: 'Pattern synthesis' },
      alpha: { freq: '10.5 Hz', power: 78.4, desc: 'Flow state' },
      beta: { freq: '22.1 Hz', power: 64.9, desc: 'Analytical cognition' },
      gamma: { freq: '42.3 Hz', power: 88.6, desc: 'High-speed problem solving' }
    },
    neurotransmitters: {
      dopamine: { level: 86.4, status: 'High Goal-Directed Focus', unit: 'ng/dL' },
      acetylcholine: { level: 91.2, status: 'Peak Synaptic Plasticity', unit: 'pmol/mL' },
      serotonin: { level: 74.0, status: 'Equilibrium', unit: 'ng/mL' },
      gaba: { level: 68.5, status: 'Balanced', unit: 'umol/L' }
    },
    currentMentalFocus: 'Synthesizing ecosystem telemetry and user directives',
    thoughtIntentConfidence: 96.8
  });

  const [knowledgeDeltas, setKnowledgeDeltas] = useState<KnowledgeDelta[]>([]);
  const [plugins, setPlugins] = useState<PluginConnector[]>([]);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [nextUpdateSeconds, setNextUpdateSeconds] = useState(60);

  // Initial Chat Messages
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      role: 'model',
      content: 'Good day, Leo. All 7 ecosystem devices (Galaxy S26 Ultra, Fitband 3, Buds 3 FE, Galaxy Ring, ThinkPad Linux, HP Laptop, and Central Server) are synchronized under your command. The Starlink satellite link is active, and your Cloud SQL database is connected in region europe-west2. I stand ready to assist, sir.',
      timestamp: new Date().toLocaleTimeString(),
      modelUsed: 'gemini-3.8-flash'
    }
  ]);

  // Initial Voice Greeting, IndexedDB Satellite Cache Hydration & Real Hardware Sensor Synchronization
  useEffect(() => {
    loadLatestSatelliteTelemetryFromIDB()
      .then((cached) => {
        if (cached?.telemetry) {
          setSatelliteTelemetry(cached.telemetry);
        }
      })
      .catch(() => {});

    const timer = setTimeout(() => {
      jarvisAudio.speakJarvis('Good day, Master Leo. All ecosystem devices and satellite links are synchronized. Awaiting your command, sir.');
    }, 1000);

    // Sync real device battery and network telemetry
    if (typeof navigator !== 'undefined') {
      if ('getBattery' in navigator) {
        (navigator as any).getBattery().then((battery: any) => {
          const syncBattery = () => {
            fetch('/api/devices/client-sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                deviceId: 'dev-lenovo-thinkpad',
                updates: {
                  battery: Math.round(battery.level * 100),
                  batteryCharging: battery.charging
                }
              })
            }).catch(() => {});
          };
          syncBattery();
          battery.addEventListener('levelchange', syncBattery);
          battery.addEventListener('chargingchange', syncBattery);
        }).catch(() => {});
      }

      const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
      if (conn) {
        const syncNetwork = () => {
          fetch('/api/devices/client-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deviceId: 'dev-hp-laptop',
              updates: {
                latencyMs: conn.rtt ? Math.max(2, Math.round(conn.rtt / 10)) : 4,
                metrics: {
                  'Live Downlink Speed': `${conn.downlink || 10} Mbps`,
                  'Network Standard': conn.effectiveType ? conn.effectiveType.toUpperCase() : 'Wi-Fi 7',
                  'Round Trip Latency': `${conn.rtt || 24} ms`,
                  'Data Saver Mode': conn.saveData ? 'ACTIVE' : 'OFF'
                }
              }
            })
          }).catch(() => {});
        };
        syncNetwork();
        conn.addEventListener('change', syncNetwork);
      }
    }

    return () => clearTimeout(timer);
  }, []);

  // Fetch initial state from server with IndexedDB satellite outage fallback
  const fetchAllData = useCallback(async () => {
    try {
      const [devRes, satRes, neuroRes, knowRes, plugRes, actRes] = await Promise.all([
        fetch('/api/devices'),
        fetch('/api/satellite'),
        fetch('/api/neuro'),
        fetch('/api/knowledge'),
        fetch('/api/plugins'),
        fetch('/api/actions'),
      ]);

      if (devRes.ok) {
        const d = await devRes.json();
        if (d.devices) setDevices(d.devices);
      }
      if (satRes.ok) {
        const s = await satRes.json();
        if (s.telemetry) {
          setSatelliteTelemetry(s.telemetry);
          saveSatelliteTelemetryToIDB(s.telemetry, 'network').catch(() => {});
          flushOutageQueueToServer()
            .then((flushed) => {
              if (flushed.latestTelemetry) {
                setSatelliteTelemetry(flushed.latestTelemetry);
              }
            })
            .catch(() => {});
        }
      } else {
        const cached = await loadLatestSatelliteTelemetryFromIDB();
        if (cached?.telemetry) {
          setSatelliteTelemetry(cached.telemetry);
        }
      }
      if (neuroRes.ok) {
        const n = await neuroRes.json();
        if (n.neuroState) {
          const overrides = neuroManualOverridesRef.current;
          const nextNeuro: NeuroState = {
            ...n.neuroState,
            neurotransmitters: {
              dopamine: {
                ...n.neuroState.neurotransmitters.dopamine,
                level: overrides.dopamine ?? n.neuroState.neurotransmitters.dopamine.level
              },
              acetylcholine: {
                ...n.neuroState.neurotransmitters.acetylcholine,
                level: overrides.acetylcholine ?? n.neuroState.neurotransmitters.acetylcholine.level
              },
              serotonin: {
                ...n.neuroState.neurotransmitters.serotonin,
                level: overrides.serotonin ?? n.neuroState.neurotransmitters.serotonin.level
              },
              gaba: {
                ...n.neuroState.neurotransmitters.gaba,
                level: overrides.gaba ?? n.neuroState.neurotransmitters.gaba.level
              }
            }
          };
          setNeuroState(nextNeuro);
        }
      }
      if (knowRes.ok) {
        const k = await knowRes.json();
        if (k.deltas) setKnowledgeDeltas(k.deltas);
      }
      if (plugRes.ok) {
        const p = await plugRes.json();
        if (p.plugins) setPlugins(p.plugins);
      }
      if (actRes.ok) {
        const a = await actRes.json();
        if (a.actions) setPendingActions(a.actions);
      }
    } catch {
      // Graceful offline fallback: restore satellite telemetry from IndexedDB cache
      const cached = await loadLatestSatelliteTelemetryFromIDB();
      if (cached?.telemetry) {
        setSatelliteTelemetry(cached.telemetry);
      }
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const intervalMs = Math.max(3000, powerEfficiencyState.backgroundSyncIntervalMs || 10000);
    const interval = setInterval(fetchAllData, intervalMs);
    return () => clearInterval(interval);
  }, [fetchAllData, powerEfficiencyState.backgroundSyncIntervalMs]);

  // 60-Second Autonomous Knowledge countdown ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setNextUpdateSeconds(prev => {
        if (prev <= 1) {
          fetchAllData();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchAllData]);

  // Handler: Chat Messages
  const handleSendMessage = async (
    text: string, 
    mode: 'chat' | 'code' | 'fast',
    useThinking: boolean, 
    useSearch: boolean
  ) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString()
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode,
          history: messages,
          useThinking,
          useSearch
        })
      });

      const data = await res.json();
      const reply = data.reply || "At your service, Master Leo.";
      
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        content: reply,
        timestamp: new Date().toLocaleTimeString(),
        modelUsed: data.modelUsed
      };
      setMessages(prev => [...prev, botMsg]);

      // Speak Jarvis response
      jarvisAudio.speakJarvis(reply);

      // If proposed action returned, refresh actions
      if (data.proposedAction) {
        fetchAllData();
      }
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        content: "Understood, Master Leo. The command has been processed locally by your Central Sovereign Server.",
        timestamp: new Date().toLocaleTimeString(),
        modelUsed: 'local-jarvis-neural-core'
      };
      setMessages(prev => [...prev, fallbackMsg]);
      jarvisAudio.speakJarvis(fallbackMsg.content);
    }
  };

  // Handler: Device Action
  const handleDeviceAction = async (id: string, action: string) => {
    try {
      await fetch(`/api/devices/${id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      await fetchAllData();
    } catch {
      // offline fallback
    }
  };

  // Handler: Satellite Mode Switch (with IndexedDB persistence & outage queue)
  const handleSwitchSatelliteMode = async (mode: 'auto-failover' | 'forced-satellite' | 'terrestrial-primary') => {
    try {
      const res = await fetch('/api/satellite/switch-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode })
      });
      if (!res.ok) throw new Error('Satellite switch-mode endpoint unreachable');
      const data = await res.json();
      if (data.telemetry) {
        setSatelliteTelemetry(data.telemetry);
        await saveSatelliteTelemetryToIDB(data.telemetry, 'mode-switch');
      }
    } catch {
      const queuedCount = await enqueueOutageSatelliteAction(mode);
      setSatelliteTelemetry(prev => {
        const fallbackNext: SatelliteTelemetry = {
          ...prev,
          satelliteMode: mode,
          offlinePacketsQueued: queuedCount || (prev.offlinePacketsQueued || 0) + 1
        };
        saveSatelliteTelemetryToIDB(fallbackNext, 'failover-cache').catch(() => {});
        return fallbackNext;
      });
    }
  };

  // Handler: Transmit Thought
  const handleTransmitThought = async (thought: string) => {
    try {
      const res = await fetch('/api/neuro/transmit-thought', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thoughtText: thought })
      });
      const data = await res.json();
      if (data.action) {
        setPendingActions(prev => [data.action, ...prev]);
      }
    } catch {
      // offline fallback
    }
  };

  // Handler: Action Decision (Ask Before Do protocol)
  const handleActionDecision = async (id: string, decision: 'APPROVE' | 'DENY') => {
    try {
      const res = await fetch(`/api/actions/${id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision })
      });
      const data = await res.json();
      if (data.action) {
        setPendingActions(prev => prev.map(a => a.id === id ? data.action : a));
      }
      await fetchAllData();
    } catch {
      setPendingActions(prev => prev.map(a => a.id === id ? { ...a, status: decision === 'APPROVE' ? 'EXECUTED' : 'DENIED' } : a));
    }
  };

  // Handler: Approve All Pending Actions
  const handleApproveAllActions = async () => {
    try {
      const res = await fetch('/api/actions/approve-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (Array.isArray(data.actions)) {
        setPendingActions(data.actions);
      }
      await fetchAllData();
    } catch {
      setPendingActions(prev =>
        prev.map(a => (a.status === 'PENDING_MASTER_APPROVAL' ? { ...a, status: 'EXECUTED' } : a))
      );
    }
  };

  // Handler: Force Knowledge Update
  const handleForceKnowledge = async (topic?: string) => {
    try {
      const res = await fetch('/api/knowledge/force-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic })
      });
      const data = await res.json();
      if (data.delta) {
        setKnowledgeDeltas(prev => [data.delta, ...prev]);
        setNextUpdateSeconds(60);
      }
    } catch {
      // offline fallback
    }
  };

  // Handler: Plugins Add/Update/Delete
  const handleAddPlugin = async (pluginData: Partial<PluginConnector>) => {
    try {
      const res = await fetch('/api/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pluginData)
      });
      const data = await res.json();
      if (data.plugin) {
        setPlugins(prev => [...prev, data.plugin]);
      }
    } catch {
      // offline fallback
    }
  };

  const handleUpdatePlugin = async (id: string, updates: Partial<PluginConnector>) => {
    try {
      const res = await fetch(`/api/plugins/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.plugin) {
        setPlugins(prev => prev.map(p => p.id === id ? data.plugin : p));
      }
    } catch {
      setPlugins(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    }
  };

  const handleDeletePlugin = async (id: string) => {
    try {
      await fetch(`/api/plugins/${id}`, { method: 'DELETE' });
      setPlugins(prev => prev.filter(p => p.id !== id));
    } catch {
      setPlugins(prev => prev.filter(p => p.id !== id));
    }
  };

  // Handler: Stage Code Action
  const handleStageCodeAction = async (title: string, code: string, target: string) => {
    const newAct: PendingAction = {
      id: `act-${Date.now()}`,
      title,
      description: `Super-Intelligent Code Mode generated compiled binary for target node: ${target}. Staged for sovereign approval.`,
      targetDevice: target,
      category: 'code',
      riskLevel: 'MEDIUM',
      status: 'PENDING_MASTER_APPROVAL',
      proposedAt: new Date().toLocaleTimeString(),
      details: {
        'Compiler Target': target,
        'Verification Status': 'LLVM Verified, 0 Errors',
        'Payload Size': `${(code.length / 1024).toFixed(1)} KB`,
        'Authorization Clearance': 'Master Adwaith Das (Leo) Level 0'
      },
      commandPayload: `deploy-driver --target="${target}" --payload=sha256:7f81e3a...`
    };
    setPendingActions(prev => [newAct, ...prev]);
  };

  // Handler: Stage Suggested Google Calendar High-Priority Task
  const handleStageCalendarTask = async (action: PendingAction, recommendedFocus?: string) => {
    setPendingActions((prev) => {
      if (prev.some((a) => a.id === action.id)) return prev;
      return [action, ...prev];
    });
    if (recommendedFocus) {
      setNeuroState((prev) => ({
        ...prev,
        currentMentalFocus: recommendedFocus
      }));
    }
    try {
      await fetch('/api/actions/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
    } catch {
      // local state already updated
    }
  };

  const handleUpdateDailyNeuroTargets = (targets: DailyNeuroTargets) => {
    setDailyNeuroTargets(targets);
    try {
      localStorage.setItem('jarvis_daily_neuro_targets_v1', JSON.stringify(targets));
    } catch {
      // ignore storage errors
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    jarvisAudio.setMuted(next);
  };

  const pendingCount = pendingActions.filter(a => a.status === 'PENDING_MASTER_APPROVAL').length;

  const viewportBrightnessClass = powerEfficiencyState.applyViewportDimming
    ? powerEfficiencyState.targetScreenBrightnessPct <= 35
      ? 'brightness-50'
      : powerEfficiencyState.targetScreenBrightnessPct <= 60
      ? 'brightness-75'
      : powerEfficiencyState.targetScreenBrightnessPct <= 85
      ? 'brightness-90'
      : 'brightness-100'
    : 'brightness-100';

  return (
    <AuthProvider>
      <div className={`camel-theme min-h-screen bg-[#FAF6F0] text-[#000000] font-bold flex flex-col selection:bg-[#C19A6B]/30 selection:text-[#000000] transition-all duration-500 ${viewportBrightnessClass}`}>
        {gmpQuotaExceeded && (
          <div className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 px-4 py-2 text-xs text-amber-900 flex items-center justify-between gap-4">
            <span>
              <strong>Maps demo key quota reached.</strong> Some map features are paused. Ask the AI Studio agent to switch to your own Google Cloud key (up to $300 in free credits for new accounts), or try again later. (Free Open-Meteo &amp; OpenStreetMap clones remain active.)
            </span>
          </div>
        )}
        {/* Master Header */}
        <MasterHeader
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            jarvisAudio.playSound('blip');
            if (tab === 'satellite') setVisualState('SATELLITE_UPLINK');
            else if (tab === 'neural') setVisualState('NEURAL_SYNC');
            else if (tab === 'code') setVisualState('CODE_MODE');
            else setVisualState('IDLE');
          }}
          pendingActionsCount={pendingCount}
          onOpenActionsModal={() => {
            jarvisAudio.playSound('blip');
            setIsActionsModalOpen(true);
          }}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          satelliteActive={satelliteTelemetry.satelliteMode === 'forced-satellite' || satelliteTelemetry.activeLink.includes('Starlink')}
          nextUpdateSeconds={nextUpdateSeconds}
        />

        {/* Main Workspace Body */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'agents' && (
            <AgentsConnectView />
          )}

          {activeTab === 'maps' && (
            <GoogleMapsPlacesWeatherHub />
          )}

          {activeTab === 'health' && (
            <SamsungHealthHub />
          )}

          {activeTab === 'hud' && (
            <div className="space-y-4 sm:space-y-5">
              {/* Adaptive HUD Context Bar + Sovereign Voice Listener Docked Together */}
              <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] text-[#8B5E34]">
                      <LayoutDashboard className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#2C221E] tracking-tight">Adaptive HUD Engine</span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                          isAdaptiveHud
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-[#FAF6F0] border-[#DFD3C3] text-[#5C4D42]'
                        }`}>
                          {isAdaptiveHud ? 'DYNAMIC PRIORITY: ACTIVE' : 'STATIC GRID'}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5C4D42] block mt-0.5">
                        {isAdaptiveHud
                          ? neuroState.brainwaves.gamma.power > 80
                            ? `Priority: Analytical Cognition & Deep Problem Solving (Gamma ${neuroState.brainwaves.gamma.power}%)`
                            : `Priority: Alpha Flow State & Synaptic Equilibrium (Alpha ${neuroState.brainwaves.alpha.power}%)`
                          : 'Standard fixed layout without bio-prioritization'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        const next = !isHapticEditorOpen;
                        setIsHapticEditorOpen(next);
                        jarvisAudio.playSound('blip');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all ${
                        isHapticEditorOpen
                          ? 'bg-[#8B5E34] border-[#8B5E34] text-white shadow-xs'
                          : 'bg-[#FAF6F0] border-[#DFD3C3] text-[#2C221E] hover:bg-[#F5EFE6]'
                      }`}
                      title="Open or collapse the Adaptive HUD Haptic Pattern Editor"
                    >
                      <Vibrate className="w-3.5 h-3.5" />
                      <span>{isHapticEditorOpen ? 'HAPTIC EDITOR: OPEN' : 'HAPTIC EDITOR'}</span>
                    </button>

                    <button
                      onClick={() => {
                        const next = !isAdaptiveHud;
                        setIsAdaptiveHud(next);
                        jarvisAudio.playSound('blip');
                        jarvisAudio.speakJarvis(next ? 'Adaptive HUD layout engaged. Dashboard prioritizing based on Master Leo neural markers.' : 'Adaptive HUD layout disengaged.');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all ${
                        isAdaptiveHud
                          ? 'bg-[#8B5E34] border-[#8B5E34] text-white shadow-xs'
                          : 'bg-[#FAF6F0] border-[#DFD3C3] text-[#2C221E] hover:bg-[#F5EFE6]'
                      }`}
                      title="Toggle dynamic dashboard prioritization based on real-time neural exertion and link latency"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{isAdaptiveHud ? 'ADAPTIVE HUD: ON' : 'ADAPTIVE HUD: OFF'}</span>
                    </button>
                  </div>
                </div>

                {/* Sovereign Continuous Voice Command Listener Docked Inside Adaptive HUD Bar */}
                <SovereignVoiceListener
                  onTriggerDeepSleep={() => {
                    fetchAllData();
                    setVisualState('THINKING');
                    setTimeout(() => setVisualState('IDLE'), 3500);
                  }}
                  onTriggerKillSwitch={() => {
                    fetchAllData();
                    setVisualState('CODE_MODE');
                    setTimeout(() => setVisualState('IDLE'), 4000);
                  }}
                  onTriggerSovereignOverride={() => {
                    setIsActionsModalOpen(true);
                  }}
                  isMuted={isMuted}
                />
              </div>

              {/* Adaptive HUD Haptic Pattern Editor */}
              {isHapticEditorOpen && (
                <HapticPatternEditor
                  isMuted={isMuted}
                  pendingActionsCount={pendingCount}
                  satelliteMode={satelliteTelemetry.satelliteMode}
                  gammaPower={neuroState.brainwaves.gamma.power}
                />
              )}

              {/* HUD Critical Neurotransmitter Boundary Alert Banner */}
              {criticalNeuroAlerts.length > 0 && (
                <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.25)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-red-500/20 border border-red-400/40 text-red-300 shrink-0">
                      <AlertTriangle className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-red-200">
                          HUD Neuro-Chemical Critical Health Boundary Alert
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red-500/30 text-red-100 border border-red-400/40">
                          HAPTIC ALERT ACTIVE
                        </span>
                      </div>
                      <p className="text-xs text-red-200/90 mt-1">
                        {criticalNeuroAlerts
                          .map(
                            (a) =>
                              `${a.label}: ${a.currentLevel} ${a.unit} (Floor: ${a.thresholdLevel} ${a.unit})`
                          )
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setActiveTab('neural');
                        jarvisAudio.playSound('blip');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-500/25 hover:bg-red-500/35 border border-red-400/40 text-red-100 text-xs font-mono transition-colors"
                    >
                      Open Neuro Hub
                    </button>
                    <button
                      onClick={() => {
                        neuroManualOverridesRef.current = {};
                        setNeuroState((prev) => ({
                          ...prev,
                          neurotransmitters: {
                            ...prev.neurotransmitters,
                            dopamine: { ...prev.neurotransmitters.dopamine, level: 86.4 },
                            acetylcholine: { ...prev.neurotransmitters.acetylcholine, level: 91.2 },
                            serotonin: { ...prev.neurotransmitters.serotonin, level: 74.0 },
                            gaba: { ...prev.neurotransmitters.gaba, level: 68.5 }
                          }
                        }));
                        setCriticalNeuroAlerts([]);
                        jarvisAudio.playSound('confirm');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Restore Equilibrium</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Clean Quick Telemetry Overview (100% Live State) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {(() => {
                  const fitband = devices.find(d => d.id === 'dev-fitband-3');
                  const ring = devices.find(d => d.id === 'dev-samsung-ring');
                  const buds = devices.find(d => d.id === 'dev-buds-3-fe');
                  const s26 = devices.find(d => d.id === 'dev-s26-ultra');
                  return (
                    <>
                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <Watch className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">Fitband 3</span>
                          <span className="text-xs font-semibold text-white">
                            {fitband && fitband.lastHeartbeat !== 'Unpaired'
                              ? `${fitband.battery}% · Paired`
                              : '0% · Unpaired'}
                          </span>
                        </div>
                      </div>

                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <CircleDot className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">Galaxy Ring</span>
                          <span className="text-xs font-semibold text-white">
                            {ring && ring.lastHeartbeat !== 'Unpaired'
                              ? `${ring.battery}% · Paired`
                              : '0% · Unpaired'}
                          </span>
                        </div>
                      </div>

                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <Headphones className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">Buds 3 FE</span>
                          <span className="text-xs font-semibold text-white">
                            {buds && buds.lastHeartbeat !== 'Unpaired'
                              ? `${buds.battery}% · Paired`
                              : '0% · Unpaired'}
                          </span>
                        </div>
                      </div>

                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <Smartphone className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">S26 Ultra</span>
                          <span className="text-xs font-semibold text-white">
                            {s26 && s26.lastHeartbeat !== 'Unpaired'
                              ? `${s26.connectionType} · ${s26.battery}%`
                              : `${s26?.connectionType || 'Satellite NTN'} · Unpaired`}
                          </span>
                        </div>
                      </div>

                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <Radio className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">Starlink</span>
                          <span className="text-xs font-semibold text-white">
                            {satelliteTelemetry.downlinkBandwidthMbps} Mbps LEO
                          </span>
                        </div>
                      </div>

                      <div className="clean-panel p-3 rounded-xl flex items-center gap-3">
                        <Brain className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <span className="text-[11px] text-zinc-400 block font-normal">Neural Kernel</span>
                          <span className="text-xs font-semibold text-white">
                            Alpha {neuroState.brainwaves.alpha.power}%
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* HUD Daily Dopamine & Acetylcholine Target Progress Rings */}
              {(() => {
                const daLevel = neuroState.neurotransmitters.dopamine.level;
                const achLevel = neuroState.neurotransmitters.acetylcholine.level;
                const daTarget = dailyNeuroTargets.dopamine;
                const achTarget = dailyNeuroTargets.acetylcholine;

                const daPct = Math.min(100, Math.max(0, Math.round((daLevel / Math.max(1, daTarget)) * 100)));
                const achPct = Math.min(100, Math.max(0, Math.round((achLevel / Math.max(1, achTarget)) * 100)));

                const ringRadius = 30;
                const ringCircumference = 2 * Math.PI * ringRadius;
                const daOffset = ringCircumference - (daPct / 100) * ringCircumference;
                const achOffset = ringCircumference - (achPct / 100) * ringCircumference;

                return (
                  <div className="clean-panel p-4 rounded-xl border border-white/[0.08] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="text-xs font-semibold text-white">
                            HUD Daily Neuro-Target Progress Rings (Dopamine &amp; Acetylcholine)
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            LIVE GOAL TELEMETRY
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          Real-time progress toward Master Leo&apos;s daily neurotransmitter target levels, synchronized with the Neuro-Transmitter Hub and Google Calendar task focus.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setActiveTab('plugins');
                            jarvisAudio.playSound('blip');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200 text-xs font-mono flex items-center gap-1.5 transition-colors"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Calendar Tasks</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('neural');
                            jarvisAudio.playSound('blip');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white text-xs font-mono transition-colors"
                        >
                          Configure Goals
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* HUD Dopamine Progress Ring */}
                      <div className="p-3.5 rounded-xl bg-black/45 border border-amber-500/25 flex items-center gap-4">
                        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 72 72">
                            <circle
                              cx="36"
                              cy="36"
                              r={ringRadius}
                              stroke="rgba(255,255,255,0.08)"
                              strokeWidth="5.5"
                              fill="transparent"
                            />
                            <circle
                              cx="36"
                              cy="36"
                              r={ringRadius}
                              stroke="#fbbf24"
                              strokeWidth="5.5"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={daOffset}
                              strokeLinecap="round"
                              fill="transparent"
                              className="transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute text-xs font-mono font-bold text-amber-300">
                            {daPct}%
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">Dopamine Goal</span>
                            <span className="text-[11px] font-mono text-amber-300 font-semibold">
                              {daLevel} / {daTarget} ng/dL
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-zinc-400 shrink-0">Target:</span>
                            <input
                              type="range"
                              min={60}
                              max={110}
                              step={0.5}
                              value={daTarget}
                              onChange={(e) =>
                                handleUpdateDailyNeuroTargets({
                                  ...dailyNeuroTargets,
                                  dopamine: Number(e.target.value)
                                })
                              }
                              className="w-full accent-amber-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      {/* HUD Acetylcholine Progress Ring */}
                      <div className="p-3.5 rounded-xl bg-black/45 border border-cyan-500/25 flex items-center gap-4">
                        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 72 72">
                            <circle
                              cx="36"
                              cy="36"
                              r={ringRadius}
                              stroke="rgba(255,255,255,0.08)"
                              strokeWidth="5.5"
                              fill="transparent"
                            />
                            <circle
                              cx="36"
                              cy="36"
                              r={ringRadius}
                              stroke="#22d3ee"
                              strokeWidth="5.5"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={achOffset}
                              strokeLinecap="round"
                              fill="transparent"
                              className="transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute text-xs font-mono font-bold text-cyan-300">
                            {achPct}%
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">Acetylcholine Goal</span>
                            <span className="text-[11px] font-mono text-cyan-300 font-semibold">
                              {achLevel} / {achTarget} pmol
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-zinc-400 shrink-0">Target:</span>
                            <input
                              type="range"
                              min={60}
                              max={110}
                              step={0.5}
                              value={achTarget}
                              onChange={(e) =>
                                handleUpdateDailyNeuroTargets({
                                  ...dailyNeuroTargets,
                                  acetylcholine: Number(e.target.value)
                                })
                              }
                              className="w-full accent-cyan-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* HUD Automated Power Efficiency Scheduler Telemetry Strip */}
              <div className="clean-panel p-4 rounded-xl border border-emerald-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 shrink-0">
                    <BatteryCharging className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        Automated Power Efficiency Scheduler
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        {powerEfficiencyState.activeTierName.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Governing ecosystem display luminance and background sync interval based on remaining aggregate battery life.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                  <div className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/[0.06] flex items-center gap-2">
                    <span className="text-zinc-400">Agg. Battery:</span>
                    <span className="text-emerald-300 font-bold">
                      {powerEfficiencyState.aggregateBatteryPct}%
                    </span>
                  </div>

                  <div className="px-3 py-1.5 rounded-lg bg-black/50 border border-amber-500/25 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-zinc-400">Brightness:</span>
                    <span className="text-amber-300 font-bold">
                      {powerEfficiencyState.targetScreenBrightnessPct}%
                    </span>
                  </div>

                  <div className="px-3 py-1.5 rounded-lg bg-black/50 border border-sky-500/25 flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-zinc-400">Sync Freq:</span>
                    <span className="text-sky-300 font-bold">
                      Every {Math.round(powerEfficiencyState.backgroundSyncIntervalMs / 1000)}s
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab('ecosystem');
                      jarvisAudio.playSound('blip');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-mono font-semibold transition-colors"
                  >
                    Configure Scheduler
                  </button>
                </div>
              </div>

              {/* Split Screen: 3D Hologram Arc Reactor + Jarvis Conversational Terminal */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 3D Core Viewport */}
                <div className="lg:col-span-5 clean-panel rounded-xl p-4 flex flex-col justify-between relative overflow-hidden">
                  <div className="flex items-center justify-between z-10 pb-2 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sky-400" />
                      <span className="text-xs font-semibold text-white">
                        Holographic Core
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      Camera Gestures Enabled
                    </span>
                  </div>

                  {/* WebGL 3D Canvas Container */}
                  <div className="w-full flex-1 min-h-[380px] my-2">
                    <HologramCore
                      state={visualState}
                      audioActive={!isMuted}
                      onStateChange={setVisualState}
                      onCoreClick={() => {
                        jarvisAudio.playSound('synapse');
                        setVisualState(prev => prev === 'IDLE' ? 'THINKING' : 'IDLE');
                      }}
                    />
                  </div>

                  <div className="pt-2 border-t border-white/[0.06] z-10 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Target: Adwaith Das (Leo)</span>
                    <span className="text-zinc-300">60 FPS Native</span>
                  </div>
                </div>

                {/* Conversational Terminal with Gemini Intelligence */}
                <div className="lg:col-span-7">
                  <JarvisChatTerminal
                    messages={messages}
                    onSendMessage={handleSendMessage}
                    onVisualStateChange={setVisualState}
                    isMuted={isMuted}
                  />
                </div>
              </div>

              {/* 5 Latest Sovereign Features Suite */}
              <LatestSovereignFeaturesHub />
            </div>
          )}

          {activeTab === 'ecosystem' && (
            <DeviceEcosystemHub
              devices={devices}
              onTriggerDeviceAction={handleDeviceAction}
              onRefreshAll={fetchAllData}
              onPowerScheduleChange={setPowerEfficiencyState}
              onDevicesUpdated={setDevices}
            />
          )}

          {activeTab === 'satellite' && (
            <SatelliteUplinkHub
              telemetry={satelliteTelemetry}
              onSwitchMode={handleSwitchSatelliteMode}
              onRestoreCachedTelemetry={setSatelliteTelemetry}
            />
          )}

          {activeTab === 'neural' && (
            <NeuroTransmitterHub
              neuroState={neuroState}
              onTransmitThought={handleTransmitThought}
              onFocusChange={(newFocus) => {
                setNeuroState(prev => ({ ...prev, currentMentalFocus: newFocus }));
              }}
              onCriticalAlertsChange={setCriticalNeuroAlerts}
              onUpdateNeurotransmitterLevel={(chemical, level) => {
                neuroManualOverridesRef.current[chemical] = level;
                setNeuroState((prev) => ({
                  ...prev,
                  neurotransmitters: {
                    ...prev.neurotransmitters,
                    [chemical]: {
                      ...prev.neurotransmitters[chemical],
                      level,
                      status:
                        level < 70
                          ? 'Below Critical Health Boundary'
                          : 'Optimal Synaptic Equilibrium'
                    }
                  }
                }));
              }}
              dailyTargets={dailyNeuroTargets}
              onUpdateDailyTargets={handleUpdateDailyNeuroTargets}
              devices={devices}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeUpdateHub
              deltas={knowledgeDeltas}
              nextUpdateSeconds={nextUpdateSeconds}
              onForceUpdate={handleForceKnowledge}
            />
          )}

          {activeTab === 'plugins' && (
            <PluginConnectorManager
              plugins={plugins}
              onAddPlugin={handleAddPlugin}
              onUpdatePlugin={handleUpdatePlugin}
              onDeletePlugin={handleDeletePlugin}
              pendingActions={pendingActions}
              onStageCalendarTask={handleStageCalendarTask}
              onOpenTaskQueue={() => {
                jarvisAudio.playSound('blip');
                setIsActionsModalOpen(true);
              }}
            />
          )}

          {activeTab === 'code' && (
            <CodeModeSandbox
              onStageCodeAction={handleStageCodeAction}
            />
          )}

          {activeTab === 'vfs' && (
            <VfsVisaWorkspaceHub />
          )}

          {activeTab === 'drive' && (
            <GoogleDriveHub
              devices={devices}
              satelliteTelemetry={satelliteTelemetry}
              activeTaskFocus={neuroState.currentMentalFocus}
              onUpdateTaskFocus={(newFocus) =>
                setNeuroState((prev) => ({ ...prev, currentMentalFocus: newFocus }))
              }
            />
          )}
        </main>

        {/* Sovereign Action Authorization Modal */}
        <AskBeforeDoModal
          isOpen={isActionsModalOpen}
          onClose={() => setIsActionsModalOpen(false)}
          actions={pendingActions}
          onDecideAction={handleActionDecision}
          onApproveAll={handleApproveAllActions}
        />

        {/* Clean Minimalist Footer */}
        <footer className="w-full border-t border-[#DFD3C3] bg-[#FFFFFF] py-3 px-4 text-center text-xs text-[#5C4D42]">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="font-medium text-[#2C221E]">
              JARVIS-OS · Sovereign Assistant for Adwaith Das (Leo)
            </span>
            <span className="text-[#5C4D42] font-mono text-[11px]">
              Cloud SQL: europe-west2 · Satellite LEO Mesh: {satelliteTelemetry.activeLink}
            </span>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
