import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  Heart, 
  Brain, 
  Activity, 
  Info, 
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface DataPoint {
  time: string;
  hrv: number;       // RMSSD in ms (e.g. 45 - 85)
  neuralExertion: number; // 0 - 100%
  flowScore: number; // 0 - 100%
}

export const HrvNeuralOverlayChart: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);

  // 24-Hour Timeline Data (2-hour intervals)
  const chartData: DataPoint[] = [
    { time: '00:00', hrv: 78, neuralExertion: 22, flowScore: 84 },
    { time: '02:00', hrv: 86, neuralExertion: 14, flowScore: 92 },
    { time: '04:00', hrv: 91, neuralExertion: 12, flowScore: 95 },
    { time: '06:00', hrv: 82, neuralExertion: 28, flowScore: 80 },
    { time: '08:00', hrv: 74, neuralExertion: 55, flowScore: 78 },
    { time: '10:00', hrv: 68, neuralExertion: 82, flowScore: 88 },
    { time: '12:00', hrv: 61, neuralExertion: 79, flowScore: 75 },
    { time: '14:00', hrv: 54, neuralExertion: 92, flowScore: 70 },
    { time: '16:00', hrv: 62, neuralExertion: 86, flowScore: 82 },
    { time: '18:00', hrv: 70, neuralExertion: 64, flowScore: 86 },
    { time: '20:00', hrv: 75, neuralExertion: 48, flowScore: 89 },
    { time: '22:00', hrv: 80, neuralExertion: 32, flowScore: 91 },
  ];

  useEffect(() => {
    if (!svgRef.current) return;

    const width = 640;
    const height = 220;
    const margin = { top: 25, right: 45, bottom: 30, left: 45 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scalePoint()
      .domain(chartData.map(d => d.time))
      .range([0, innerWidth])
      .padding(0.1);

    // Left Y Scale: HRV (30 to 100 ms)
    const yScaleHrv = d3.scaleLinear()
      .domain([30, 100])
      .range([innerHeight, 0]);

    // Right Y Scale: Neural Exertion (0 to 100 %)
    const yScaleExertion = d3.scaleLinear()
      .domain([0, 100])
      .range([innerHeight, 0]);

    // Defs & Gradients
    const defs = svg.append('defs');

    // HRV Gradient
    const hrvGrad = defs.append('linearGradient')
      .attr('id', 'hrvOverlayGrad')
      .attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    hrvGrad.append('stop').attr('offset', '0%').attr('stop-color', '#34d399').attr('stop-opacity', 0.25);
    hrvGrad.append('stop').attr('offset', '100%').attr('stop-color', '#34d399').attr('stop-opacity', 0.0);

    // Exertion Gradient
    const exertionGrad = defs.append('linearGradient')
      .attr('id', 'exertionOverlayGrad')
      .attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    exertionGrad.append('stop').attr('offset', '0%').attr('stop-color', '#a855f7').attr('stop-opacity', 0.2);
    exertionGrad.append('stop').attr('offset', '100%').attr('stop-color', '#a855f7').attr('stop-opacity', 0.0);

    // Horizontal Grid Lines
    g.selectAll('.grid-line')
      .data(yScaleExertion.ticks(4))
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', d => yScaleExertion(d))
      .attr('y2', d => yScaleExertion(d))
      .attr('stroke', 'rgba(255, 255, 255, 0.05)')
      .attr('stroke-dasharray', '2 2');

    // HRV Area
    const hrvArea = d3.area<DataPoint>()
      .x(d => xScale(d.time) || 0)
      .y0(innerHeight)
      .y1(d => yScaleHrv(d.hrv))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(chartData)
      .attr('fill', 'url(#hrvOverlayGrad)')
      .attr('d', hrvArea);

    // Neural Exertion Area
    const exertionArea = d3.area<DataPoint>()
      .x(d => xScale(d.time) || 0)
      .y0(innerHeight)
      .y1(d => yScaleExertion(d.neuralExertion))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(chartData)
      .attr('fill', 'url(#exertionOverlayGrad)')
      .attr('d', exertionArea);

    // HRV Line (Emerald)
    const hrvLine = d3.line<DataPoint>()
      .x(d => xScale(d.time) || 0)
      .y(d => yScaleHrv(d.hrv))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(chartData)
      .attr('fill', 'none')
      .attr('stroke', '#34d399')
      .attr('stroke-width', 2.2)
      .attr('d', hrvLine);

    // Neural Exertion Line (Purple)
    const exertionLine = d3.line<DataPoint>()
      .x(d => xScale(d.time) || 0)
      .y(d => yScaleExertion(d.neuralExertion))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(chartData)
      .attr('fill', 'none')
      .attr('stroke', '#c084fc')
      .attr('stroke-width', 2.2)
      .attr('d', exertionLine);

    // Data dots
    chartData.forEach(d => {
      const x = xScale(d.time) || 0;
      const yHrv = yScaleHrv(d.hrv);
      const yExertion = yScaleExertion(d.neuralExertion);

      // HRV Dot
      g.append('circle')
        .attr('cx', x)
        .attr('cy', yHrv)
        .attr('r', 3.5)
        .attr('fill', '#34d399')
        .attr('stroke', '#090d16')
        .attr('stroke-width', 1.5)
        .attr('cursor', 'pointer')
        .on('mouseenter', () => setHoveredPoint(d));

      // Exertion Dot
      g.append('circle')
        .attr('cx', x)
        .attr('cy', yExertion)
        .attr('r', 3.5)
        .attr('fill', '#c084fc')
        .attr('stroke', '#090d16')
        .attr('stroke-width', 1.5)
        .attr('cursor', 'pointer')
        .on('mouseenter', () => setHoveredPoint(d));
    });

    // X Axis Labels
    g.selectAll('.x-label')
      .data(chartData)
      .enter()
      .append('text')
      .attr('x', d => xScale(d.time) || 0)
      .attr('y', innerHeight + 18)
      .attr('text-anchor', 'middle')
      .attr('fill', '#71717a')
      .attr('font-size', '10px')
      .attr('font-family', 'ui-monospace, monospace')
      .text(d => d.time);

    // Left Y Axis Title (HRV)
    g.append('text')
      .attr('x', 0)
      .attr('y', -8)
      .attr('fill', '#34d399')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', 'bold')
      .text('HRV (RMSSD ms)');

    // Right Y Axis Title (Neural Exertion)
    g.append('text')
      .attr('x', innerWidth)
      .attr('y', -8)
      .attr('text-anchor', 'end')
      .attr('fill', '#c084fc')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', 'bold')
      .text('NEURAL EXERTION (%)');

  }, [chartData]);

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-emerald-400" />
            <Brain className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-semibold text-white">
              24-Hour Heart Rate Variability (HRV) &amp; Neural Exertion Dual-Overlay
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            D3 dual-axis spline correlating Master Leo&apos;s physical parasympathetic autonomic tone against mental cognitive exertion.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
            HRV (Fitband 3)
          </span>
          <span className="flex items-center gap-1.5 text-purple-400">
            <span className="w-2.5 h-0.5 bg-purple-400 inline-block" />
            Neural Exertion (BCI)
          </span>
        </div>
      </div>

      {/* D3 Chart Viewport */}
      <div className="w-full flex items-center justify-center overflow-x-auto py-1">
        <svg ref={svgRef} viewBox="0 0 640 220" className="w-full h-auto max-h-[220px]" />
      </div>

      {/* Hover or Current Point Summary */}
      <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-neutral-300">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span>
            {hoveredPoint ? `Selected Time: ${hoveredPoint.time}` : 'Peak Flow Correlation (Current 24h Average)'}
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px]">
          <div>
            <span className="text-neutral-500 mr-1.5">HRV:</span>
            <span className="text-emerald-400 font-semibold">
              {hoveredPoint ? hoveredPoint.hrv : 74} ms
            </span>
          </div>
          <div>
            <span className="text-neutral-500 mr-1.5">EXERTION:</span>
            <span className="text-purple-400 font-semibold">
              {hoveredPoint ? hoveredPoint.neuralExertion : 64}%
            </span>
          </div>
          <div>
            <span className="text-neutral-500 mr-1.5">AUTONOMIC RESILIENCE:</span>
            <span className="text-sky-300 font-semibold">HIGH FLOW</span>
          </div>
        </div>
      </div>
    </div>
  );
};
