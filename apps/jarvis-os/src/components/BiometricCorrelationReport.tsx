import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  Award,
  Brain,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  HeartPulse,
  Sparkles,
  Volume2,
  Zap,
  AlertCircle
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import type {
  NeuroState,
  BiometricFluctuationEntry,
  DailyNeuroTargets
} from './NeuroTransmitterHub';
import type { DeviceNode } from './DeviceEcosystemHub';

interface RealCorrelationRecord {
  id: string;
  timeLabel: string;
  hrvMs: number | null;
  dopamine: number;
  acetylcholine: number;
  serotonin: number;
  gaba: number;
  performanceIndex: number;
  isPeakWindow: boolean;
  focusState: string;
}

interface BiometricCorrelationReportProps {
  neuroState: NeuroState;
  fluctuationLog: BiometricFluctuationEntry[];
  devices?: DeviceNode[];
  onApplyRecommendedTargets?: (targets: DailyNeuroTargets) => void;
}

export const BiometricCorrelationReport: React.FC<BiometricCorrelationReportProps> = ({
  neuroState,
  fluctuationLog,
  devices = [],
  onApplyRecommendedTargets
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedChemical, setSelectedChemical] = useState<
    'COMPOSITE' | 'dopamine' | 'acetylcholine' | 'serotonin' | 'gaba'
  >('COMPOSITE');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [appliedTargetKey, setAppliedTargetKey] = useState<string | null>(null);

  // Check authoritative Galaxy Ring connection state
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

  // Parse verified HRV RMSSD (ms) from Galaxy Ring only if connected
  const verifiedRingHrvMs = useMemo<number | null>(() => {
    if (!isRingConnected || !galaxyRingNode?.metrics) return null;
    const hrvRaw =
      galaxyRingNode.metrics['HRV'] ||
      galaxyRingNode.metrics['HRV RMSSD'] ||
      galaxyRingNode.metrics['Heart Rate Variability'];
    if (hrvRaw) {
      const parsed = parseInt(String(hrvRaw).replace(/[^0-9]/g, ''), 10);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 200) {
        return parsed;
      }
    }
    return null;
  }, [isRingConnected, galaxyRingNode]);

  // Derive correlation records strictly from real recorded fluctuationLog entries
  const correlationRecords = useMemo<RealCorrelationRecord[]>(() => {
    if (!fluctuationLog || fluctuationLog.length === 0) return [];
    return [...fluctuationLog]
      .slice(0, 24)
      .reverse()
      .map((entry) => {
        const da = entry.neurotransmitters.dopamine;
        const ach = entry.neurotransmitters.acetylcholine;
        const ser = entry.neurotransmitters.serotonin;
        const gaba = entry.neurotransmitters.gaba;

        const perfIndex = Math.round(da * 0.4 + ach * 0.4 + ser * 0.1 + gaba * 0.1);
        return {
          id: entry.id,
          timeLabel: entry.timeFormatted,
          hrvMs: verifiedRingHrvMs,
          dopamine: da,
          acetylcholine: ach,
          serotonin: ser,
          gaba,
          performanceIndex: perfIndex,
          isPeakWindow: perfIndex >= 88 && da >= 85 && ach >= 85,
          focusState: entry.mentalFocus
        };
      });
  }, [fluctuationLog, verifiedRingHrvMs]);

  // Compute statistical summary strictly from recorded data
  const stats = useMemo(() => {
    if (correlationRecords.length === 0) return null;

    const calcPearson = (xs: number[], ys: number[]) => {
      const n = xs.length;
      if (n < 2) return null;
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
      return denom === 0 ? null : Number((num / denom).toFixed(2));
    };

    const daArr = correlationRecords.map((r) => r.dopamine);
    const achArr = correlationRecords.map((r) => r.acetylcholine);
    const perfArr = correlationRecords.map((r) => r.performanceIndex);

    const avgDa = Number(
      (daArr.reduce((a, b) => a + b, 0) / daArr.length).toFixed(1)
    );
    const avgAch = Number(
      (achArr.reduce((a, b) => a + b, 0) / achArr.length).toFixed(1)
    );
    const peakRecords = correlationRecords.filter((r) => r.isPeakWindow);

    return {
      totalSamples: correlationRecords.length,
      peakCount: peakRecords.length,
      avgDa,
      avgAch,
      daPerfR: calcPearson(daArr, perfArr),
      achPerfR: calcPearson(achArr, perfArr),
      topFocusState:
        peakRecords[peakRecords.length - 1]?.focusState ||
        correlationRecords[correlationRecords.length - 1]?.focusState ||
        'No activity yet'
    };
  }, [correlationRecords]);

  // Render D3 visualization ONLY if >= 2 real recorded entries exist
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    if (correlationRecords.length < 2) return;

    const width = 880;
    const height = 240;
    const margin = { top: 20, right: 44, bottom: 32, left: 44 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleLinear()
      .domain([0, correlationRecords.length - 1])
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear().domain([40, 105]).range([innerHeight, 0]);

    const yTicks = [50, 65, 80, 95];
    g.selectAll('.grid-line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#E6DEC8')
      .attr('stroke-dasharray', '3 3');

    g.selectAll('.y-label')
      .data(yTicks)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr('y', (d) => yScale(d) + 3)
      .attr('text-anchor', 'end')
      .attr('fill', '#6E5A4F')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text((d) => `${d}`);

    correlationRecords.forEach((rec, idx) => {
      const step = Math.max(1, Math.floor(correlationRecords.length / 6));
      if (idx % step === 0 || idx === correlationRecords.length - 1) {
        g.append('text')
          .attr('x', xScale(idx))
          .attr('y', innerHeight + 20)
          .attr('text-anchor', 'middle')
          .attr('fill', '#5C4D42')
          .attr('font-size', '9px')
          .attr('font-family', 'ui-monospace, monospace')
          .text(rec.timeLabel);
      }
    });

    const drawSeries = (
      accessor: (r: RealCorrelationRecord) => number,
      color: string,
      dashed = false
    ) => {
      const lineGen = d3
        .line<RealCorrelationRecord>()
        .x((_, i) => xScale(i))
        .y((d) => yScale(accessor(d)))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(correlationRecords)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2.2)
        .attr('stroke-dasharray', dashed ? '5 3' : 'none')
        .attr('d', lineGen);

      correlationRecords.forEach((rec, i) => {
        g.append('circle')
          .attr('cx', xScale(i))
          .attr('cy', yScale(accessor(rec)))
          .attr('r', rec.isPeakWindow ? 4.5 : 3)
          .attr('fill', rec.isPeakWindow ? '#15803D' : color)
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', 1.2)
          .attr('cursor', 'pointer')
          .on('click', () => setSelectedIdx(i));
      });
    };

    if (selectedChemical === 'COMPOSITE') {
      drawSeries((r) => r.dopamine, '#B8860B', false);
      drawSeries((r) => r.acetylcholine, '#0369A1', true);
      drawSeries((r) => r.performanceIndex, '#15803D', false);
    } else if (selectedChemical === 'dopamine') {
      drawSeries((r) => r.dopamine, '#B8860B', false);
    } else if (selectedChemical === 'acetylcholine') {
      drawSeries((r) => r.acetylcholine, '#0369A1', false);
    } else if (selectedChemical === 'serotonin') {
      drawSeries((r) => r.serotonin, '#BE185D', false);
    } else if (selectedChemical === 'gaba') {
      drawSeries((r) => r.gaba, '#4D7C0F', false);
    }
  }, [correlationRecords, selectedChemical, selectedIdx]);

  const handleExportMarkdown = () => {
    jarvisAudio.playSound('confirm');
    const lines = [
      `# JARVIS-OS Biometric Correlation Report`,
      `Generated At: ${new Date().toISOString()}`,
      `Galaxy Ring Status: ${isRingConnected ? 'Connected' : 'Not connected'}`,
      `Galaxy Ring HRV (RMSSD): ${verifiedRingHrvMs !== null ? `${verifiedRingHrvMs} ms` : 'Data unavailable (Not connected)'}`,
      `Recorded Biometric Samples: ${correlationRecords.length}`,
      ``,
      `## Recorded Telemetry Correlation Table`,
      `| Time | Galaxy Ring HRV | Dopamine | Acetylcholine | Serotonin | GABA | Perf Index | Focus State |`,
      `| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |`,
      ...(correlationRecords.length === 0
        ? [`| No records found | - | - | - | - | - | - | - |`]
        : correlationRecords.map(
            (r) =>
              `| ${r.timeLabel} | ${r.hrvMs !== null ? `${r.hrvMs} ms` : 'Not connected'} | ${r.dopamine} | ${r.acetylcholine} | ${r.serotonin} | ${r.gaba} | ${r.performanceIndex}% | ${r.focusState} |`
          ))
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `biometric-correlation-report-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#DFD3C3] bg-white space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E6DEC8] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#8B5E34]" />
            <h3 className="text-sm font-semibold text-[#2C221E]">
              Biometric Correlation Report: Galaxy Ring HRV vs. Daily Neurotransmitter Levels
            </h3>
            <span className="text-xs font-mono text-[#6E5A4F]">
              · Galaxy Ring Status: {isRingConnected ? 'Connected' : 'Not connected'} · Samples:{' '}
              {correlationRecords.length}
            </span>
          </div>
          <p className="text-xs text-[#6E5A4F] mt-1">
            Analyzes recorded historical telemetry between heart-rate variance (HRV) from the{' '}
            <strong className="text-[#2C221E]">Galaxy Ring</strong> and daily neurotransmitter levels (Dopamine, Acetylcholine, Serotonin, GABA) to highlight peak performance patterns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              jarvisAudio.playSound('synapse');
              if (!isRingConnected) {
                jarvisAudio.speakJarvis(
                  `Biometric Correlation Report status: Samsung Galaxy Ring is currently not connected. Analyzing ${correlationRecords.length} recorded neurotransmitter log samples.`
                );
              } else {
                jarvisAudio.speakJarvis(
                  `Biometric Correlation Report verified across ${correlationRecords.length} samples.`
                );
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#EBE0D0] border border-[#D4C3A3] text-[#4A3728] text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#8B5E34]" />
            <span>Vocal Summary</span>
          </button>

          <button
            onClick={handleExportMarkdown}
            className="px-3 py-1.5 rounded-lg bg-[#8B5E34] hover:bg-[#734B28] text-white text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report (.md)</span>
          </button>
        </div>
      </div>

      {/* Authoritative Status & Correlation KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>GALAXY RING HRV (RMSSD)</span>
            <HeartPulse className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {verifiedRingHrvMs !== null ? `${verifiedRingHrvMs} ms` : 'Not connected'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {isRingConnected
              ? 'Verified via WebBluetooth PPG'
              : 'Connection Required (Unpaired)'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>RECORDED DOPAMINE MEAN</span>
            <Zap className="w-3.5 h-3.5 text-[#B8860B]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {stats ? `${stats.avgDa} ng/dL` : 'No data available'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {stats?.daPerfR !== null && stats?.daPerfR !== undefined
              ? `Perf Correlation r = ${stats.daPerfR}`
              : 'Requires ≥ 2 recorded samples'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>RECORDED ACETYLCHOLINE MEAN</span>
            <Brain className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {stats ? `${stats.avgAch} pmol/mL` : 'No data available'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5">
            {stats?.achPerfR !== null && stats?.achPerfR !== undefined
              ? `Perf Correlation r = ${stats.achPerfR}`
              : 'Requires ≥ 2 recorded samples'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3]">
          <div className="flex items-center justify-between text-[10px] text-[#6E5A4F]">
            <span>PEAK PERFORMANCE WINDOWS</span>
            <Award className="w-3.5 h-3.5 text-[#8B5E34]" />
          </div>
          <div className="text-sm font-bold text-[#2C221E] mt-1">
            {stats ? `${stats.peakCount} / ${stats.totalSamples} Windows` : 'No records found'}
          </div>
          <span className="text-[10px] text-[#6E5A4F] block mt-0.5 truncate">
            {stats ? `Focus: ${stats.topFocusState}` : 'Awaiting synchronization'}
          </span>
        </div>
      </div>

      {/* Chart Section */}
      {correlationRecords.length < 2 ? (
        <div className="p-6 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] text-center space-y-1.5">
          <AlertCircle className="w-5 h-5 text-[#8B5E34] mx-auto" />
          <p className="text-xs font-semibold text-[#2C221E]">
            Not enough data to display this chart.
          </p>
          <p className="text-xs text-[#6E5A4F]">
            Record at least 2 biometric checkpoints in the Neural Hub (using &ldquo;Record Biometric Point&rdquo; or transmitting a thought intention) to plot the historical correlation curve.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF6F0] px-3.5 py-2 rounded-xl border border-[#DFD3C3] text-xs font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#6E5A4F]">Overlay Series:</span>
              {(
                [
                  ['COMPOSITE', 'Composite Synergy'],
                  ['dopamine', 'Dopamine'],
                  ['acetylcholine', 'Acetylcholine'],
                  ['serotonin', 'Serotonin'],
                  ['gaba', 'GABA']
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setSelectedChemical(key)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                    selectedChemical === key
                      ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                      : 'bg-white text-[#6E5A4F] border-[#DFD3C3]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[#6E5A4F]">
              Derived from {correlationRecords.length} recorded log entries
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] overflow-x-auto">
            <svg
              ref={svgRef}
              viewBox="0 0 880 240"
              className="w-full h-auto min-w-[600px] select-none"
            />
          </div>
        </>
      )}

      {/* Peak Performance Target Presets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            id: 'target-balanced',
            title: 'Balanced Vagal-Synaptic Equilibrium',
            desc: 'Sets daily targets to Dopamine 88 ng/dL & Acetylcholine 90 pmol/mL for sustainable analytical pacing.',
            targets: { dopamine: 88, acetylcholine: 90 }
          },
          {
            id: 'target-peak',
            title: 'Peak Cognitive Focus Threshold',
            desc: 'Sets daily targets to Dopamine 94 ng/dL & Acetylcholine 96 pmol/mL for deep kernel & code synthesis.',
            targets: { dopamine: 94, acetylcholine: 96 }
          },
          {
            id: 'target-recovery',
            title: 'Parasympathetic Recovery Baseline',
            desc: 'Sets daily targets to Dopamine 82 ng/dL & Acetylcholine 84 pmol/mL during restorative alpha intervals.',
            targets: { dopamine: 82, acetylcholine: 84 }
          }
        ].map((item) => {
          const isApplied = appliedTargetKey === item.id;
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DFD3C3] flex flex-col justify-between space-y-2.5"
            >
              <div>
                <h4 className="text-xs font-semibold text-[#2C221E]">{item.title}</h4>
                <p className="text-[11px] text-[#6E5A4F] mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              {onApplyRecommendedTargets && (
                <button
                  onClick={() => {
                    jarvisAudio.playSound('confirm');
                    onApplyRecommendedTargets(item.targets);
                    setAppliedTargetKey(item.id);
                    setTimeout(() => setAppliedTargetKey(null), 2000);
                  }}
                  className={`w-full px-3 py-1.5 rounded-lg text-xs font-mono font-medium border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isApplied
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white hover:bg-[#F5EFE6] text-[#4A3728] border-[#D4C3A3]'
                  }`}
                >
                  {isApplied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Applied to HUD Goal Rings</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#8B5E34]" />
                      <span>
                        Apply Targets ({item.targets.dopamine} / {item.targets.acetylcholine})
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
