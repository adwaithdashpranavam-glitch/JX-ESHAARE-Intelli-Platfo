import React, { useState } from 'react';
import { 
  Laptop, 
  Smartphone, 
  Watch, 
  Headphones, 
  Server, 
  Radio, 
  Battery, 
  BatteryCharging, 
  Wifi, 
  Activity, 
  RefreshCw, 
  Zap, 
  Cpu, 
  CircleDot,
  CheckCircle2,
  Gauge,
  Network,
  Key,
  ShieldCheck,
  Moon,
  Fingerprint,
  Radar
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { SovereignDeviceHealth } from './SovereignDeviceHealth';
import { QuantumSecurityPanel } from './QuantumSecurityPanel';
import { BiometricAuditDashboard } from './BiometricAuditDashboard';
import { QuantumBreachRadar } from './QuantumBreachRadar';
import { RealTimePowerManagementView } from './RealTimePowerManagementView';
import { PowerEfficiencyScheduler, PowerEfficiencyState } from './PowerEfficiencyScheduler';

export interface DeviceNode {
  id: string;
  name: string;
  type: 'wearable' | 'audio' | 'mobile' | 'computer' | 'ring' | 'server';
  model: string;
  os: string;
  status: 'online' | 'mesh-sync' | 'satellite-only' | 'standby';
  battery: number;
  batteryCharging: boolean;
  connectionType: '5G' | 'Wi-Fi 7' | 'Satellite NTN' | 'BLE 5.4' | 'Direct Fiber';
  ipAddress: string;
  latencyMs: number;
  signalStrength: number;
  metrics: Record<string, string | number>;
  lastHeartbeat: string;
  satelliteRelayCapable: boolean;
}

interface DeviceEcosystemHubProps {
  devices: DeviceNode[];
  onTriggerDeviceAction: (id: string, action: string) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onPowerScheduleChange?: (state: PowerEfficiencyState) => void;
  onDevicesUpdated?: (devices: DeviceNode[]) => void;
}

export const DeviceEcosystemHub: React.FC<DeviceEcosystemHubProps> = ({
  devices,
  onTriggerDeviceAction,
  onRefreshAll,
  onPowerScheduleChange,
  onDevicesUpdated
}) => {
  const [selectedDevice, setSelectedDevice] = useState<DeviceNode | null>(devices[0] || null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [ecosystemView, setEcosystemView] = useState<'topology' | 'health' | 'quantum' | 'power' | 'biometrics' | 'radar'>('topology');

  React.useEffect(() => {
    if (devices.length > 0) {
      setSelectedDevice(prev => (prev ? devices.find(d => d.id === prev.id) || devices[0] : devices[0]));
    }
  }, [devices]);

  const getDeviceIcon = (type: DeviceNode['type']) => {
    switch (type) {
      case 'server':
        return <Server className="w-4 h-4 text-neutral-300" />;
      case 'mobile':
        return <Smartphone className="w-4 h-4 text-sky-400" />;
      case 'wearable':
        return <Watch className="w-4 h-4 text-emerald-400" />;
      case 'audio':
        return <Headphones className="w-4 h-4 text-indigo-400" />;
      case 'ring':
        return <CircleDot className="w-4 h-4 text-amber-400" />;
      case 'computer':
        return <Laptop className="w-4 h-4 text-neutral-300" />;
      default:
        return <Cpu className="w-4 h-4 text-neutral-400" />;
    }
  };

  const handleAction = async (id: string, action: string) => {
    jarvisAudio.playSound('blip');
    await onTriggerDeviceAction(id, action);
    setActionSuccessMsg(`Command '${action}' executed across device mesh.`);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    jarvisAudio.playSound('beep');
    await onRefreshAll();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handlePairRealBluetoothDevice = async (deviceNode: DeviceNode) => {
    const navAny = typeof navigator !== 'undefined' ? (navigator as any) : null;
    if (!navAny?.bluetooth) {
      setActionSuccessMsg('WebBluetooth API is not supported in this browser context.');
      setTimeout(() => setActionSuccessMsg(null), 4000);
      return;
    }
    try {
      const bleDevice = await navAny.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 0x180f]
      });
      const server = await bleDevice.gatt?.connect();
      let realBattery = 0;
      if (server) {
        try {
          const service = await server.getPrimaryService('battery_service');
          const characteristic = await service.getCharacteristic('battery_level');
          const value = await characteristic.readValue();
          realBattery = value.getUint8(0);
        } catch {
          realBattery = 0;
        }
      }
      await fetch('/api/devices/client-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: deviceNode.id,
          updates: {
            status: 'online',
            battery: realBattery,
            lastHeartbeat: 'BLE GATT Paired',
            metrics: {
              ...deviceNode.metrics,
              'BLE Hardware Name': bleDevice.name || 'Paired BLE Peripheral',
              'Battery Level': `${realBattery}% (GATT 0x180F)`
            }
          }
        })
      });
      await onRefreshAll();
      setActionSuccessMsg(`Paired ${bleDevice.name || deviceNode.name} — Real GATT Battery: ${realBattery}%`);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } catch (err: any) {
      setActionSuccessMsg(`BLE pairing cancelled or unavailable: ${err?.message || 'No device selected'}`);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Ecosystem Hero Section */}
      <div className="clean-panel p-6 rounded-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wide">
                Unified Ecosystem OS
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-xs text-neutral-400">
                7 Nodes Synchronized · 1 Central Server
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight mt-1">
              Leo&apos;s Multi-Device Ecosystem
            </h2>
            <p className="text-xs text-neutral-400 max-w-2xl mt-1 leading-relaxed">
              All endpoints (Samsung Galaxy S26 Ultra, Fitband 3, Buds 3 FE, Galaxy Ring, Lenovo ThinkPad Linux, and HP Laptop) operate harmoniously under the Central Sovereign Server, with automatic satellite routing when landline broadband is severed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher Pills */}
            <div className="flex flex-wrap items-center bg-white/[0.04] border border-white/[0.08] rounded-lg p-0.5 gap-0.5">
              <button
                onClick={() => {
                  setEcosystemView('topology');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'topology'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>Topology</span>
              </button>

              <button
                onClick={() => {
                  setEcosystemView('health');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'health'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>Health</span>
              </button>

              <button
                onClick={() => {
                  setEcosystemView('quantum');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'quantum'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Quantum &amp; Kill Switch</span>
              </button>

              <button
                onClick={() => {
                  setEcosystemView('power');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'power'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>Power Management</span>
              </button>

              <button
                onClick={() => {
                  setEcosystemView('biometrics');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'biometrics'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/30 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Fingerprint className="w-3.5 h-3.5" />
                <span>Biometrics</span>
              </button>

              <button
                onClick={() => {
                  setEcosystemView('radar');
                  jarvisAudio.playSound('blip');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  ecosystemView === 'radar'
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Radar className="w-3.5 h-3.5 text-rose-400" />
                <span>Breach Radar</span>
              </button>
            </div>

            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-neutral-200 text-xs font-medium hover:bg-white/[0.08] hover:border-white/20 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Sync Telemetry</span>
            </button>
          </div>
        </div>

        {ecosystemView === 'health' ? (
          <div className="mt-5">
            <SovereignDeviceHealth />
          </div>
        ) : ecosystemView === 'quantum' ? (
          <div className="mt-5">
            <QuantumSecurityPanel />
          </div>
        ) : ecosystemView === 'power' ? (
          <div className="mt-5 space-y-6">
            <PowerEfficiencyScheduler
              devices={devices}
              onScheduleChange={onPowerScheduleChange}
              onDevicesUpdated={onDevicesUpdated}
            />
            <RealTimePowerManagementView
              devices={devices}
              onTriggerDeviceAction={onTriggerDeviceAction}
              onRefreshEcosystem={onRefreshAll}
            />
          </div>
        ) : ecosystemView === 'biometrics' ? (
          <div className="mt-5">
            <BiometricAuditDashboard />
          </div>
        ) : ecosystemView === 'radar' ? (
          <div className="mt-5">
            <QuantumBreachRadar devices={devices} />
          </div>
        ) : (
          <>
            <div className="mt-5">
              <PowerEfficiencyScheduler
                devices={devices}
                onScheduleChange={onPowerScheduleChange}
                onDevicesUpdated={onDevicesUpdated}
              />
            </div>

            {/* Central Server & Satellite Relay Architecture Grid */}
            <div className="mt-5 p-4 rounded-xl bg-black/40 border border-white/[0.06]">
              <div className="flex items-center justify-between text-xs text-neutral-400 mb-3">
                <span className="font-medium text-neutral-300">Sovereign Routing Topology</span>
                <span className="flex items-center gap-1.5 text-emerald-400 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  Direct LEO Uplink Locked
                </span>
              </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {devices.map(dev => {
              const isSelected = selectedDevice?.id === dev.id;
              return (
                <div
                  key={dev.id}
                  onClick={() => {
                    setSelectedDevice(dev);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`p-3 rounded-lg border transition-all cursor-pointer flex flex-col items-center text-center ${
                    isSelected
                      ? 'bg-white/[0.08] border-white/30 text-white'
                      : 'bg-white/[0.02] border-white/[0.06] hover:border-white/15 hover:bg-white/[0.04] text-neutral-400'
                  }`}
                >
                  <div className="p-2 rounded-md bg-white/[0.04] border border-white/[0.08] mb-2">
                    {getDeviceIcon(dev.type)}
                  </div>
                  <span className="text-xs font-medium text-white truncate w-full">
                    {dev.name.replace('Samsung Galaxy ', '').replace('Samsung ', '')}
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono mt-0.5">
                    {dev.connectionType}
                  </span>
                  <div className="flex items-center gap-1 mt-2 text-[10px] text-neutral-500 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>{dev.latencyMs}ms</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
          </>
        )}

        {actionSuccessMsg && (
          <div className="mt-3 p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}
      </div>

      {/* Deep Inspection Panel for Selected Device */}
      {ecosystemView === 'topology' && selectedDevice && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Device Identity & Telemetry */}
          <div className="clean-panel p-5 rounded-xl lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10">
                  {getDeviceIcon(selectedDevice.type)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    {selectedDevice.name}
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-neutral-300 border border-white/[0.08]">
                      {selectedDevice.status.toUpperCase()}
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {selectedDevice.model} · OS: {selectedDevice.os}
                  </p>
                </div>
              </div>

              {/* Battery indicator */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs font-mono">
                {selectedDevice.batteryCharging ? (
                  <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Battery className="w-3.5 h-3.5 text-neutral-400" />
                )}
                <span className="text-neutral-200">
                  {selectedDevice.lastHeartbeat === 'Unpaired'
                    ? '0% (Unpaired)'
                    : `${selectedDevice.battery}%`}
                </span>
              </div>
            </div>

            {/* Metrics Grid */}
            <div>
              <h4 className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider mb-2">
                Live Sensor & Operating Metrics
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {Object.entries(selectedDevice.metrics).map(([key, val]) => (
                  <div key={key} className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                    <span className="text-[11px] text-neutral-400 block">{key}</span>
                    <span className="text-xs font-medium text-white mt-0.5 block truncate">
                      {String(val)}
                    </span>
                  </div>
                ))}
                <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                  <span className="text-[11px] text-neutral-400 block">Mesh IP Address</span>
                  <span className="text-xs font-mono text-neutral-200 mt-0.5 block">
                    {selectedDevice.ipAddress}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                  <span className="text-[11px] text-neutral-400 block">Satellite NTN Capability</span>
                  <span className={`text-xs font-medium mt-0.5 block ${selectedDevice.satelliteRelayCapable ? 'text-emerald-400' : 'text-neutral-400'}`}>
                    {selectedDevice.satelliteRelayCapable ? 'Direct Relay Active' : 'Relayed via Mesh Gateway'}
                  </span>
                </div>
              </div>
            </div>

            {/* Wearable / Computer Special Features */}
            {selectedDevice.id === 'dev-fitband-3' && (
              <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.08]">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 mb-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Galaxy Fitband 3 Biometric Telemetry Engine</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Continuously synchronizes Master Leo&apos;s cardiac intervals, vascular elasticity, and galvanic stress index into Jarvis&apos;s neural cognitive predictor. Stress index of 22 indicates deep analytical flow.
                </p>
              </div>
            )}

            {selectedDevice.id === 'dev-samsung-ring' && (
              <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.08]">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-400 mb-1">
                  <CircleDot className="w-3.5 h-3.5" />
                  <span>Samsung Ring Micro-Gesture &amp; PPG Token</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Fitted to right index finger. Double-pinch micro-gesture serves as Master Leo&apos;s physical biometric token to instantaneously authorize queued actions in the Jarvis Authorization Queue without touching any screen.
                </p>
              </div>
            )}

            {selectedDevice.id === 'dev-buds-3-fe' && (
              <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.08]">
                <div className="flex items-center gap-2 text-xs font-medium text-indigo-400 mb-1">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Acoustic Canal &amp; Audio Conduit</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Lossless 96kHz spatial streaming directly into Master Leo&apos;s ear canal. Adaptive noise shield filters ambient sound while internal bone-conduction microphone captures sub-vocal whispers.
                </p>
              </div>
            )}

            {selectedDevice.id === 'dev-s26-ultra' && (
              <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.08]">
                <div className="flex items-center gap-2 text-xs font-medium text-sky-400 mb-1">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Direct Satellite Transceiver Gateway</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Equipped with 3GPP Rel-18 Non-Terrestrial Network hardware. When terrestrial 5G/Wi-Fi drops, the S26 Ultra acts as the primary orbital bridge, relaying all packets from wearables and laptops directly into the Starlink constellation.
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Remote Control Actions */}
          <div className="clean-panel p-5 rounded-xl space-y-4">
            <div>
              <h4 className="text-xs font-medium text-white flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-neutral-400" />
                <span>Sovereign Remote Controls</span>
              </h4>
              <p className="text-xs text-neutral-400 mt-1">
                Execute low-level commands from Central Server to {selectedDevice.name}.
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleAction(selectedDevice.id, 'ping')}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.04] text-left transition-colors"
              >
                <div>
                  <span className="text-xs font-medium text-white block">
                    Ping Sub-millisecond Heartbeat
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Measure round-trip packet latency
                  </span>
                </div>
                <Wifi className="w-4 h-4 text-neutral-400" />
              </button>

              <button
                onClick={() => handleAction(selectedDevice.id, 'toggle-satellite')}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.04] text-left transition-colors"
              >
                <div>
                  <span className="text-xs font-medium text-white block">
                    Toggle Satellite Only Mode
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Force direct orbital tunnel
                  </span>
                </div>
                <Radio className="w-4 h-4 text-neutral-400" />
              </button>

              <button
                onClick={() => handleAction(selectedDevice.id, 'run-diagnostics')}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.04] text-left transition-colors"
              >
                <div>
                  <span className="text-xs font-medium text-white block">
                    Execute Deep Diagnostics
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Inspect memory buffers, thermals, NPU
                  </span>
                </div>
                <Activity className="w-4 h-4 text-neutral-400" />
              </button>

              {(selectedDevice.type === 'ring' ||
                selectedDevice.type === 'wearable' ||
                selectedDevice.type === 'audio' ||
                selectedDevice.type === 'mobile') && (
                <button
                  onClick={() => handlePairRealBluetoothDevice(selectedDevice)}
                  className="w-full flex items-center justify-between p-3 rounded-lg bg-sky-950/30 border border-sky-500/30 hover:border-sky-400/50 hover:bg-sky-900/40 text-left transition-colors"
                >
                  <div>
                    <span className="text-xs font-medium text-sky-200 block">
                      Pair Physical BLE Device (WebBluetooth)
                    </span>
                    <span className="text-[11px] text-sky-400/80">
                      Read live GATT 0x180F battery level from hardware
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                </button>
              )}
            </div>

            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-[11px] text-neutral-400 space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span>Heartbeat:</span>
                <span className="text-neutral-200">{selectedDevice.lastHeartbeat}</span>
              </div>
              <div className="flex justify-between">
                <span>Signal Quality:</span>
                <span className="text-emerald-400">{selectedDevice.signalStrength}% RSSI</span>
              </div>
              <div className="flex justify-between">
                <span>Authority:</span>
                <span className="text-neutral-200">Leo (Adwaith Das) Token</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
