import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import {
  HeartPulse,
  Brain,
  Activity,
  CircleDot,
  Volume2,
  TrendingUp,
  AlertCircle,
  PlusCircle
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import type { NeuroState, BiometricFluctuationEntry } from './NeuroTransmitterHub';
import type { DeviceNode } from './DeviceEcosystemHub';

interface GalaxyRingHeartRatePoint {
  index: number;
  hourLabel: string;
  heartRateBpm: number;
  alphaPowerPct: number;
  gammaPowerPct: number;
  correlatedFocus: string;
}

interface GalaxyRingHeartRateChartProps {
  neuroState: NeuroState;
  devices?: DeviceNode[];
  fluctuationLog?: BiometricFluctuationEntry[];
}

const GALAXY_RING_HR_LOG_STORAGE_KEY = 'jarvis_galaxy_ring_real_hr_log_v1';

export const GalaxyRingHeartRateChart: React.FC<GalaxyRingHeartRateChartProps> = ({
  neuroState,
  devices = [],
  fluctuationLog = []
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Locate the 'Galaxy Ring' device node from the authoritative ecosystem list
  const galaxyRingNode = useMemo(() => {
    return (
      devices.find(
        (d) =>
          d.id === 'dev-samsung-ring' ||
          d.name.toLowerCase().includes('galaxy ring')
      ) || null
    );
  }, [devices]);

  const isRingConnected = Boolean(
    galaxyRingNode &&
      galaxyRingNode.lastHeartbeat !== 'Unpaired' &&
      galaxyRingNode.status !== 'standby'
  );

  // Parse verified live BPM from Galaxy Ring hardware metrics only if connected
  const verifiedRingBpm = useMemo<number | null>(() => {
    if (!isRingConnected || !galaxyRingNode?.metrics) return null;
    const hrRaw =
      galaxyRingNode.metrics['Heart Rate'] ||
      galaxyRingNode.metrics['Resting HR'] ||
      galaxyRingNode.metrics['PPG Heart Rate'];
    if (hrRaw) {
      const parsed = parseInt(String(hrRaw).replace(/[^0-9]/g, ''), 10);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 220) {
        return parsed;
      }
    }
    return null;
  }, [isRingConnected, galaxyRingNode]);

  // Persistent log of real recorded heart-rate + brainwave points
  const [recordedPoints, setRecordedPoints] = useState<GalaxyRingHeartRatePoint[]>(() => {
    try {
      const saved = localStorage.getItem(GALAXY_RING_HR_LOG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        GALAXY_RING_HR_LOG_STORAGE_KEY,
        JSON.stringify(recordedPoints.slice(-48))
      );
    } catch {
      // ignore
    }
  }, [recordedPoints]);

  // Automatically append a real data point when Galaxy Ring reports a verified BPM
  useEffect(() => {
    if (verifiedRingBpm === null) return;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    setRecordedPoints((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.heartRateBpm === verifiedRingBpm &&
        last.alphaPowerPct === neuroState.brainwaves.alpha.power &&
        last.gammaPowerPct === neuroState.brainwaves.gamma.power
      ) {
        return prev;
      }
      return [
        ...prev.slice(-47),
        {
          index: prev.length,
          hourLabel: nowLabel,
          heartRateBpm: verifiedRingBpm,
          alphaPowerPct: neuroState.brainwaves.alpha.power,
          gammaPowerPct: neuroState.brainwaves.gamma.power,
          correlatedFocus: neuroState.currentMentalFocus || 'No focus state recorded'
        }
      ];
    });
  }, [
    verifiedRingBpm,
    neuroState.brainwaves.alpha.power,
    neuroState.brainwaves.gamma.power,
    neuroState.currentMentalFocus
  ]);

  const [selectedPointIndex, setSelectedPointIndex] = useState<number>(0);
  const [visibleSeries, setVisibleSeries] = useState<{
    heartRate: boolean;
    alpha: boolean;
    gamma: boolean;
  }>({
    heartRate: true,
    alpha: true,
    gamma: true
  });

  // Compute Pearson Correlation (r) strictly from real recorded data points
  const correlationStats = useMemo(() => {
    if (recordedPoints.length < 2) {
      return null;
    }
    const calcPearson = (xs: number[], ys: number[]) => {
      const n = xs.length;
      if (n < 2) return 0;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0;
      let denX = 0;
      let denY = 0;
      for (let i = 0; i < n; i++) {
        const dx = xs[i] - meanX;
        const dy = ys[i] - meanY;
        num += dx * dy;
        denX += dx * dx;
        denY += dy * dy;
      }
      const denom = Math.sqrt(denX * denY);
      return denom === 0 ? 0 : Number((num / denom).toFixed(2));
    };

    const hrArr = recordedPoints.map((d) => d.heartRateBpm);
    const alphaArr = recordedPoints.map((d) => d.alphaPowerPct);
    const gammaArr = recordedPoints.map((d) => d.gammaPowerPct);

    const avgBpm = Math.round(hrArr.reduce((a, b) => a + b, 0) / hrArr.length);
    const minBpm = Math.min(...hrArr);
    const maxBpm = Math.max(...hrArr);

    return {
      hrGammaR: calcPearson(hrArr, gammaArr),
      hrAlphaR: calcPearson(hrArr, alphaArr),
      avgBpm,
      minBpm,
      maxBpm
    };
  }, [recordedPoints]);

  // Render D3 chart ONLY when at least 2 real data points exist
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    if (recordedPoints.length < 2) return;

    const width = 880;
    const height = 260;
    const margin = { top: 22, right: 48, bottom: 32, left: 48 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleLinear()
      .domain([0, recordedPoints.length - 1])
      .range([0, innerWidth]);

    const yHrScale = d3.scaleLinear().domain([40, 140]).range([innerHeight, 0]);
    const yWaveScale = d3.scaleLinear().domain([0, 100]).range([innerHeight, 0]);

    const hrTicks = [50, 70, 90, 110, 130];
    g.selectAll('.hr-grid')
      .data(hrTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yHrScale(d))
      .attr('y2', (d) => yHrScale(d))
      .attr('stroke', '#E6DEC8')
      .attr('stroke-dasharray', '3 3');

    g.selectAll('.hr-label')
      .data(hrTicks)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr('y', (d) => yHrScale(d) + 3)
      .attr('text-anchor', 'end')
      .attr('fill', '#9F1239')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text((d) => `${d} bpm`);

    const waveTicks = [20, 40, 60, 80, 100];
    g.selectAll('.wave-label')
      .data(waveTicks)
      .enter()
      .append('text')
      .attr('x', innerWidth + 8)
      .attr('y', (d) => yWaveScale(d) + 3)
      .attr('text-anchor', 'start')
      .attr('fill', '#8B5E34')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text((d) => `${d}%`);

    recordedPoints.forEach((pt, idx) => {
      const step = Math.max(1, Math.floor(recordedPoints.length / 6));
      if (idx % step === 0 || idx === recordedPoints.length - 1) {
        g.append('text')
          .attr('x', xScale(idx))
          .attr('y', innerHeight + 20)
          .attr('text-anchor', 'middle')
          .attr('fill', '#5C4D42')
          .attr('font-size', '9px')
          .attr('font-family', 'ui-monospace, monospace')
          .text(pt.hourLabel);
      }
    });

    if (visibleSeries.alpha) {
      const alphaLine = d3
        .line<GalaxyRingHeartRatePoint>()
        .x((_, i) => xScale(i))
        .y((d) => yWaveScale(d.alphaPowerPct))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(recordedPoints)
        .attr('fill', 'none')
        .attr('stroke', '#15803D')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '5 3')
        .attr('d', alphaLine);
    }

    if (visibleSeries.gamma) {
      const gammaLine = d3
        .line<GalaxyRingHeartRatePoint>()
        .x((_, i) => xScale(i))
        .y((d) => yWaveScale(d.gammaPowerPct))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(recordedPoints)
        .attr('fill', 'none')
        .attr('stroke', '#8B5E34')
        .attr('stroke-width', 2)
        .attr('d', gammaLine);
    }

    if (visibleSeries.heartRate) {
      const hrLine = d3
        .line<GalaxyRingHeartRatePoint>()
        .x((_, i) => xScale(i))
        .y((d) => yHrScale(d.heartRateBpm))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(recordedPoints)
        .attr('fill', 'none')
        .attr('stroke', '#BE123C')
        .attr('stroke-width', 2.5)
        .attr('d', hrLine);
    }
  }, [recordedPoints, visibleSeries, selectedPointIndex]);

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#DFD3C3] bg-white space-y-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E6DEC8] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <HeartPulse className="w-4 h-4 text-[#8B5E34]" />
            <h3 className="text-sm font-semibold text-[#2C221E]">
              Galaxy Ring 24-Hour Heart-Rate Trend vs. Alpha &amp; Gamma Brainwave Correlation
            </h3>
            <span className="text-xs font-mono text-[#6E5A4F]">
              · Node: {galaxyRingNode ? galaxyRingNode.name : 'Samsung Galaxy Ring'} · Status:{' '}
              {isRingConnected ? 'Connected' : 'Not connected'}
            </span>
          </div>
          <p className="text-xs text-[#6E5A4F] mt-1">
            Plots verified optical photoplethysmography (PPG) heart-rate records from the{' '}
            <strong className="text-[#2C221E]">Galaxy Ring</strong> node against{' '}
            <strong className="text-[#2C221E]">Alpha</strong> and{' '}
            <strong className="text-[#2C221E]">Gamma</strong> brainwave telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recordedPoints.length > 0 && (
            <button
              onClick={() => {
                setRecordedPoints([]);
                localStorage.removeItem(GALAXY_RING_HR_LOG_STORAGE_KEY);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#EBE0D0] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono transition-colors cursor-pointer"
            >
              Clear Recorded Points
            </button>
          )}
        </div>
      </div>

      {/* Authoritative Telemetry Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>GALAXY RING NODE STATUS</span>
            <CircleDot className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {isRingConnected ? 'Connected' : 'Not connected'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {isRingConnected
              ? `Battery: ${galaxyRingNode?.battery}%`
              : 'Connection Required (WebBluetooth GATT)'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>VERIFIED HEART RATE</span>
            <HeartPulse className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {verifiedRingBpm !== null ? `${verifiedRingBpm} BPM` : 'Data unavailable'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {correlationStats
              ? `Recorded Range: ${correlationStats.minBpm}–${correlationStats.maxBpm} BPM`
              : 'Awaiting synchronization'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>HR ↔ ALPHA CORRELATION</span>
            <Activity className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {correlationStats ? `r = ${correlationStats.hrAlphaR}` : 'No data available'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {recordedPoints.length} verified samples
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>HR ↔ GAMMA CORRELATION</span>
            <Brain className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {correlationStats ? `r = ${correlationStats.hrGammaR}` : 'No data available'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {fluctuationLog.length} neural log events
          </span>
        </div>
      </div>

      {/* Chart Area: Enforces Global Real-Data Chart Rule */}
      {recordedPoints.length < 2 ? (
        <div className="p-8 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-[#8B5E34] mx-auto" />
          <p className="text-xs font-semibold text-[#2C221E]">
            Not enough data to display this chart.
          </p>
          <p className="text-xs text-[#6E5A4F] max-w-xl mx-auto">
            {isRingConnected
              ? 'Awaiting at least 2 verified heart-rate telemetry packets from the connected Galaxy Ring to plot the 24-hour trend.'
              : 'Samsung Galaxy Ring (dev-samsung-ring) is currently Not connected. Pair your Galaxy Ring via WebBluetooth in the Connected Devices tab to stream live optical PPG heart-rate telemetry.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF6F0] px-3.5 py-2 rounded-xl border border-[#DFD3C3] text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#6E5A4F]">Series:</span>
              <button
                onClick={() =>
                  setVisibleSeries((prev) => ({ ...prev, heartRate: !prev.heartRate }))
                }
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  visibleSeries.heartRate
                    ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                    : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                }`}
              >
                Heart Rate (BPM)
              </button>
              <button
                onClick={() =>
                  setVisibleSeries((prev) => ({ ...prev, alpha: !prev.alpha }))
                }
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  visibleSeries.alpha
                    ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                    : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                }`}
              >
                Alpha Wave (%)
              </button>
              <button
                onClick={() =>
                  setVisibleSeries((prev) => ({ ...prev, gamma: !prev.gamma }))
                }
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  visibleSeries.gamma
                    ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                    : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                }`}
              >
                Gamma Wave (%)
              </button>
            </div>
            <span className="text-[11px] text-[#6E5A4F]">
              Showing {recordedPoints.length} verified telemetry records
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] overflow-x-auto">
            <svg
              ref={svgRef}
              viewBox="0 0 880 260"
              className="w-full h-auto min-w-[600px] select-none"
            />
          </div>
        </>
      )}
    </div>
  );
};
