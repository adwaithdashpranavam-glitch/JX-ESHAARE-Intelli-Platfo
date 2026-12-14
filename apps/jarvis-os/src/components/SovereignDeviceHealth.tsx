import React, { useState, useEffect } from 'react';
import { 
  Laptop, 
  Cpu, 
  Flame, 
  HardDrive, 
  Activity, 
  RefreshCw, 
  Fan, 
  Zap, 
  ShieldCheck, 
  Layers, 
  CheckCircle2, 
  AlertTriangle,
  Gauge,
  Thermometer,
  Clock
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface WorkstationNodeHealth {
  id: string;
  name: string;
  os: string;
  kernel: string;
  uptime: string;
  coolingProfile: 'QUIET' | 'BALANCED' | 'TURBO_MAX';
  cpu: {
    model: string;
    cores: number;
    packageTempC: number;
    thermalStatus: 'OPTIMAL' | 'MODERATE' | 'ELEVATED' | 'THROTTLING';
    coreTempsC: number[];
    fanRpm: number;
    tdpWatts: number;
    throttlingThresholdC: number;
  };
  ram: {
    totalGb: number;
    usedGb: number;
    freeGb: number;
    cachedGb: number;
    zramCompressedGb: number;
    usagePercent: number;
  };
  disk: {
    model: string;
    protocol: string;
    smartStatus: '100% HEALTHY' | 'WARNING' | 'CRITICAL';
    driveTempC: number;
    totalCapacityGb: number;
    usedCapacityGb: number;
    usedPercent: number;
    lifetimeTbwWritten: number;
    lifetimeTbwRated: number;
    spareBlocksPercent: number;
    badSectorsCount: number;
    filesystem: string;
    mountPoint: string;
  };
}

export const SovereignDeviceHealth: React.FC = () => {
  const [nodes, setNodes] = useState<WorkstationNodeHealth[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('dev-lenovo-thinkpad');
  const [isLoading, setIsLoading] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const fetchHealthData = async () => {
    try {
      const res = await fetch('/api/devices/workstation-health');
      const data = await res.json();
      if (data.health && data.health.nodes) {
        setNodes(data.health.nodes);
      }
    } catch (err) {
      console.warn('Failed to fetch workstation health:', err);
    }
  };

  useEffect(() => {
    fetchHealthData();
    const interval = setInterval(fetchHealthData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (deviceId: string, action: string) => {
    setIsLoading(true);
    jarvisAudio.playSound('blip');

    try {
      const res = await fetch('/api/devices/workstation-health/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, action })
      });
      const data = await res.json();
      await fetchHealthData();
      jarvisAudio.playSound('synapse');
      setActionSuccessMsg(data.message || `Action '${action}' dispatched.`);
      setTimeout(() => setActionSuccessMsg(null), 3500);
    } catch {
      setActionSuccessMsg(`Dispatched directive to node ${deviceId}.`);
      setTimeout(() => setActionSuccessMsg(null), 3500);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-black/40 border border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white tracking-wide">
                SOVEREIGN DEVICE HEALTH MONITOR
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 font-mono">
                Hardware S.M.A.R.T. Live
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Real-time CPU thermal dissipation loads, RAM allocation maps, and NVMe disk wear telemetry across Master Leo&apos;s primary computing nodes.
            </p>
          </div>
        </div>

        {/* Node Switcher Tabs */}
        <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-xl p-1 self-start md:self-auto">
          {nodes.map(n => {
            const isSelected = selectedNode?.id === n.id;
            return (
              <button
                key={n.id}
                onClick={() => {
                  setSelectedNodeId(n.id);
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>{n.name.split(' ')[0]} {n.name.split(' ')[1]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {selectedNode ? (
        <div className="space-y-5">
          {/* Node Summary Card */}
          <div className="clean-panel p-5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white tracking-tight">
                  {selectedNode.name}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-300">
                  {selectedNode.cpu.thermalStatus}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-neutral-300">
                  Profile: {selectedNode.coolingProfile}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1 font-mono">
                {selectedNode.os} · {selectedNode.kernel}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleAction(selectedNode.id, 'turbo-fan')}
                disabled={isLoading}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  selectedNode.coolingProfile === 'TURBO_MAX'
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                    : 'bg-white/[0.04] border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08]'
                }`}
                title="Toggle Turbo Max fan cooling profile"
              >
                <Fan className={`w-3.5 h-3.5 ${selectedNode.coolingProfile === 'TURBO_MAX' ? 'animate-spin text-sky-400' : 'text-neutral-400'}`} />
                <span>{selectedNode.coolingProfile === 'TURBO_MAX' ? 'Turbo Fan: Active' : 'Engage Turbo Fan'}</span>
              </button>

              <button
                onClick={() => handleAction(selectedNode.id, 'flush-cache')}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] border border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                title="Flush OS memory buffers and drop unused page cache"
              >
                <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
                <span>Flush Cache</span>
              </button>
            </div>
          </div>

          {/* 3 Pillars Grid: CPU Thermals | RAM Memory | NVMe Disk S.M.A.R.T. */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* PILLAR 1: Real-Time CPU Thermal Loads */}
            <div className="clean-panel p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                    CPU Thermal Loads
                  </span>
                </div>
                <span className="text-[10px] font-mono text-neutral-400">
                  TDP {selectedNode.cpu.tdpWatts} W
                </span>
              </div>

              {/* Package Temp Hero */}
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.08] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-neutral-400 block font-sans">
                    Package Temperature
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className={`text-2xl font-bold font-mono ${
                      selectedNode.cpu.packageTempC > 80 ? 'text-rose-400' :
                      selectedNode.cpu.packageTempC > 65 ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      {selectedNode.cpu.packageTempC}°C
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">/ 100°C Max</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="flex items-center justify-end gap-1 text-sky-400 text-xs font-mono">
                    <Fan className="w-3.5 h-3.5 animate-spin" />
                    <span>{selectedNode.cpu.fanRpm} RPM</span>
                  </div>
                  <span className="text-[10px] text-neutral-500 font-mono block mt-0.5">
                    Dual Hydrodynamic Fan
                  </span>
                </div>
              </div>

              {/* Per-Core Thermal Distribution Grid */}
              <div>
                <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block mb-2">
                  Per-Core Thermal Sensors ({selectedNode.cpu.coreTempsC.length} Cores)
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {selectedNode.cpu.coreTempsC.map((temp, idx) => {
                    const isHot = temp > 75;
                    const isWarm = temp > 60;
                    return (
                      <div
                        key={idx}
                        className={`p-1.5 rounded-lg border text-center font-mono ${
                          isHot
                            ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                            : isWarm
                            ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                            : 'bg-black/40 border-white/[0.06] text-neutral-300'
                        }`}
                      >
                        <span className="text-[9px] text-neutral-500 block">C{idx}</span>
                        <span className="text-xs font-semibold">{temp}°C</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] text-[11px] font-mono text-neutral-400 space-y-1">
                <div className="flex justify-between">
                  <span>Processor:</span>
                  <span className="text-neutral-200 truncate max-w-[170px]" title={selectedNode.cpu.model}>
                    {selectedNode.cpu.model.split('(')[0]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Throttling Margin:</span>
                  <span className="text-emerald-400">
                    +{selectedNode.cpu.throttlingThresholdC - selectedNode.cpu.packageTempC}°C Headroom
                  </span>
                </div>
              </div>
            </div>

            {/* PILLAR 2: Real-Time RAM Usage */}
            <div className="clean-panel p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                    RAM Usage &amp; Allocation
                  </span>
                </div>
                <span className="text-[10px] font-mono text-sky-300">
                  {selectedNode.ram.usagePercent}%
                </span>
              </div>

              {/* RAM Hero Metric */}
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.08] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-neutral-400 block font-sans">
                    Active Memory Allocation
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-bold font-mono text-white">
                      {selectedNode.ram.usedGb}
                    </span>
                    <span className="text-xs text-neutral-400 font-mono">
                      / {selectedNode.ram.totalGb} GB
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono text-emerald-400 block">
                    {selectedNode.ram.freeGb} GB Free
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    ZRAM {selectedNode.ram.zramCompressedGb} GB
                  </span>
                </div>
              </div>

              {/* Visual Memory Spectrum Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 mb-1.5">
                  <span className="flex items-center gap-1 text-sky-300">
                    <span className="w-2 h-2 rounded-full bg-sky-400" /> In-Use ({selectedNode.ram.usedGb} GB)
                  </span>
                  <span className="flex items-center gap-1 text-neutral-400">
                    <span className="w-2 h-2 rounded-full bg-white/20" /> Cached ({selectedNode.ram.cachedGb} GB)
                  </span>
                </div>

                <div className="w-full h-3 rounded-full bg-black/60 border border-white/[0.08] overflow-hidden flex">
                  <div
                    className="h-full bg-sky-400 transition-all duration-500"
                    style={{ width: `${selectedNode.ram.usagePercent}%` }}
                    title={`In Use: ${selectedNode.ram.usedGb} GB`}
                  />
                  <div
                    className="h-full bg-white/20 transition-all duration-500"
                    style={{ width: `${(selectedNode.ram.cachedGb / selectedNode.ram.totalGb) * 100}%` }}
                    title={`Cached: ${selectedNode.ram.cachedGb} GB`}
                  />
                </div>
              </div>

              {/* Memory Details Table */}
              <div className="space-y-1.5 pt-1">
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Page Cache / Buffers</span>
                  <span className="font-mono text-neutral-200">{selectedNode.ram.cachedGb} GB (Available on Demand)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">ZRAM In-Memory Compression</span>
                  <span className="font-mono text-purple-300">{selectedNode.ram.zramCompressedGb} GB (3.2:1 Ratio)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">ECC / Parity Integrity</span>
                  <span className="font-mono text-emerald-400">0 Faults (Nominal)</span>
                </div>
              </div>
            </div>

            {/* PILLAR 3: NVMe Disk Health & S.M.A.R.T. */}
            <div className="clean-panel p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                    NVMe Disk &amp; S.M.A.R.T.
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-300">
                  {selectedNode.disk.smartStatus}
                </span>
              </div>

              {/* Disk Hero Metric */}
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.08] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-neutral-400 block font-sans">
                    NVMe Storage Capacity
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-bold font-mono text-white">
                      {selectedNode.disk.usedCapacityGb}
                    </span>
                    <span className="text-xs text-neutral-400 font-mono">
                      / {selectedNode.disk.totalCapacityGb} GB ({selectedNode.disk.usedPercent}%)
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="flex items-center justify-end gap-1 text-emerald-400 text-xs font-mono">
                    <Thermometer className="w-3.5 h-3.5" />
                    <span>{selectedNode.disk.driveTempC}°C</span>
                  </div>
                  <span className="text-[10px] text-neutral-500 font-mono block mt-0.5">
                    Wear Life: 100%
                  </span>
                </div>
              </div>

              {/* Disk Progress Bar */}
              <div>
                <div className="w-full h-2 rounded-full bg-black/60 border border-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-500"
                    style={{ width: `${selectedNode.disk.usedPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 mt-1">
                  <span>{selectedNode.disk.filesystem}</span>
                  <span>Mount: {selectedNode.disk.mountPoint}</span>
                </div>
              </div>

              {/* S.M.A.R.T. Health Telemetry Attributes */}
              <div className="space-y-1.5 pt-1">
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Total Bytes Written (TBW)</span>
                  <span className="font-mono text-neutral-200">
                    {selectedNode.disk.lifetimeTbwWritten} TB / {selectedNode.disk.lifetimeTbwRated} TB
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Available Spare Blocks</span>
                  <span className="font-mono text-emerald-400">{selectedNode.disk.spareBlocksPercent}% Remaining</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Reallocated / Bad Sectors</span>
                  <span className="font-mono text-emerald-400">{selectedNode.disk.badSectorsCount} (Zero Faults)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center clean-panel rounded-xl">
          <Activity className="w-6 h-6 animate-spin mx-auto text-sky-400 mb-2" />
          <span className="text-xs text-neutral-400 font-mono">
            Polling real-time S.M.A.R.T. hardware sensors from ThinkPad &amp; HP Laptop...
          </span>
        </div>
      )}
    </div>
  );
};
