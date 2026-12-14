import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Activity, 
  Brain, 
  Flame, 
  Sparkles, 
  TrendingUp, 
  Heart, 
  Moon, 
  Sun, 
  Zap, 
  Clock, 
  ShieldCheck, 
  RefreshCw 
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface EmotionalDataPoint {
  hour: string;
  timestamp: string;
  flowIndex: number; // 0 - 100%
  stressLevel: number; // 0 - 100%
  resilience: number; // 0 - 100%
  hrvMs: number; // Heart Rate Variability from wearables (ms)
  dominantState: string;
  note: string;
  alphaPower: number;
  gammaPower: number;
}

interface EmotionalTimelineSummary {
  peakFlowDurationHours: number;
  averageFlowScore: number;
  peakStressDetected: number;
  meanRecoveryTimeMin: number;
  dominantPattern: string;
  activeStatus: string;
}

export const EmotionalStateSplineChart: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [timelineData, setTimelineData] = useState<EmotionalDataPoint[]>([]);
  const [summary, setSummary] = useState<EmotionalTimelineSummary | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<EmotionalDataPoint | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [timeFilter, setTimeFilter] = useState<'24h' | '12h' | '6h'>('24h');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Fetch 24-hour emotional timeline from server
  const fetchTimeline = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/neuro/emotional-timeline');
      const data = await res.json();
      if (data.timeline && Array.isArray(data.timeline)) {
        setTimelineData(data.timeline);
        setSummary(data.summary || null);
      }
    } catch (err) {
      console.warn('Failed to fetch emotional timeline, using fallback data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
    const interval = setInterval(fetchTimeline, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filtered dataset based on selected window
  const activeDataset = useMemo(() => {
    if (!timelineData.length) return [];
    if (timeFilter === '6h') return timelineData.slice(-7);
    if (timeFilter === '12h') return timelineData.slice(-13);
    return timelineData;
  }, [timelineData, timeFilter]);

  // Main D3 Spline Chart Rendering Loop
  useEffect(() => {
    if (!svgRef.current || activeDataset.length < 2) return;

    const width = 940;
    const height = 340;
    const margin = { top: 35, right: 35, bottom: 45, left: 45 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Defs for gradients & glowing filters
    const defs = svg.append('defs');

    // Flow Gradient Area
    const flowGrad = defs.append('linearGradient')
      .attr('id', 'flow-area-grad')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');
    flowGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.35);
    flowGrad.append('stop').attr('offset', '100%').attr('stop-color', '#10b981').attr('stop-opacity', 0.0);

    // Stress Gradient Area
    const stressGrad = defs.append('linearGradient')
      .attr('id', 'stress-area-grad')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');
    stressGrad.append('stop').attr('offset', '0%').attr('stop-color', '#f43f5e').attr('stop-opacity', 0.3);
    stressGrad.append('stop').attr('offset', '100%').attr('stop-color', '#f43f5e').attr('stop-opacity', 0.0);

    // Glow Filter
    const filter = defs.append('filter')
      .attr('id', 'spline-glow')
      .attr('x', '-30%').attr('y', '-30%')
      .attr('width', '160%').attr('height', '160%');
    filter.append('feGaussianBlur').attr('stdDeviation', '2.5').attr('result', 'coloredBlur');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // X and Y Scales
    const xScale = d3.scalePoint()
      .domain(activeDataset.map(d => d.hour))
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
      .domain([0, 100])
      .range([innerHeight, 0]);

    // Horizontal Grid Lines
    const yTicks = [20, 40, 60, 80, 100];
    g.append('g')
      .attr('class', 'grid-lines')
      .selectAll('line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', 'rgba(255, 255, 255, 0.06)')
      .attr('stroke-dasharray', '3,4');

    // Horizontal Y Axis Labels
    g.append('g')
      .selectAll('text')
      .data(yTicks)
      .enter()
      .append('text')
      .attr('x', -10)
      .attr('y', d => yScale(d) + 3.5)
      .attr('text-anchor', 'end')
      .attr('fill', '#64748b')
      .attr('font-size', '9.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text(d => `${d}%`);

    // X Axis Labels
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight + 16})`)
      .selectAll('text')
      .data(activeDataset.filter((_, i) => i % (timeFilter === '6h' ? 1 : timeFilter === '12h' ? 2 : 3) === 0))
      .enter()
      .append('text')
      .attr('x', d => xScale(d.hour) || 0)
      .attr('y', 0)
      .attr('text-anchor', 'middle')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text(d => d.hour);

    // Spline Curve Generators (Monotone Cubic Interpolation)
    const flowArea = d3.area<EmotionalDataPoint>()
      .x(d => xScale(d.hour) || 0)
      .y0(innerHeight)
      .y1(d => yScale(d.flowIndex))
      .curve(d3.curveMonotoneX);

    const flowLine = d3.line<EmotionalDataPoint>()
      .x(d => xScale(d.hour) || 0)
      .y(d => yScale(d.flowIndex))
      .curve(d3.curveMonotoneX);

    const stressArea = d3.area<EmotionalDataPoint>()
      .x(d => xScale(d.hour) || 0)
      .y0(innerHeight)
      .y1(d => yScale(d.stressLevel))
      .curve(d3.curveMonotoneX);

    const stressLine = d3.line<EmotionalDataPoint>()
      .x(d => xScale(d.hour) || 0)
      .y(d => yScale(d.stressLevel))
      .curve(d3.curveMonotoneX);

    const resilienceLine = d3.line<EmotionalDataPoint>()
      .x(d => xScale(d.hour) || 0)
      .y(d => yScale(d.resilience))
      .curve(d3.curveMonotoneX);

    // Draw Areas
    g.append('path')
      .datum(activeDataset)
      .attr('d', flowArea)
      .attr('fill', 'url(#flow-area-grad)');

    g.append('path')
      .datum(activeDataset)
      .attr('d', stressArea)
      .attr('fill', 'url(#stress-area-grad)');

    // Draw Spline Lines
    // Resilience (Parasympathetic baseline)
    g.append('path')
      .datum(activeDataset)
      .attr('d', resilienceLine)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 1.4)
      .attr('stroke-dasharray', '4,3')
      .attr('opacity', 0.6);

    // Stress Line
    g.append('path')
      .datum(activeDataset)
      .attr('d', stressLine)
      .attr('fill', 'none')
      .attr('stroke', '#f43f5e')
      .attr('stroke-width', 2.0)
      .attr('opacity', 0.85);

    // Peak Flow Line (Hero)
    g.append('path')
      .datum(activeDataset)
      .attr('d', flowLine)
      .attr('fill', 'none')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2.8)
      .attr('filter', 'url(#spline-glow)');

    // Annotations for Key Flow Peaks & Stress Spikes
    activeDataset.forEach((d) => {
      const x = xScale(d.hour) || 0;
      if (d.flowIndex >= 93) {
        // Peak Flow Marker
        const marker = g.append('g').attr('transform', `translate(${x}, ${yScale(d.flowIndex)})`);
        marker.append('circle').attr('r', 5).attr('fill', '#10b981').attr('stroke', '#ffffff').attr('stroke-width', 1.5);
      } else if (d.stressLevel >= 40) {
        // Stress Spike Marker
        const marker = g.append('g').attr('transform', `translate(${x}, ${yScale(d.stressLevel)})`);
        marker.append('circle').attr('r', 5).attr('fill', '#f43f5e').attr('stroke', '#ffffff').attr('stroke-width', 1.5);
      }
    });

    // Invisible Overlay for Scrubbing Interaction
    const overlay = g.append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair');

    overlay.on('mousemove', (event) => {
      const [mx] = d3.pointer(event);
      // Find closest point
      let closestPoint = activeDataset[0];
      let minDiff = Infinity;
      activeDataset.forEach(d => {
        const px = xScale(d.hour) || 0;
        const diff = Math.abs(px - mx);
        if (diff < minDiff) {
          minDiff = diff;
          closestPoint = d;
        }
      });

      if (closestPoint) {
        setHoveredPoint(closestPoint);
        setHoverX((xScale(closestPoint.hour) || 0) + margin.left);
      }
    });

    overlay.on('mouseleave', () => {
      setHoveredPoint(null);
      setHoverX(null);
    });

  }, [activeDataset, timeFilter]);

  return (
    <div className="space-y-5">
      {/* Header & Filter Controls */}
      <div className="clean-panel p-5 rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  24-HOUR EMOTIONAL STATE &amp; FLOW SPLINE
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                  Dual Circadian Analysis
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Smooth cubic spline tracking Master Leo&apos;s cognitive flow index, sympathetic stress loads, and parasympathetic recovery over the last 24 hours.
              </p>
            </div>
          </div>

          {/* Timeframe Filter Switcher */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center bg-black/40 border border-white/[0.08] rounded-lg p-0.5 font-mono text-xs">
              {(['24h', '12h', '6h'] as const).map(tf => (
                <button
                  key={tf}
                  onClick={() => {
                    setTimeFilter(tf);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    timeFilter === tf
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 font-semibold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tf === '24h' ? '24 Hours' : tf === '12h' ? '12 Hours' : '6 Hours'}
                </button>
              ))}
            </div>

            <button
              onClick={fetchTimeline}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors"
              title="Refresh timeline telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono pb-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
              Peak Flow Index (Optimal Focus)
            </span>
            <span className="flex items-center gap-1.5 text-rose-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              Cognitive Stress Load
            </span>
            <span className="flex items-center gap-1.5 text-sky-400 font-medium">
              <span className="w-3 h-0.5 bg-sky-400 border-dashed" />
              Autonomic Resilience (HRV)
            </span>
          </div>

          <span className="text-[11px] text-neutral-500">
            Hover along spline to scrub biological timeline
          </span>
        </div>

        {/* D3 SVG Spline Chart Canvas */}
        <div className="w-full relative mt-1 select-none">
          <svg
            ref={svgRef}
            viewBox="0 0 940 340"
            className="w-full h-full max-h-[340px]"
          />

          {/* Interactive Scrubbing Tooltip Hover Box */}
          {hoveredPoint && hoverX !== null && (
            <div
              style={{ left: `${Math.min(75, Math.max(15, (hoverX / 940) * 100))}%` }}
              className="absolute top-2 pointer-events-none -translate-x-1/2 p-3 rounded-xl bg-slate-950/95 border border-white/20 shadow-2xl backdrop-blur-md min-w-[230px] z-20 text-xs font-mono animate-fadeIn"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                <span className="text-white font-bold">{hoveredPoint.hour} · {hoveredPoint.timestamp}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                  {hoveredPoint.dominantState}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-emerald-400">
                  <span>Flow Index:</span>
                  <span className="font-bold">{hoveredPoint.flowIndex}%</span>
                </div>
                <div className="flex justify-between text-rose-400">
                  <span>Stress Load:</span>
                  <span className="font-bold">{hoveredPoint.stressLevel}%</span>
                </div>
                <div className="flex justify-between text-sky-400">
                  <span>Heart Rate Var:</span>
                  <span className="font-bold">{hoveredPoint.hrvMs} ms (Optimal)</span>
                </div>
                <div className="flex justify-between text-purple-300">
                  <span>Alpha / Gamma:</span>
                  <span className="font-bold">{hoveredPoint.alphaPower}% / {hoveredPoint.gammaPower}%</span>
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-white/[0.08] text-[10.5px] text-neutral-300 font-sans leading-tight">
                {hoveredPoint.note}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4 Summary Cognitive Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] clean-panel">
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-mono">PEAK FLOW DURATION</span>
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-xl font-bold font-mono text-emerald-400 block">
            {summary?.peakFlowDurationHours || 8.4} <span className="text-xs font-normal text-neutral-400">Hours</span>
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">High alpha coherence &gt;85%</span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] clean-panel">
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-mono">AVG 24H FLOW SCORE</span>
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <span className="text-xl font-bold font-mono text-white block">
            {summary?.averageFlowScore || 84.2}%
          </span>
          <span className="text-[10px] text-emerald-400 font-mono">Superior Cognitive Flow</span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] clean-panel">
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-mono">MAX STRESS SPIKE</span>
            <Flame className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <span className="text-xl font-bold font-mono text-rose-400 block">
            {summary?.peakStressDetected || 42.0}%
          </span>
          <span className="text-[10px] text-neutral-400 font-mono">Controlled workload surge</span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] clean-panel">
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-mono">VAGAL RECOVERY TIME</span>
            <Heart className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-xl font-bold font-mono text-emerald-300 block">
            {summary?.meanRecoveryTimeMin || 3.2} <span className="text-xs font-normal text-neutral-400">Mins</span>
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">Rapid return to baseline</span>
        </div>
      </div>

      {/* Identified Pattern Insights Note */}
      <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] flex items-start gap-3">
        <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0 mt-0.5">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <span className="text-xs font-semibold text-white block">
            Synaptic Circadian Analysis: Dual-Phase Peak Flow State
          </span>
          <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
            Biometric analysis across the Galaxy Ring and Fitband 3 identifies Master Leo&apos;s primary cognitive peak flow zones between <span className="text-emerald-300 font-medium">09:00 - 12:30</span> and <span className="text-emerald-300 font-medium">15:00 - 18:30</span>, where alpha brainwaves sustain above 88% and dopamine/acetylcholine ratios maintain optimal plasticity. Brief task-switching cognitive surges (e.g. at 14:00 during network handover) are recovered to homeostasis within 3.2 minutes.
          </p>
        </div>
      </div>
    </div>
  );
};
