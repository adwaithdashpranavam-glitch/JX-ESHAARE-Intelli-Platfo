import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, BatteryCharging, Bluetooth, RefreshCw, Trash2, Watch, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  SamsungHealthConnector,
  webBluetoothSupported,
  summarize,
  hourlySeries,
  clearRecordings,
  getSamples,
  type GattProbeResult,
} from '../lib/samsungHealth';

export const SamsungHealthHub: React.FC = () => {
  const [status, setStatus] = useState<string>('Ready. Connect a wearable to begin real GATT recording.');
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<GattProbeResult[]>([]);
  const [liveBpm, setLiveBpm] = useState<{ bpm: number; at: number; name: string } | null>(null);
  const [batteries, setBatteries] = useState<Record<string, number>>({});
  const [sampleCount, setSampleCount] = useState(0);
  const [supported] = useState(webBluetoothSupported());
  const connectorRef = useRef<SamsungHealthConnector | null>(null);

  const refreshStats = useCallback(() => {
    setSampleCount(getSamples().length);
  }, []);

  useEffect(() => {
    const connector = new SamsungHealthConnector({
      onStatus: (msg) => { setStatus(msg); setError(null); },
      onError: (msg) => setError(msg),
      onConnect: (probe) => setDevices((prev) => [...prev.filter((d) => d.deviceId !== probe.deviceId), probe]),
      onDisconnect: (deviceId) => {
        setDevices((prev) => prev.filter((d) => d.deviceId !== deviceId));
        setStatus('Device disconnected.');
      },
      onHeartRate: (bpm, _contact, _id, name) => {
        setLiveBpm({ bpm, at: Date.now(), name });
        refreshStats();
      },
      onBattery: (pct, deviceId) => {
        setBatteries((prev) => ({ ...prev, [deviceId]: pct }));
        refreshStats();
      },
    });
    connectorRef.current = connector;
    refreshStats();
    return () => connector.disconnectAll();
  }, [refreshStats]);

  const connectStandard = useCallback(() => connectorRef.current?.connect({ acceptAllDevices: false }), []);
  const connectAny = useCallback(() => connectorRef.current?.connect({ acceptAllDevices: true }), []);
  const pollBatteries = useCallback(() => {
    devices.forEach((d) => connectorRef.current?.readBatteryFor(d.deviceId));
  }, [devices]);

  const hrSummary = useMemo(() => summarize('heart-rate', 24), [sampleCount]);
  const chartData = useMemo(() => hourlySeries('heart-rate', 24), [sampleCount]);
  const stale = liveBpm ? Date.now() - liveBpm.at > 30_000 : false;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#8B5E34]/10 border border-[#DFD3C3] flex items-center justify-center">
              <Watch className="w-5 h-5 text-[#8B5E34]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2C221E]">Samsung Health Sync — Live GATT Access</h2>
              <p className="text-xs text-[#5C4D42]">
                Web Bluetooth connector for Galaxy Ring · Galaxy Fit3 · Galaxy Buds — records real sensor packets locally.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={connectStandard}
              disabled={!supported}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#8B5E34] text-white hover:bg-[#7A5230] disabled:opacity-40 transition-colors"
            >
              <Bluetooth className="w-4 h-4" /> Connect Heart-Rate Device
            </button>
            <button
              onClick={connectAny}
              disabled={!supported}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#DFD3C3] bg-[#FAF6F0] text-[#2C221E] hover:bg-[#F5EFE6] disabled:opacity-40 transition-colors"
              title="Show every nearby BLE device (Samsung gear hides standard UUIDs from filters)"
            >
              Scan All Nearby Devices
            </button>
            <button onClick={pollBatteries} disabled={!devices.length}
              className="p-2 rounded-lg border border-[#DFD3C3] bg-white text-[#5C4D42] hover:text-[#2C221E] transition-colors disabled:opacity-40"
              title="Re-read battery levels">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status / capability */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className={`px-2 py-1 rounded-md font-medium border ${supported ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-red-50 border-red-300 text-red-800'}`}>
            {supported ? <CheckCircle2 className="w-3.5 h-3.5 inline mr-1 -mt-0.5" /> : <XCircle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />}
            Web Bluetooth {supported ? 'available' : 'unavailable — use Chrome/Edge over HTTPS'}
          </span>
          <span className="px-2 py-1 rounded-md bg-[#FAF6F0] border border-[#DFD3C3] text-[#5C4D42]">{status}</span>
          {error && (
            <span className="px-2 py-1 rounded-md bg-amber-50 border border-amber-300 text-amber-900 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> {error}
            </span>
          )}
        </div>
      </div>

      {/* Live metrics + connected devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3]">
          <div className="flex items-center gap-2 text-xs text-[#5C4D42] font-medium">
            <Activity className="w-4 h-4 text-[#8B5E34]" /> LIVE HEART RATE
          </div>
          {liveBpm ? (
            <>
              <div className={`mt-2 text-5xl font-bold font-mono ${stale ? 'text-[#8A7968]' : 'text-[#2C221E]'}`}>
                {liveBpm.bpm}<span className="text-lg text-[#8A7968]"> bpm</span>
              </div>
              <div className="mt-1 text-xs text-[#5C4D42]">
                {liveBpm.name} · {new Date(liveBpm.at).toLocaleTimeString()}{stale ? ' (signal idle)' : ' (live)'}
              </div>
            </>
          ) : (
            <div className="mt-3 text-sm text-[#8A7968]">No live packets yet — connect a device exposing the standard Heart Rate service (0x180D).</div>
          )}
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-[#FAF6F0] border border-[#DFD3C3]">
              <span className="block text-[10px] text-[#8A7968]">24h AVG</span>
              <span className="font-bold text-[#2C221E]">{hrSummary.count ? hrSummary.avg : '—'}</span>
            </div>
            <div className="p-2 rounded-lg bg-[#FAF6F0] border border-[#DFD3C3]">
              <span className="block text-[10px] text-[#8A7968]">RESTING (p5)</span>
              <span className="font-bold text-[#2C221E]">{hrSummary.count ? hrSummary.resting : '—'}</span>
            </div>
            <div className="p-2 rounded-lg bg-[#FAF6F0] border border-[#DFD3C3]">
              <span className="block text-[10px] text-[#8A7968]">RANGE</span>
              <span className="font-bold text-[#2C221E]">{hrSummary.count ? `${hrSummary.min}–${hrSummary.max}` : '—'}</span>
            </div>
          </div>
        </div>

        <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3]">
          <div className="flex items-center gap-2 text-xs text-[#5C4D42] font-medium">
            <BatteryCharging className="w-4 h-4 text-[#8B5E34]" /> CONNECTED DEVICES ({devices.length})
          </div>
          {devices.length ? (
            <div className="mt-3 space-y-2">
              {devices.map((d) => (
                <div key={d.deviceId} className="p-2.5 rounded-lg bg-[#FAF6F0] border border-[#DFD3C3] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2C221E] truncate">{d.deviceName}</span>
                    {batteries[d.deviceId] !== undefined && (
                      <span className="font-mono text-emerald-800">{batteries[d.deviceId]}%</span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-[#8A7968] font-mono">
                    {d.services.length ? d.services.join(' · ') : 'No standard GATT services exposed (proprietary Samsung protocol)'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 text-sm text-[#8A7968]">
              Nothing connected yet. "Scan All Nearby Devices" lists every BLE gadget in range — including Galaxy Ring, Fit3 and Buds — and reports exactly which services each one actually exposes.
            </div>
          )}
          <div className="mt-3 text-[11px] text-[#8A7968] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            {sampleCount} real samples recorded (7-day rolling store)
            <button
              onClick={() => { clearRecordings(); refreshStats(); setBatteries({}); setLiveBpm(null); setStatus('Recordings cleared.'); }}
              className="ml-auto p-1 rounded hover:bg-[#F5EFE6] text-[#8A7968] hover:text-red-700 transition-colors"
              title="Clear all recordings"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Zones — real counts only */}
        <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3]">
          <div className="text-xs text-[#5C4D42] font-medium">24h HEART-RATE ZONES (recorded samples)</div>
          {hrSummary.count ? (
            <div className="mt-3 space-y-2">
              {(['rest', 'warmup', 'fatBurn', 'cardio', 'peak'] as const).map((z) => {
                const pct = Math.round((hrSummary.zones[z] / hrSummary.count) * 100);
                return (
                  <div key={z} className="flex items-center gap-2 text-xs">
                    <span className="w-16 capitalize text-[#5C4D42]">{z === 'fatBurn' ? 'fat burn' : z}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#F5EFE6] overflow-hidden">
                      <div className="h-full bg-[#8B5E34]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-10 text-right font-mono text-[#2C221E]">{pct}%</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 text-sm text-[#8A7968]">No recorded samples in the last 24 h — zones appear only from real recorded data.</div>
          )}
        </div>
      </div>

      {/* History chart — real recordings only */}
      <div className="clean-panel p-4 rounded-xl border border-[#DFD3C3]">
        <div className="text-xs text-[#5C4D42] font-medium mb-3">HEART-RATE HISTORY (hourly averages of recorded GATT packets, 24 h)</div>
        {chartData.length > 1 ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid stroke="#E6DEC8" strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#5C4D42' }} />
                <YAxis domain={['dataMin - 5', 'dataMax + 5']} tick={{ fontSize: 10, fill: '#5C4D42' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="value" stroke="#8B5E34" strokeWidth={2} dot={false} name="bpm" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-56 flex items-center justify-center text-sm text-[#8A7968]">
            Chart appears once at least two hours of real heart-rate packets are recorded.
          </div>
        )}
      </div>

      {/* Honest capability note */}
      <div className="p-3 rounded-xl border border-[#DFD3C3] bg-[#FAF6F0] text-[11px] text-[#5C4D42] leading-relaxed">
        <strong className="text-[#2C221E]">How access works:</strong> this hub uses the W3C Web Bluetooth API — the only JavaScript
        path to wearable sensors in a browser. Devices exposing standard GATT profiles stream live data with no accounts and no keys.
        Samsung Health's full dataset (sleep, ECG, stress scores) is locked to Samsung's Android-only Health SDK and is not exposed to
        web JavaScript — anything this hub cannot physically read is shown as absent, never estimated. Galaxy Buds typically expose
        battery; Galaxy Ring and Fit3 expose what their firmware offers, which the service list above reports truthfully.
      </div>
    </div>
  );
};
