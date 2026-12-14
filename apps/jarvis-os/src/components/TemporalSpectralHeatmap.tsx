import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { Activity, Brain, Play, Pause, Sparkles, Sliders } from 'lucide-react';
import type { NeuroState } from './NeuroTransmitterHub';

interface TemporalSpectralHeatmapProps {
  neuroState: NeuroState;
  neuralMode: 'analytical' | 'empathetic';
}

export interface SpectralBandRow {
  id: string;
  label: string;
  family: 'ALPHA' | 'BETA' | 'GAMMA';
  freqRange: string;
  cognitiveRole: string;
}

export interface SpectralCellData {
  colIndex: number;
  timeOffsetSec: number;
  timeLabel: string;
  bandId: string;
  bandLabel: string;
  family: 'ALPHA' | 'BETA' | 'GAMMA';
  freqRange: string;
  intensity: number; // 0 - 100 normalized spectral density
  microVoltsSqHz: number;
  coherencePct: number;
  cognitiveRole: string;
}

const SPECTRAL_BANDS: SpectralBandRow[] = [
  {
    id: 'gamma-high',
    label: 'High Gamma (60–100 Hz)',
    family: 'GAMMA',
    freqRange: '60–100 Hz',
    cognitiveRole: 'Hyper-Associative Synthesis & Multi-Modal Binding'
  },
  {
    id: 'gamma-low',
    label: 'Low Gamma (30–60 Hz)',
    family: 'GAMMA',
    freqRange: '30–60 Hz',
    cognitiveRole: 'Peak Executive Cognition & Synaptic Plasticity'
  },
  {
    id: 'beta-high',
    label: 'High Beta (20–30 Hz)',
    family: 'BETA',
    freqRange: '20–30 Hz',
    cognitiveRole: 'Intensive Algorithmic Problem Solving & Vigilance'
  },
  {
    id: 'beta-low',
    label: 'Low/SMR Beta (13–20 Hz)',
    family: 'BETA',
    freqRange: '13–20 Hz',
    cognitiveRole: 'Focused Analytical Execution & Motor Precision'
  },
  {
    id: 'alpha-high',
    label: 'Upper Alpha (10–13 Hz)',
    family: 'ALPHA',
    freqRange: '10–13 Hz',
    cognitiveRole: 'Calm Semantic Readiness & Effortless Flow'
  },
  {
    id: 'alpha-low',
    label: 'Lower Alpha (8–10 Hz)',
    family: 'ALPHA',
    freqRange: '8–10 Hz',
    cognitiveRole: 'Autonomic Recovery & Parasympathetic Entrainment'
  }
];

const TEMPORAL_COLUMNS = 30; // 30 temporal slices x 2s = 60s rolling spectrum

export const TemporalSpectralHeatmap: React.FC<TemporalSpectralHeatmapProps> = ({
  neuroState,
  neuralMode
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [colorPalette, setColorPalette] = useState<'cyber' | 'plasma' | 'emerald'>('cyber');
  const [hoveredCell, setHoveredCell] = useState<SpectralCellData | null>(null);
  const hoveredCellRef = useRef<SpectralCellData | null>(null);
  const [tickCount, setTickCount] = useState<number>(0);

  // Compute baseline intensity for a specific band and temporal slice from live neuroState
  const computeSliceCells = (
    colIndex: number,
    phaseSeed: number,
    state: NeuroState,
    mode: 'analytical' | 'empathetic'
  ): SpectralCellData[] => {
    const alphaBase = state.brainwaves.alpha?.power ?? 68;
    const betaBase = state.brainwaves.beta?.power ?? 74;
    const gammaBase = state.brainwaves.gamma?.power ?? 82;

    const modeAlphaBoost = mode === 'empathetic' ? 14 : -4;
    const modeBetaBoost = mode === 'analytical' ? 10 : -6;
    const modeGammaBoost = mode === 'analytical' ? 12 : -5;

    const secAgo = (TEMPORAL_COLUMNS - 1 - colIndex) * 2;
    const timeLabel = secAgo === 0 ? 'LIVE' : `-${secAgo}s`;

    return SPECTRAL_BANDS.map((band, bandIdx) => {
      const waveHarmonic =
        Math.sin((colIndex + phaseSeed) * 0.42 + bandIdx * 0.9) * 8.5 +
        Math.cos((colIndex + phaseSeed) * 0.23 - bandIdx * 1.1) * 5.5;

      let basePower = 50;
      if (band.id === 'gamma-high') {
        basePower = gammaBase * 0.92 + modeGammaBoost;
      } else if (band.id === 'gamma-low') {
        basePower = gammaBase * 1.02 + modeGammaBoost;
      } else if (band.id === 'beta-high') {
        basePower = betaBase * 0.94 + modeBetaBoost;
      } else if (band.id === 'beta-low') {
        basePower = betaBase * 1.0 + modeBetaBoost * 0.7;
      } else if (band.id === 'alpha-high') {
        basePower = alphaBase * 1.02 + modeAlphaBoost;
      } else {
        basePower = alphaBase * 0.9 + modeAlphaBoost * 1.1;
      }

      const intensity = Math.max(
        12,
        Math.min(99, Math.round(basePower + waveHarmonic))
      );

      const microVoltsSqHz = Number((intensity * 0.185 + (6 - bandIdx) * 0.45).toFixed(2));
      const coherencePct = Math.min(
        99,
        Math.max(55, Math.round(intensity * 0.75 + state.thoughtIntentConfidence * 0.22))
      );

      return {
        colIndex,
        timeOffsetSec: -secAgo,
        timeLabel,
        bandId: band.id,
        bandLabel: band.label,
        family: band.family,
        freqRange: band.freqRange,
        intensity,
        microVoltsSqHz,
        coherencePct,
        cognitiveRole: band.cognitiveRole
      };
    });
  };

  // Generate rolling matrix of 30 temporal columns x 6 spectral sub-bands
  const heatmapCells = useMemo(() => {
    const allCells: SpectralCellData[] = [];
    for (let col = 0; col < TEMPORAL_COLUMNS; col++) {
      const colCells = computeSliceCells(col, tickCount, neuroState, neuralMode);
      allCells.push(...colCells);
    }
    return allCells;
  }, [tickCount, neuroState, neuralMode]);

  // Real-time temporal progression every 1.8 seconds when streaming is active
  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(() => {
      setTickCount((prev) => prev + 1);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isStreaming]);

  // Compute live family averages for the header telemetry badges
  const familyAverages = useMemo(() => {
    const liveCols = heatmapCells.filter((c) => c.colIndex >= TEMPORAL_COLUMNS - 5);
    const avgFor = (fam: 'ALPHA' | 'BETA' | 'GAMMA') => {
      const subset = liveCols.filter((c) => c.family === fam);
      if (subset.length === 0) return 0;
      return Math.round(subset.reduce((s, c) => s + c.intensity, 0) / subset.length);
    };
    return {
      alpha: avgFor('ALPHA'),
      beta: avgFor('BETA'),
      gamma: avgFor('GAMMA')
    };
  }, [heatmapCells]);

  // Render D3.js Heatmap SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    const containerEl = containerRef.current;
    if (!svgEl || !containerEl) return;

    const fullWidth = Math.max(640, containerEl.clientWidth || 820);
    const fullHeight = 290;
    const margin = { top: 20, right: 24, bottom: 38, left: 175 };
    const width = fullWidth - margin.left - margin.right;
    const height = fullHeight - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${fullWidth} ${fullHeight}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const timeLabels = Array.from({ length: TEMPORAL_COLUMNS }, (_, i) => {
      const secAgo = (TEMPORAL_COLUMNS - 1 - i) * 2;
      return secAgo === 0 ? 'LIVE' : `-${secAgo}s`;
    });

    const bandIds = SPECTRAL_BANDS.map((b) => b.id);

    const xScale = d3
      .scaleBand<string>()
      .domain(timeLabels)
      .range([0, width])
      .paddingInner(0.12)
      .paddingOuter(0.04);

    const yScale = d3
      .scaleBand<string>()
      .domain(bandIds)
      .range([0, height])
      .paddingInner(0.16)
      .paddingOuter(0.06);

    // D3 Color Interpolator Selection
    const getColor = (intensity: number) => {
      const t = Math.max(0, Math.min(1, intensity / 100));
      if (colorPalette === 'plasma') {
        return d3.interpolateInferno(0.12 + t * 0.85);
      }
      if (colorPalette === 'emerald') {
        return d3.interpolateYlGnBu(1 - (0.15 + t * 0.8));
      }
      // 'cyber': Deep navy -> cyan -> electric violet/magenta
      return d3.piecewise(d3.interpolateRgb.gamma(2.2), [
        '#091326',
        '#0c4a6e',
        '#0284c7',
        '#38bdf8',
        '#8b5cf6',
        '#ec4899'
      ])(t);
    };

    // Draw X Axis (Temporal Spectrum)
    const tickValues = timeLabels.filter((_, idx) => idx % 5 === 0 || idx === TEMPORAL_COLUMNS - 1);
    const xAxis = d3.axisBottom(xScale).tickValues(tickValues).tickSizeOuter(0);

    const xAxisGroup = g
      .append('g')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis);

    xAxisGroup.select('.domain').attr('stroke', 'rgba(255,255,255,0.12)');
    xAxisGroup.selectAll('.tick line').attr('stroke', 'rgba(255,255,255,0.15)');
    xAxisGroup
      .selectAll('.tick text')
      .attr('fill', (d) => (d === 'LIVE' ? '#38bdf8' : '#94a3b8'))
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '10px')
      .attr('font-weight', (d) => (d === 'LIVE' ? '700' : '400'));

    // Draw Y Axis (Alpha / Beta / Gamma Frequency Sub-Bands)
    const yAxis = d3
      .axisLeft(yScale)
      .tickFormat((id) => {
        const found = SPECTRAL_BANDS.find((b) => b.id === id);
        return found ? found.label : id;
      })
      .tickSize(0);

    const yAxisGroup = g.append('g').call(yAxis);
    yAxisGroup.select('.domain').remove();
    yAxisGroup
      .selectAll('.tick text')
      .attr('fill', '#e2e8f0')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '10.5px')
      .attr('dx', '-8px');

    // Render Heatmap Cells
    const cellsGroup = g.append('g').attr('class', 'spectral-cells');

    cellsGroup
      .selectAll<SVGRectElement, SpectralCellData>('rect.spectral-cell')
      .data(heatmapCells, (d) => `${d.bandId}-${d.colIndex}`)
      .join('rect')
      .attr('class', 'spectral-cell')
      .attr('x', (d) => xScale(d.timeLabel) ?? 0)
      .attr('y', (d) => yScale(d.bandId) ?? 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 3)
      .attr('ry', 3)
      .attr('fill', (d) => getColor(d.intensity))
      .attr('stroke', (d) =>
        hoveredCellRef.current &&
        hoveredCellRef.current.bandId === d.bandId &&
        hoveredCellRef.current.colIndex === d.colIndex
          ? '#ffffff'
          : d.colIndex === TEMPORAL_COLUMNS - 1
          ? 'rgba(56, 189, 248, 0.45)'
          : 'rgba(255, 255, 255, 0.04)'
      )
      .attr('stroke-width', (d) =>
        hoveredCellRef.current &&
        hoveredCellRef.current.bandId === d.bandId &&
        hoveredCellRef.current.colIndex === d.colIndex
          ? 1.8
          : 1
      )
      .style('cursor', 'crosshair')
      .on('mouseenter', function (_event, d) {
        d3.select(this).attr('stroke', '#ffffff').attr('stroke-width', 1.8);
        hoveredCellRef.current = d;
        setHoveredCell(d);
      })
      .on('mouseleave', function (_event, d) {
        d3.select(this)
          .attr(
            'stroke',
            d.colIndex === TEMPORAL_COLUMNS - 1
              ? 'rgba(56, 189, 248, 0.45)'
              : 'rgba(255, 255, 255, 0.04)'
          )
          .attr('stroke-width', 1);
      });

    // Subtle numerical overlay inside the rightmost LIVE column cells
    const liveCells = heatmapCells.filter((c) => c.colIndex === TEMPORAL_COLUMNS - 1);
    g.append('g')
      .selectAll('text.live-val')
      .data(liveCells)
      .join('text')
      .attr('class', 'live-val')
      .attr('x', (d) => (xScale(d.timeLabel) ?? 0) + xScale.bandwidth() / 2)
      .attr('y', (d) => (yScale(d.bandId) ?? 0) + yScale.bandwidth() / 2 + 3.5)
      .attr('text-anchor', 'middle')
      .attr('fill', '#ffffff')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .style('pointer-events', 'none')
      .text((d) => `${d.intensity}`);
  }, [heatmapCells, colorPalette]);

  // Default inspected cell (latest High Gamma or currently hovered cell)
  const inspectedCell = useMemo(() => {
    if (hoveredCell) return hoveredCell;
    const liveGamma = heatmapCells.find(
      (c) => c.colIndex === TEMPORAL_COLUMNS - 1 && c.bandId === 'gamma-low'
    );
    return liveGamma || heatmapCells[heatmapCells.length - 1];
  }, [hoveredCell, heatmapCells]);

  return (
    <div className="clean-panel p-6 rounded-xl space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-white">
              D3.js Real-Time Temporal Spectrum Heatmap (Alpha / Beta / Gamma Intensity)
            </h3>
            <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-[10px] font-mono text-purple-300">
              60s SPECTROGRAM MATRIX
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            High-resolution D3 time-frequency spectrogram mapping active cortical oscillation
            density across Alpha (8–13 Hz), Beta (13–30 Hz), and Gamma (30–100 Hz) bands over a
            rolling 60-second temporal window.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* Palette Switcher */}
          <div className="flex items-center bg-black/40 border border-white/[0.08] rounded-lg p-1 gap-1 text-xs">
            <Sliders className="w-3.5 h-3.5 text-neutral-400 ml-1.5 mr-0.5" />
            {(
              [
                { id: 'cyber', label: 'Cyber Violet' },
                { id: 'plasma', label: 'Thermal Plasma' },
                { id: 'emerald', label: 'Bio-Emerald' }
              ] as const
            ).map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => setColorPalette(pal.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  colorPalette === pal.id
                    ? 'bg-white/10 text-white border border-white/20'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {pal.label}
              </button>
            ))}
          </div>

          {/* Stream Pause / Resume */}
          <button
            type="button"
            onClick={() => setIsStreaming((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
              isStreaming
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-white/[0.04] border-white/[0.1] text-neutral-300 hover:text-white'
            }`}
          >
            {isStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>STREAM: LIVE</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>PAUSED</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Band Family Intensity Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block">
              ALPHA SPECTRUM (8–13 Hz)
            </span>
            <span className="text-xs text-neutral-300 font-medium mt-0.5 block">
              Flow State &amp; Autonomic Calm
            </span>
          </div>
          <div className="text-right font-mono">
            <span className="text-base font-bold text-emerald-300">{familyAverages.alpha}%</span>
            <span className="text-[10px] text-neutral-500 block">Mean Density</span>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-sky-400 uppercase tracking-wider block">
              BETA SPECTRUM (13–30 Hz)
            </span>
            <span className="text-xs text-neutral-300 font-medium mt-0.5 block">
              Active Logic &amp; Task Precision
            </span>
          </div>
          <div className="text-right font-mono">
            <span className="text-base font-bold text-sky-300">{familyAverages.beta}%</span>
            <span className="text-[10px] text-neutral-500 block">Mean Density</span>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider block">
              GAMMA SPECTRUM (30–100 Hz)
            </span>
            <span className="text-xs text-neutral-300 font-medium mt-0.5 block">
              Peak Synaptic Synthesis
            </span>
          </div>
          <div className="text-right font-mono">
            <span className="text-base font-bold text-purple-300">{familyAverages.gamma}%</span>
            <span className="text-[10px] text-neutral-500 block">Mean Density</span>
          </div>
        </div>
      </div>

      {/* D3.js SVG Heatmap Viewport */}
      <div
        ref={containerRef}
        className="w-full p-3 rounded-xl bg-black/50 border border-white/[0.06] overflow-x-auto"
      >
        <svg ref={svgRef} className="w-full min-w-[620px] h-[290px] block select-none" />
      </div>

      {/* Live Cell Inspector & Color Scale Legend */}
      <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        {inspectedCell && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-sky-300 font-mono font-semibold">
              <Brain className="w-4 h-4 text-purple-400" />
              <span>{inspectedCell.bandLabel}</span>
              <span className="text-neutral-500">@</span>
              <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-white">
                {inspectedCell.timeLabel}
              </span>
            </div>
            <span className="text-neutral-600 hidden sm:inline">|</span>
            <div className="font-mono text-[11px] text-neutral-300 flex items-center gap-3">
              <span>
                Intensity: <strong className="text-white">{inspectedCell.intensity}%</strong>
              </span>
              <span>
                PSD: <strong className="text-sky-300">{inspectedCell.microVoltsSqHz} µV²/Hz</strong>
              </span>
              <span>
                Coherence: <strong className="text-emerald-300">{inspectedCell.coherencePct}%</strong>
              </span>
            </div>
            <span className="text-[11px] text-neutral-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span>{inspectedCell.cognitiveRole}</span>
            </span>
          </div>
        )}

        {/* Spectral Intensity Gradient Scale */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0 font-mono text-[10px] text-neutral-400">
          <span>10%</span>
          <div
            className={`w-28 h-2.5 rounded-full border border-white/10 ${
              colorPalette === 'plasma'
                ? 'bg-gradient-to-r from-[#1b0c41] via-[#b5367a] to-[#fcffa4]'
                : colorPalette === 'emerald'
                ? 'bg-gradient-to-r from-[#081d58] via-[#1d91c0] to-[#c7e9b4]'
                : 'bg-gradient-to-r from-[#091326] via-[#0284c7] via-[#8b5cf6] to-[#ec4899]'
            }`}
          />
          <span>100% µV²</span>
        </div>
      </div>
    </div>
  );
};
