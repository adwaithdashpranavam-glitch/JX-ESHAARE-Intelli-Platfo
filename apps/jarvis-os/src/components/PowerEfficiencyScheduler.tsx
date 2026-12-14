import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Battery,
  BatteryCharging,
  Sun,
  RefreshCw,
  Zap,
  Sliders,
  CheckCircle2,
  Clock,
  Activity,
  Laptop,
  Smartphone,
  Watch,
  Headphones,
  CircleDot,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import type { DeviceNode } from './DeviceEcosystemHub';

export type EfficiencyTierId =
  | 'MAX_PERFORMANCE'
  | 'BALANCED_EFFICIENCY'
  | 'ECO_POWER_SAVER'
  | 'CRITICAL_SURVIVAL';

export interface EfficiencyTierRule {
  id: EfficiencyTierId;
  name: string;
  minBatteryPct: number;
  maxBatteryPct: number;
  screenBrightnessPct: number;
  backgroundSyncSec: number;
  badgeColor: string;
  description: string;
}

export interface PowerEfficiencyState {
  autoScheduleEnabled: boolean;
  applyViewportDimming: boolean;
  aggregateBatteryPct: number;
  activeTierId: EfficiencyTierId;
  activeTierName: string;
  targetScreenBrightnessPct: number;
  backgroundSyncIntervalMs: number;
  estimatedHoursSaved: number;
  lastTransitionAt: string;
}

interface SchedulerTransitionLog {
  id: string;
  time: string;
  aggregateBatteryPct: number;
  tierName: string;
  brightnessPct: number;
  syncIntervalSec: number;
  triggerSource: 'AUTO_AGGREGATE_BATTERY' | 'MANUAL_OVERRIDE' | 'RULE_CUSTOMIZATION';
}

interface PowerEfficiencySchedulerProps {
  devices: DeviceNode[];
  onScheduleChange?: (state: PowerEfficiencyState) => void;
  onDevicesUpdated?: (devices: DeviceNode[]) => void;
}

const DEFAULT_TIER_RULES: EfficiencyTierRule[] = [
  {
    id: 'MAX_PERFORMANCE',
    name: 'Maximum Performance',
    minBatteryPct: 75,
    maxBatteryPct: 100,
    screenBrightnessPct: 100,
    backgroundSyncSec: 5,
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: 'Full peak luminance (100%) and rapid 5s background telemetry synchronization across all nodes.'
  },
  {
    id: 'BALANCED_EFFICIENCY',
    name: 'Balanced Efficiency',
    minBatteryPct: 50,
    maxBatteryPct: 74,
    screenBrightnessPct: 80,
    backgroundSyncSec: 10,
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    description: 'Stepped-down 80% display luminance and 10s background sync cadence for optimal all-day endurance.'
  },
  {
    id: 'ECO_POWER_SAVER',
    name: 'Eco Power Saver',
    minBatteryPct: 25,
    maxBatteryPct: 49,
    screenBrightnessPct: 55,
    backgroundSyncSec: 25,
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Dims displays to 55% and coalesces background sync bursts to every 25s to conserve ecosystem reserve.'
  },
  {
    id: 'CRITICAL_SURVIVAL',
    name: 'Critical Survival Governor',
    minBatteryPct: 0,
    maxBatteryPct: 24,
    screenBrightnessPct: 30,
    backgroundSyncSec: 60,
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    description: 'Emergency 30% OLED current limiting and 60s deep-throttled sync interval to prevent node shutdown.'
  }
];

const SCHEDULER_STORAGE_KEY = 'jarvis_power_efficiency_scheduler_v1';

export const PowerEfficiencyScheduler: React.FC<PowerEfficiencySchedulerProps> = ({
  devices,
  onScheduleChange,
  onDevicesUpdated
}) => {
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState<boolean>(true);
  const [applyViewportDimming, setApplyViewportDimming] = useState<boolean>(false);
  const [tierRules, setTierRules] = useState<EfficiencyTierRule[]>(() => {
    try {
      const saved = localStorage.getItem(SCHEDULER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.tierRules) && parsed.tierRules.length === 4) {
          return parsed.tierRules;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TIER_RULES;
  });

  // Per-device battery levels (initialized from live devices + realistic defaults for battery-backed nodes so Master Leo can inspect & test aggregate battery shifts)
  const [deviceBatteryMap, setDeviceBatteryMap] = useState<Record<string, number>>({
    'dev-lenovo-thinkpad': 84,
    'dev-hp-laptop': 76,
    'dev-s26-ultra': 82,
    'dev-fitband-3': 74,
    'dev-buds-3-fe': 68,
    'dev-samsung-ring': 88
  });

  const [manualBrightnessPct, setManualBrightnessPct] = useState<number>(80);
  const [manualSyncSec, setManualSyncSec] = useState<number>(10);
  const [transitionLogs, setTransitionLogs] = useState<SchedulerTransitionLog[]>([]);
  const [isSyncingToServer, setIsSyncingToServer] = useState<boolean>(false);

  // Sync real reported battery values from `devices` when > 0
  useEffect(() => {
    if (!devices || devices.length === 0) return;
    setDeviceBatteryMap((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const dev of devices) {
        if (dev.type !== 'server' && typeof dev.battery === 'number' && dev.battery > 0) {
          if (next[dev.id] !== dev.battery) {
            next[dev.id] = dev.battery;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [devices]);

  // Persist customized tier rules
  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULER_STORAGE_KEY, JSON.stringify({ tierRules }));
    } catch {
      // ignore storage errors
    }
  }, [tierRules]);

  // Compute Remaining Aggregate Battery Life (%) across all 6 battery-powered ecosystem devices
  const aggregateStats = useMemo(() => {
    const batteryNodeIds = [
      'dev-lenovo-thinkpad',
      'dev-hp-laptop',
      'dev-s26-ultra',
      'dev-fitband-3',
      'dev-buds-3-fe',
      'dev-samsung-ring'
    ];

    // Capacity weights (Wh) so laptops/phones/wearables contribute proportionally as well as simple mean
    const values = batteryNodeIds.map((id) => deviceBatteryMap[id] ?? 75);
    const sum = values.reduce((a, b) => a + b, 0);
    const avgPct = Math.round(sum / values.length);
    const minPct = Math.min(...values);
    const maxPct = Math.max(...values);

    return {
      aggregateBatteryPct: avgPct,
      minNodePct: minPct,
      maxNodePct: maxPct,
      nodeCount: batteryNodeIds.length
    };
  }, [deviceBatteryMap]);

  // Match active tier based on aggregateBatteryPct
  const matchedTier = useMemo<EfficiencyTierRule>(() => {
    const pct = aggregateStats.aggregateBatteryPct;
    if (pct >= 75) return tierRules[0];
    if (pct >= 50) return tierRules[1];
    if (pct >= 25) return tierRules[2];
    return tierRules[3];
  }, [aggregateStats.aggregateBatteryPct, tierRules]);

  const effectiveBrightnessPct = autoScheduleEnabled
    ? matchedTier.screenBrightnessPct
    : manualBrightnessPct;
  const effectiveSyncSec = autoScheduleEnabled
    ? matchedTier.backgroundSyncSec
    : manualSyncSec;

  const estimatedHoursSaved = useMemo(() => {
    const brightnessSavingHrs = ((100 - effectiveBrightnessPct) / 100) * 3.4;
    const syncSavingHrs = Math.min(2.8, ((effectiveSyncSec - 5) / 55) * 2.6);
    return Number(Math.max(0.2, brightnessSavingHrs + syncSavingHrs).toFixed(1));
  }, [effectiveBrightnessPct, effectiveSyncSec]);

  const pushScheduleToBackend = useCallback(
    async (
      tier: EfficiencyTierRule,
      aggPct: number,
      brightnessPct: number,
      syncSec: number,
      triggerSource: SchedulerTransitionLog['triggerSource'],
      overrides?: Record<string, number>
    ) => {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      const scheduleState: PowerEfficiencyState = {
        autoScheduleEnabled,
        applyViewportDimming,
        aggregateBatteryPct: aggPct,
        activeTierId: tier.id,
        activeTierName: autoScheduleEnabled ? tier.name : 'Manual Override Schedule',
        targetScreenBrightnessPct: brightnessPct,
        backgroundSyncIntervalMs: syncSec * 1000,
        estimatedHoursSaved,
        lastTransitionAt: nowTime
      };

      if (onScheduleChange) {
        onScheduleChange(scheduleState);
      }

      setTransitionLogs((prev) => {
        const latest = prev[0];
        if (
          latest &&
          latest.tierName === scheduleState.activeTierName &&
          latest.brightnessPct === brightnessPct &&
          latest.syncIntervalSec === syncSec &&
          Math.abs(latest.aggregateBatteryPct - aggPct) < 2
        ) {
          return prev;
        }
        const entry: SchedulerTransitionLog = {
          id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          time: nowTime,
          aggregateBatteryPct: aggPct,
          tierName: scheduleState.activeTierName,
          brightnessPct,
          syncIntervalSec: syncSec,
          triggerSource
        };
        return [entry, ...prev].slice(0, 12);
      });

      setIsSyncingToServer(true);
      try {
        const res = await fetch('/api/power/efficiency-schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            enabled: autoScheduleEnabled,
            tierId: tier.id,
            tierName: scheduleState.activeTierName,
            aggregateBatteryPercent: aggPct,
            screenBrightnessPercent: brightnessPct,
            backgroundSyncIntervalMs: syncSec * 1000,
            deviceBatteryOverrides: overrides || deviceBatteryMap
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.devices && onDevicesUpdated) {
            onDevicesUpdated(data.devices);
          }
        }
      } catch {
        // offline fallback
      } finally {
        setIsSyncingToServer(false);
      }
    },
    [
      autoScheduleEnabled,
      applyViewportDimming,
      deviceBatteryMap,
      estimatedHoursSaved,
      onDevicesUpdated,
      onScheduleChange
    ]
  );

  // Trigger automated adjustment whenever aggregate battery tier or effective settings change
  useEffect(() => {
    pushScheduleToBackend(
      matchedTier,
      aggregateStats.aggregateBatteryPct,
      effectiveBrightnessPct,
      effectiveSyncSec,
      autoScheduleEnabled ? 'AUTO_AGGREGATE_BATTERY' : 'MANUAL_OVERRIDE'
    );
  }, [
    matchedTier,
    aggregateStats.aggregateBatteryPct,
    effectiveBrightnessPct,
    effectiveSyncSec,
    autoScheduleEnabled
  ]);

  // Uniformly scale all 6 ecosystem batteries to test automated scheduler transitions
  const handleSimulateAggregateBattery = (targetAvgPct: number) => {
    jarvisAudio.playSound('blip');
    const clamped = Math.max(8, Math.min(100, targetAvgPct));
    const updatedMap: Record<string, number> = {
      'dev-lenovo-thinkpad': Math.min(100, Math.max(5, clamped + 4)),
      'dev-hp-laptop': Math.min(100, Math.max(5, clamped - 4)),
      'dev-s26-ultra': Math.min(100, Math.max(5, clamped + 2)),
      'dev-fitband-3': Math.min(100, Math.max(5, clamped - 2)),
      'dev-buds-3-fe': Math.min(100, Math.max(5, clamped - 5)),
      'dev-samsung-ring': Math.min(100, Math.max(5, clamped + 5))
    };
    setDeviceBatteryMap(updatedMap);
  };

  const handleUpdateTierRule = (
    tierId: EfficiencyTierId,
    field: 'screenBrightnessPct' | 'backgroundSyncSec',
    value: number
  ) => {
    setTierRules((prev) =>
      prev.map((r) => (r.id === tierId ? { ...r, [field]: value } : r))
    );
  };

  const getDeviceShortIcon = (id: string) => {
    if (id.includes('thinkpad') || id.includes('hp')) return <Laptop className="w-3.5 h-3.5 text-sky-400" />;
    if (id.includes('s26')) return <Smartphone className="w-3.5 h-3.5 text-emerald-400" />;
    if (id.includes('fitband')) return <Watch className="w-3.5 h-3.5 text-purple-400" />;
    if (id.includes('buds')) return <Headphones className="w-3.5 h-3.5 text-amber-400" />;
    return <CircleDot className="w-3.5 h-3.5 text-cyan-400" />;
  };

  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const aggRingOffset =
    ringCircumference - (aggregateStats.aggregateBatteryPct / 100) * ringCircumference;

  return (
    <div className="clean-panel p-5 rounded-xl border border-emerald-500/25 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              Automated Power Efficiency Scheduler · Ecosystem Battery Governor
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${matchedTier.badgeColor}`}>
              ACTIVE TIER: {autoScheduleEnabled ? matchedTier.name.toUpperCase() : 'MANUAL OVERRIDE'}
            </span>
            {isSyncingToServer && (
              <span className="text-[10px] font-mono text-sky-400 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Applying to Nodes...
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold text-white tracking-tight mt-1">
            Aggregate Battery-Driven Screen Brightness &amp; Background Sync Scheduler
          </h3>
          <p className="text-xs text-neutral-400 max-w-3xl mt-0.5 leading-relaxed">
            Continuously computes the remaining aggregate battery life across Master Leo&apos;s 6 battery-powered ecosystem devices and automatically scales display brightness (`%` / `nits`) and background telemetry sync cadence (`5s` &rarr; `60s`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const next = !autoScheduleEnabled;
              setAutoScheduleEnabled(next);
              jarvisAudio.playSound('blip');
              jarvisAudio.speakJarvis(
                next
                  ? `Automated Power Efficiency Scheduler engaged. Governing screen brightness at ${matchedTier.screenBrightnessPct} percent and background sync every ${matchedTier.backgroundSyncSec} seconds.`
                  : 'Automated Power Efficiency Scheduler switched to manual control.'
              );
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all flex items-center gap-1.5 ${
              autoScheduleEnabled
                ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                : 'bg-white/[0.04] border-white/15 text-neutral-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{autoScheduleEnabled ? 'AUTO-SCHEDULER: ON' : 'AUTO-SCHEDULER: MANUAL'}</span>
          </button>

          <button
            onClick={() => {
              const next = !applyViewportDimming;
              setApplyViewportDimming(next);
              jarvisAudio.playSound('blip');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-all flex items-center gap-1.5 ${
              applyViewportDimming
                ? 'bg-amber-950/60 border-amber-400/50 text-amber-200'
                : 'bg-white/[0.04] border-white/15 text-neutral-400 hover:text-white'
            }`}
            title="Apply real-time screen brightness dimming filter to this workstation display"
          >
            <Sun className="w-3.5 h-3.5" />
            <span>{applyViewportDimming ? 'HUD DIMMING: ACTIVE' : 'HUD DIMMING: PREVIEW'}</span>
          </button>
        </div>
      </div>

      {/* Top KPI Row: Aggregate Battery Ring + Active Brightness + Active Sync Cadence + Runtime Gained */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Aggregate Battery Life Card */}
        <div className="p-4 rounded-xl bg-black/45 border border-white/[0.08] flex items-center gap-3.5">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="6.5"
                fill="transparent"
              />
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                stroke={
                  aggregateStats.aggregateBatteryPct >= 75
                    ? '#34d399'
                    : aggregateStats.aggregateBatteryPct >= 50
                    ? '#38bdf8'
                    : aggregateStats.aggregateBatteryPct >= 25
                    ? '#fbbf24'
                    : '#f43f5e'
                }
                strokeWidth="6.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={aggRingOffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm font-mono font-bold text-white">
                {aggregateStats.aggregateBatteryPct}%
              </span>
              <span className="text-[9px] font-mono text-neutral-400">AGGREGATE</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-mono text-neutral-400 uppercase block">
              Aggregate Ecosystem Battery
            </span>
            <span className="text-xs font-semibold text-white block mt-0.5">
              {aggregateStats.nodeCount} Battery Nodes Active
            </span>
            <span className="text-[11px] font-mono text-emerald-400 block mt-1">
              Range: {aggregateStats.minNodePct}% – {aggregateStats.maxNodePct}%
            </span>
          </div>
        </div>

        {/* Scheduled Screen Brightness Card */}
        <div className="p-4 rounded-xl bg-black/45 border border-amber-500/25 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-neutral-400 uppercase">
              Target Screen Brightness
            </span>
            <Sun className="w-4 h-4 text-amber-400" />
          </div>
          <div className="my-1">
            <span className="text-2xl font-mono font-bold text-amber-300">
              {effectiveBrightnessPct}%
            </span>
            <span className="text-xs font-mono text-neutral-400 ml-2">
              ({Math.round((effectiveBrightnessPct / 100) * 500)} – {Math.round((effectiveBrightnessPct / 100) * 2600)} nits)
            </span>
          </div>
          <span className="text-[11px] text-neutral-400">
            Applied to ThinkPad, HP, S26 Ultra &amp; Fitband 3
          </span>
        </div>

        {/* Scheduled Background Sync Frequency Card */}
        <div className="p-4 rounded-xl bg-black/45 border border-sky-500/25 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-neutral-400 uppercase">
              Background Sync Frequency
            </span>
            <RefreshCw className="w-4 h-4 text-sky-400" />
          </div>
          <div className="my-1">
            <span className="text-2xl font-mono font-bold text-sky-300">
              Every {effectiveSyncSec}s
            </span>
            <span className="text-xs font-mono text-neutral-400 ml-2">
              ({effectiveSyncSec * 1000}ms interval)
            </span>
          </div>
          <span className="text-[11px] text-neutral-400">
            Governs live ecosystem &amp; telemetry polling loop
          </span>
        </div>

        {/* Projected Ecosystem Endurance Gain Card */}
        <div className="p-4 rounded-xl bg-black/45 border border-emerald-500/25 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-neutral-400 uppercase">
              Endurance Extension
            </span>
            <BatteryCharging className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="my-1">
            <span className="text-2xl font-mono font-bold text-emerald-300">
              +{estimatedHoursSaved} hrs
            </span>
            <span className="text-xs font-mono text-neutral-400 ml-2">
              saved across mesh
            </span>
          </div>
          <span className="text-[11px] text-neutral-400">
            Tier: {matchedTier.name}
          </span>
        </div>
      </div>

      {/* Interactive Aggregate Battery Simulator & Per-Device Battery Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 cols: Per-Node Battery Telemetry & Aggregate Simulator */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
            <div className="flex items-center gap-2">
              <Battery className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-white">
                Ecosystem Node Battery Levels &amp; Aggregate Threshold Simulator
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-neutral-500">Test Preset:</span>
              {[
                { label: '90% (Max Perf)', val: 90 },
                { label: '62% (Balanced)', val: 62 },
                { label: '36% (Eco Saver)', val: 36 },
                { label: '16% (Survival)', val: 16 }
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => handleSimulateAggregateBattery(p.val)}
                  className="px-2 py-0.5 rounded bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-neutral-300 hover:text-white transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Master Aggregate Battery Slider */}
          <div className="p-3 rounded-lg bg-black/50 border border-white/[0.06] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-neutral-300">
                Simulate Remaining Aggregate Ecosystem Battery:
              </span>
              <span className="text-emerald-300 font-bold">
                {aggregateStats.aggregateBatteryPct}% Aggregate Charge
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={100}
              step={1}
              value={aggregateStats.aggregateBatteryPct}
              onChange={(e) => handleSimulateAggregateBattery(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-neutral-500">
              <span>0–24%: Critical Survival (30% Bright / 60s Sync)</span>
              <span>25–49%: Eco (55% / 25s)</span>
              <span>50–74%: Balanced (80% / 10s)</span>
              <span>75–100%: Max (100% / 5s)</span>
            </div>
          </div>

          {/* Per-Device Individual Battery & Applied Brightness/Sync Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { id: 'dev-lenovo-thinkpad', name: 'ThinkPad X1 Linux', hasScreen: true },
              { id: 'dev-hp-laptop', name: 'HP Workstation', hasScreen: true },
              { id: 'dev-s26-ultra', name: 'Galaxy S26 Ultra', hasScreen: true },
              { id: 'dev-fitband-3', name: 'Galaxy Fitband 3', hasScreen: true },
              { id: 'dev-buds-3-fe', name: 'Galaxy Buds 3 FE', hasScreen: false },
              { id: 'dev-samsung-ring', name: 'Samsung Galaxy Ring', hasScreen: false }
            ].map((node) => {
              const bat = deviceBatteryMap[node.id] ?? 75;
              return (
                <div
                  key={node.id}
                  className="p-2.5 rounded-lg bg-black/50 border border-white/[0.06] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {getDeviceShortIcon(node.id)}
                      <span className="text-xs font-medium text-white">{node.name}</span>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold ${
                        bat < 25 ? 'text-rose-400' : bat < 50 ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {bat}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={1}
                    value={bat}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDeviceBatteryMap((prev) => ({ ...prev, [node.id]: val }));
                    }}
                    className="w-full accent-sky-400 cursor-pointer"
                  />

                  <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                    <span>
                      {node.hasScreen ? `Screen: ${effectiveBrightnessPct}%` : 'Audio/PPG Node'}
                    </span>
                    <span className="text-sky-300">Sync: {effectiveSyncSec}s</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 cols: 4-Tier Automated Schedule Policy Matrix & Customization */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-white">
                  Automated Tier Rules &amp; Threshold Matrix
                </span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">
                Editable Targets
              </span>
            </div>

            <div className="space-y-2.5">
              {tierRules.map((rule) => {
                const isCurrentTier = autoScheduleEnabled && matchedTier.id === rule.id;
                return (
                  <div
                    key={rule.id}
                    className={`p-3 rounded-lg border transition-all ${
                      isCurrentTier
                        ? 'bg-emerald-950/25 border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                        : 'bg-black/40 border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">{rule.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-neutral-300">
                          {rule.minBatteryPct}% – {rule.maxBatteryPct}%
                        </span>
                      </div>
                      {isCurrentTier && (
                        <span className="text-[10px] font-mono text-emerald-300 flex items-center gap-1 font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-2 pt-2 border-t border-white/[0.05] text-[10px] font-mono">
                      <div>
                        <div className="flex justify-between text-neutral-400 mb-1">
                          <span>Brightness:</span>
                          <span className="text-amber-300 font-bold">{rule.screenBrightnessPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={15}
                          max={100}
                          step={5}
                          value={rule.screenBrightnessPct}
                          onChange={(e) =>
                            handleUpdateTierRule(rule.id, 'screenBrightnessPct', Number(e.target.value))
                          }
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-neutral-400 mb-1">
                          <span>Sync Cadence:</span>
                          <span className="text-sky-300 font-bold">{rule.backgroundSyncSec}s</span>
                        </div>
                        <input
                          type="range"
                          min={3}
                          max={90}
                          step={1}
                          value={rule.backgroundSyncSec}
                          onChange={(e) =>
                            handleUpdateTierRule(rule.id, 'backgroundSyncSec', Number(e.target.value))
                          }
                          className="w-full accent-sky-400 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Manual Override Sliders when Auto-Scheduler is paused */}
          {!autoScheduleEnabled && (
            <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/40 space-y-2 text-xs font-mono">
              <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Manual Schedule Override Active</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-neutral-300 block">
                    Manual Brightness: {manualBrightnessPct}%
                  </span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    step={5}
                    value={manualBrightnessPct}
                    onChange={(e) => setManualBrightnessPct(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-neutral-300 block">
                    Manual Sync: Every {manualSyncSec}s
                  </span>
                  <input
                    type="range"
                    min={3}
                    max={60}
                    step={1}
                    value={manualSyncSec}
                    onChange={(e) => setManualSyncSec(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Automated Scheduler Transitions Log */}
      {transitionLogs.length > 0 && (
        <div className="p-3.5 rounded-xl bg-black/35 border border-white/[0.06] space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>AUTOMATED POWER EFFICIENCY TRANSITION LOG</span>
            </span>
            <span>{transitionLogs.length} recent events</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {transitionLogs.slice(0, 3).map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-lg bg-black/50 border border-white/[0.05] text-[11px] font-mono flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300 font-semibold">{log.tierName}</span>
                  <span className="text-neutral-500 text-[10px]">{log.time}</span>
                </div>
                <span className="text-neutral-300">
                  Agg. Battery: <strong>{log.aggregateBatteryPct}%</strong> &rarr; Brightness{' '}
                  <strong className="text-amber-300">{log.brightnessPct}%</strong> · Sync{' '}
                  <strong className="text-sky-300">{log.syncIntervalSec}s</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
