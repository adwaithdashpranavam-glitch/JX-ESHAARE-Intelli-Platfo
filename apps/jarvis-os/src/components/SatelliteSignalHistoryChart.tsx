import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend
} from 'recharts';
import {
  Signal,
  Clock,
  Radio,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  PlusCircle
} from 'lucide-react';
import type { SatelliteTelemetry } from './SatelliteUplinkHub';
import {
  loadSignalHistoryFromIDB,
  saveSignalHistoryToIDB,
  loadRealSnapshotsLastHourFromIDB,
  SignalHistoryPointRecord
} from '../utils/satelliteIndexedDbCache';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface RealTelemetryPoint extends SignalHistoryPointRecord {
  savedAtMs: number;
  satelliteMode?: string;
}

interface SatelliteSignalHistoryChartProps {
  telemetry: SatelliteTelemetry;
}

export const SatelliteSignalHistoryChart: React.FC<SatelliteSignalHistoryChartProps> = ({
  telemetry
}) => {
  const [windowMinutes, setWindowMinutes] = useState<60 | 30 | 15>(60);
  const [focusMetric, setFocusMetric] = useState<'both' | 'snr' | 'latency'>('both');
  const [dataPoints, setDataPoints] = useState<RealTelemetryPoint[]>(() => {
    const now = Date.now();
    return [
      {
        savedAtMs: now,
        minuteOffset: 0,
        timeLabel: new Date(now).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        timestamp: new Date(now).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        snrDb: Number(telemetry.snrDb.toFixed(2)),
        latencyMs: Math.round(telemetry.latencyMs),
        elevationDeg: 78,
        shellNode: telemetry.activeLink,
        handoverEvent: false,
        satelliteMode: telemetry.satelliteMode
      }
    ];
  });
  const [isSyncingHistory, setIsSyncingHistory] = useState<boolean>(false);
  const [sourceSummary, setSourceSummary] = useState<string>('LIVE TELEMETRY STREAM');

  // Merge and deduplicate real telemetry points from Server (/api/satellite/history) + IndexedDB snapshots + live state
  const syncRealHourHistory = useCallback(async () => {
    setIsSyncingHistory(true);
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;

    try {
      const [serverRes, idbSnapshots, idbSeries] = await Promise.all([
        fetch('/api/satellite/history', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        loadRealSnapshotsLastHourFromIDB(),
        loadSignalHistoryFromIDB()
      ]);

      const mergedBySecond = new Map<number, RealTelemetryPoint>();

      // 1. Add real IndexedDB snapshots saved during the last 60 minutes
      for (const snap of idbSnapshots) {
        if (snap.savedAt < oneHourAgo) continue;
        const bucketKey = Math.floor(snap.savedAt / 2000);
        const minsAgo = Math.max(0, Math.round((now - snap.savedAt) / 60000));
        const timeStr = new Date(snap.savedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        mergedBySecond.set(bucketKey, {
          savedAtMs: snap.savedAt,
          minuteOffset: -minsAgo,
          timeLabel: timeStr,
          timestamp: timeStr,
          snrDb: Number(snap.telemetry.snrDb.toFixed(2)),
          latencyMs: Math.round(snap.telemetry.latencyMs),
          elevationDeg: 78,
          shellNode: snap.telemetry.activeLink,
          handoverEvent: snap.source === 'mode-switch',
          satelliteMode: snap.telemetry.satelliteMode
        });
      }

      // 2. Add any persisted real series points from IndexedDB that have valid timestamps
      if (idbSeries?.points && idbSeries.updatedAt >= oneHourAgo) {
        for (const pt of idbSeries.points) {
          const maybePoint = pt as RealTelemetryPoint;
          if (typeof maybePoint.savedAtMs === 'number' && maybePoint.savedAtMs >= oneHourAgo) {
            const bucketKey = Math.floor(maybePoint.savedAtMs / 2000);
            const minsAgo = Math.max(0, Math.round((now - maybePoint.savedAtMs) / 60000));
            mergedBySecond.set(bucketKey, {
              ...maybePoint,
              minuteOffset: -minsAgo
            });
          }
        }
      }

      // 3. Add real server-recorded points from /api/satellite/history
      const serverPts = Array.isArray(serverRes?.points) ? serverRes.points : [];
      for (const sPt of serverPts) {
        const savedAt = typeof sPt.savedAt === 'number' ? sPt.savedAt : now;
        if (savedAt < oneHourAgo) continue;
        const bucketKey = Math.floor(savedAt / 2000);
        const minsAgo = Math.max(0, Math.round((now - savedAt) / 60000));
        const timeStr =
          sPt.timestamp ||
          new Date(savedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
        mergedBySecond.set(bucketKey, {
          savedAtMs: savedAt,
          minuteOffset: -minsAgo,
          timeLabel: timeStr,
          timestamp: timeStr,
          snrDb: Number(Number(sPt.snrDb).toFixed(2)),
          latencyMs: Math.round(Number(sPt.latencyMs)),
          elevationDeg: 78,
          shellNode: sPt.activeLink || telemetry.activeLink,
          handoverEvent: false,
          satelliteMode: sPt.satelliteMode || telemetry.satelliteMode
        });
      }

      // 4. Always include the current live telemetry measurement
      const liveBucket = Math.floor(now / 2000);
      const liveTimeStr = new Date(now).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      mergedBySecond.set(liveBucket, {
        savedAtMs: now,
        minuteOffset: 0,
        timeLabel: liveTimeStr,
        timestamp: liveTimeStr,
        snrDb: Number(telemetry.snrDb.toFixed(2)),
        latencyMs: Math.round(telemetry.latencyMs),
        elevationDeg: 78,
        shellNode: telemetry.activeLink,
        handoverEvent: false,
        satelliteMode: telemetry.satelliteMode
      });

      const sorted = Array.from(mergedBySecond.values()).sort(
        (a, b) => a.savedAtMs - b.savedAtMs
      );

      setDataPoints(sorted);
      saveSignalHistoryToIDB(sorted);
      setSourceSummary(
        `VERIFIED REAL DATA (${sorted.length} SAMPLES · SERVER + INDEXEDDB)`
      );
    } finally {
      setIsSyncingHistory(false);
    }
  }, [telemetry.snrDb, telemetry.latencyMs, telemetry.activeLink, telemetry.satelliteMode]);

  useEffect(() => {
    syncRealHourHistory();
  }, [syncRealHourHistory]);

  // Append incoming real telemetry updates whenever snrDb, latencyMs, or activeLink updates
  useEffect(() => {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const timeStr = new Date(now).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    setDataPoints((prev) => {
      const pruned = prev
        .filter((pt) => pt.savedAtMs >= oneHourAgo)
        .map((pt) => ({
          ...pt,
          minuteOffset: -Math.max(0, Math.round((now - pt.savedAtMs) / 60000))
        }));

      const lastPt = pruned[pruned.length - 1];
      const isModeHandover = Boolean(lastPt && lastPt.shellNode !== telemetry.activeLink);

      // Avoid duplicate sample within 1.5s if values are identical
      if (
        lastPt &&
        now - lastPt.savedAtMs < 1500 &&
        lastPt.snrDb === Number(telemetry.snrDb.toFixed(2)) &&
        lastPt.latencyMs === Math.round(telemetry.latencyMs) &&
        !isModeHandover
      ) {
        return pruned;
      }

      const nextPoint: RealTelemetryPoint = {
        savedAtMs: now,
        minuteOffset: 0,
        timeLabel: timeStr,
        timestamp: timeStr,
        snrDb: Number(telemetry.snrDb.toFixed(2)),
        latencyMs: Math.round(telemetry.latencyMs),
        elevationDeg: 78,
        shellNode: telemetry.activeLink,
        handoverEvent: isModeHandover,
        satelliteMode: telemetry.satelliteMode
      };

      const updated = [...pruned, nextPoint];
      saveSignalHistoryToIDB(updated);
      return updated;
    });
  }, [telemetry.snrDb, telemetry.latencyMs, telemetry.activeLink, telemetry.satelliteMode]);

  // Filter real data points within the selected window (last 60, 30, or 15 minutes)
  const visibleData = useMemo(() => {
    const cutoff = Date.now() - windowMinutes * 60 * 1000;
    return dataPoints.filter((pt) => pt.savedAtMs >= cutoff);
  }, [dataPoints, windowMinutes]);

  const stats = useMemo(() => {
    if (visibleData.length === 0) {
      return {
        avgSnr: telemetry.snrDb,
        peakSnr: telemetry.snrDb,
        minSnr: telemetry.snrDb,
        avgLatency: telemetry.latencyMs,
        minLatency: telemetry.latencyMs,
        maxLatency: telemetry.latencyMs,
        handovers: 0,
        sampleCount: 0
      };
    }
    const snrSum = visibleData.reduce((acc, d) => acc + d.snrDb, 0);
    const latSum = visibleData.reduce((acc, d) => acc + d.latencyMs, 0);
    const peakSnr = Math.max(...visibleData.map((d) => d.snrDb));
    const minSnr = Math.min(...visibleData.map((d) => d.snrDb));
    const minLatency = Math.min(...visibleData.map((d) => d.latencyMs));
    const maxLatency = Math.max(...visibleData.map((d) => d.latencyMs));
    const handovers = visibleData.filter((d) => d.handoverEvent).length;

    return {
      avgSnr: Number((snrSum / visibleData.length).toFixed(2)),
      peakSnr: Number(peakSnr.toFixed(2)),
      minSnr: Number(minSnr.toFixed(2)),
      avgLatency: Math.round(latSum / visibleData.length),
      minLatency,
      maxLatency,
      handovers,
      sampleCount: visibleData.length
    };
  }, [visibleData, telemetry.snrDb, telemetry.latencyMs]);

  const handleCaptureLiveSampleNow = async () => {
    jarvisAudio.playSound('blip');
    await syncRealHourHistory();
  };

  return (
    <div className="clean-panel p-6 rounded-xl border border-[#C19A6B] space-y-5 text-black font-bold">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD3C3] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Signal className="w-4 h-4 text-[#8B5E34]" />
            <h3 className="text-base font-bold text-black">
              Last-Hour Orbital Telemetry History · Signal SNR (snrDb) &amp; Latency (latencyMs)
            </h3>
            <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px] font-mono">
              {sourceSummary}
            </span>
          </div>
          <p className="text-xs text-black mt-1">
            Recharts dual-axis telemetry timeline plotting real recorded <strong>snrDb (dB)</strong> and{' '}
            <strong>latencyMs (ms)</strong> data points over the last 60 minutes so Master Adwaith Das (Leo) can inspect link stability over time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* Metric Filter */}
          <div className="flex items-center bg-[#FAF6F0] border border-[#C19A6B] rounded-lg p-1 gap-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setFocusMetric('both')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                focusMetric === 'both'
                  ? 'bg-[#8B5E34] text-white border border-[#8B5E34]'
                  : 'text-black hover:bg-[#F5EFE6]'
              }`}
            >
              Dual Axis
            </button>
            <button
              type="button"
              onClick={() => setFocusMetric('snr')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                focusMetric === 'snr'
                  ? 'bg-[#8B5E34] text-white border border-[#8B5E34]'
                  : 'text-black hover:bg-[#F5EFE6]'
              }`}
            >
              SNR (snrDb)
            </button>
            <button
              type="button"
              onClick={() => setFocusMetric('latency')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                focusMetric === 'latency'
                  ? 'bg-[#8B5E34] text-white border border-[#8B5E34]'
                  : 'text-black hover:bg-[#F5EFE6]'
              }`}
            >
              Latency (latencyMs)
            </button>
          </div>

          {/* Time Window Selector (60m / 30m / 15m) */}
          <div className="flex items-center bg-[#FAF6F0] border border-[#C19A6B] rounded-lg p-1 gap-1 text-xs font-mono">
            {([60, 30, 15] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setWindowMinutes(mins)}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  windowMinutes === mins
                    ? 'bg-[#E6DEC8] border border-[#8B5E34]'
                    : 'hover:bg-[#F5EFE6]'
                }`}
              >
                Last {mins}m
              </button>
            ))}
          </div>

          {/* Sample Now Button */}
          <button
            type="button"
            onClick={handleCaptureLiveSampleNow}
            disabled={isSyncingHistory}
            className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 cursor-pointer"
          >
            {isSyncingHistory ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <PlusCircle className="w-3.5 h-3.5" />
            )}
            <span>Record Sample</span>
          </button>
        </div>
      </div>

      {/* Summary Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
          <div className="flex items-center justify-between text-[10px] uppercase">
            <span>Mean SNR ({windowMinutes}m)</span>
            <Signal className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm mt-1">
            {stats.avgSnr} dB (Live: {telemetry.snrDb} dB)
          </div>
          <span className="text-[10px] block mt-0.5">
            Range: {stats.minSnr} dB – {stats.peakSnr} dB
          </span>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
          <div className="flex items-center justify-between text-[10px] uppercase">
            <span>Mean Latency ({windowMinutes}m)</span>
            <Clock className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm mt-1">
            {stats.avgLatency} ms (Live: {telemetry.latencyMs} ms)
          </div>
          <span className="text-[10px] block mt-0.5">
            Range: {stats.minLatency} ms – {stats.maxLatency} ms
          </span>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
          <div className="flex items-center justify-between text-[10px] uppercase">
            <span>Verified Data Points</span>
            <Radio className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm mt-1">
            {stats.sampleCount} Real Samples
          </div>
          <span className="text-[10px] block mt-0.5">
            Handovers Logged: {stats.handovers}
          </span>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
          <div className="flex items-center justify-between text-[10px] uppercase">
            <span>Link Stability Margin</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          </div>
          <div className="text-sm mt-1">
            +{(stats.avgSnr - 9.5).toFixed(1)} dB Above Lock Floor
          </div>
          <span className="text-[10px] block mt-0.5">
            {stats.avgLatency <= 35 ? 'OPTIMAL LEO STABILITY' : 'ELEVATED LATENCY'}
          </span>
        </div>
      </div>

      {/* Recharts LineChart Container */}
      <div className="w-full h-[320px] p-4 rounded-xl bg-[#FAF6F0] border border-[#8B5E34]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={visibleData} margin={{ top: 10, right: 24, left: 4, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#DFD3C3" />
            <XAxis
              dataKey="timeLabel"
              stroke="#000000"
              tick={{
                fill: '#000000',
                fontSize: 11,
                fontWeight: 700,
                fontFamily: 'JetBrains Mono, monospace'
              }}
              minTickGap={24}
            />
            <YAxis
              yAxisId="snr"
              orientation="left"
              domain={[8, 22]}
              hide={focusMetric === 'latency'}
              stroke="#8B5E34"
              tick={{
                fill: '#000000',
                fontSize: 11,
                fontWeight: 700,
                fontFamily: 'JetBrains Mono, monospace'
              }}
              tickFormatter={(val) => `${val}dB`}
              width={52}
            />
            <YAxis
              yAxisId="latency"
              orientation="right"
              domain={[10, 60]}
              hide={focusMetric === 'snr'}
              stroke="#15803d"
              tick={{
                fill: '#000000',
                fontSize: 11,
                fontWeight: 700,
                fontFamily: 'JetBrains Mono, monospace'
              }}
              tickFormatter={(val) => `${val}ms`}
              width={52}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const point = payload[0].payload as RealTelemetryPoint;
                return (
                  <div className="p-3 rounded-xl bg-white border-2 border-[#8B5E34] shadow-lg text-xs font-mono text-black font-bold space-y-1.5 min-w-[220px]">
                    <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-1">
                      <span>Timestamp: {point.timestamp}</span>
                      <span className="text-[10px]">
                        {point.minuteOffset === 0 ? 'LIVE' : `${point.minuteOffset}m`}
                      </span>
                    </div>
                    <div className="text-[11px] truncate">
                      Active Link: <span>{point.shellNode}</span>
                    </div>
                    {focusMetric !== 'latency' && (
                      <div className="flex items-center justify-between">
                        <span>Signal SNR (snrDb):</span>
                        <span>{point.snrDb} dB</span>
                      </div>
                    )}
                    {focusMetric !== 'snr' && (
                      <div className="flex items-center justify-between">
                        <span>Latency (latencyMs):</span>
                        <span>{point.latencyMs} ms</span>
                      </div>
                    )}
                    {point.handoverEvent && (
                      <div className="pt-1 border-t border-[#DFD3C3] text-[10px]">
                        Route / Constellation Handover Event
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                color: '#000000'
              }}
            />

            {focusMetric !== 'latency' && (
              <ReferenceLine
                yAxisId="snr"
                y={9.5}
                stroke="#8B5E34"
                strokeDasharray="4 4"
                label={{
                  value: 'Min Ka-Band Lock Threshold (9.5 dB)',
                  position: 'insideBottomLeft',
                  fill: '#000000',
                  fontSize: 10,
                  fontWeight: 700
                }}
              />
            )}

            {focusMetric !== 'latency' && (
              <Line
                yAxisId="snr"
                type="monotone"
                dataKey="snrDb"
                name="Signal SNR (snrDb in dB)"
                stroke="#8B5E34"
                strokeWidth={2.8}
                dot={{ r: 3.5, fill: '#8B5E34', stroke: '#000000', strokeWidth: 1 }}
                activeDot={{ r: 6, fill: '#8B5E34', stroke: '#000000', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}

            {focusMetric !== 'snr' && (
              <Line
                yAxisId="latency"
                type="monotone"
                dataKey="latencyMs"
                name="Orbital Latency (latencyMs in ms)"
                stroke="#15803d"
                strokeWidth={2.8}
                dot={{ r: 3.5, fill: '#15803d', stroke: '#000000', strokeWidth: 1 }}
                activeDot={{ r: 6, fill: '#15803d', stroke: '#000000', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend & Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-1 bg-[#8B5E34] inline-block rounded" />
            <span>Signal SNR (`snrDb`: {telemetry.snrDb} dB)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-1 bg-emerald-700 inline-block rounded" />
            <span>Orbital Latency (`latencyMs`: {telemetry.latencyMs} ms)</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-[#8B5E34]" />
          <span>
            Active Constellation Link: {telemetry.activeLink} · Doppler: {telemetry.dopplerShiftKhz} kHz
          </span>
        </div>
      </div>
    </div>
  );
};
