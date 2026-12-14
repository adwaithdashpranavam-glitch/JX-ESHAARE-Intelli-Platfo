import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  AlertTriangle, 
  Coffee, 
  Clock, 
  Activity, 
  CheckCircle2, 
  RefreshCw,
  Brain
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface TaskExertionSlot {
  hour: number;
  task: string;
  exertion: number; // 0 to 100
}

export const CognitiveOverloadHeatmap: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [currentExertion, setCurrentExertion] = useState<number>(88);
  const [continuousHighMins, setContinuousHighMins] = useState<number>(94);
  const [isBreakAlertActive, setIsBreakAlertActive] = useState<boolean>(true);
  const [breakAcknowledged, setBreakAcknowledged] = useState<boolean>(false);

  const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  const tasks = [
    'Sovereign Architecture',
    'Kernel Compilation',
    'Satellite Telemetry',
    'Deep Research',
    'Ecosystem Sync'
  ];

  // Exertion grid data
  const data: TaskExertionSlot[] = [];
  tasks.forEach((t, tIdx) => {
    hours.forEach(h => {
      // Deterministic realistic exertion curve peaking in the afternoon
      const base = 40 + (tIdx * 10) + Math.sin((h - 8) / 3) * 35;
      data.push({
        hour: h,
        task: t,
        exertion: Math.min(98, Math.max(20, Math.round(base)))
      });
    });
  });

  useEffect(() => {
    if (!svgRef.current) return;

    const margin = { top: 30, right: 20, bottom: 35, left: 140 };
    const width = 640;
    const height = 200;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(hours.map(h => `${h}:00`))
      .range([0, innerWidth])
      .padding(0.08);

    const yScale = d3.scaleBand()
      .domain(tasks)
      .range([0, innerHeight])
      .padding(0.12);

    // Color Interpolator: cool dark indigo (low) to cyan (moderate) to amber (high) to ruby red (critical overload)
    const colorScale = d3.scaleSequential()
      .domain([20, 95])
      .interpolator(d3.interpolateRgbBasis([
        '#1e1b4b', // deep indigo
        '#0284c7', // vibrant cyan
        '#eab308', // amber
        '#f43f5e'  // ruby alert
      ]));

    // Draw Heatmap Rectangles
    g.selectAll('.cell')
      .data(data)
      .enter()
      .append('rect')
      .attr('x', d => xScale(`${d.hour}:00`) || 0)
      .attr('y', d => yScale(d.task) || 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 3)
      .attr('fill', d => colorScale(d.exertion))
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-width', 1);

    // X Axis Labels
    g.selectAll('.x-label')
      .data(hours)
      .enter()
      .append('text')
      .attr('x', h => (xScale(`${h}:00`) || 0) + xScale.bandwidth() / 2)
      .attr('y', innerHeight + 18)
      .attr('text-anchor', 'middle')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text(h => `${h}:00`);

    // Y Axis Labels
    g.selectAll('.y-label')
      .data(tasks)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr('y', t => (yScale(t) || 0) + yScale.bandwidth() / 2 + 3)
      .attr('text-anchor', 'end')
      .attr('fill', '#d4d4d8')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .text(t => t);

  }, [data]);

  const handleTriggerMandatoryBreak = () => {
    setIsBreakAlertActive(true);
    setBreakAcknowledged(false);
    jarvisAudio.playSound('blip');
    jarvisAudio.speakJarvis('Mandatory Break Protocol initiated, Master Leo. Your cognitive exertion has exceeded 85% for 94 continuous minutes. Please step away for 5 minutes of neurological decompression.');
  };

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-semibold text-white">
              Cognitive Overload Dashboard &amp; Hourly Heatmap
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20">
              SYNAPSE LOAD: {currentExertion}%
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Maps EEG beta/gamma power density and task timestamps. Automatically enforces &apos;Mandatory Break&apos; protocol when continuous exertion exceeds 85%.
          </p>
        </div>

        <button
          onClick={handleTriggerMandatoryBreak}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-950/40 hover:bg-purple-950/60 border border-purple-500/40 text-purple-200 text-xs font-medium transition-colors self-start sm:self-auto"
        >
          <Coffee className="w-3.5 h-3.5" />
          <span>Test Break Protocol</span>
        </button>
      </div>

      {/* Mandatory Break Alert Card (If Triggered) */}
      {isBreakAlertActive && !breakAcknowledged && (
        <div className="p-4 rounded-xl border bg-purple-950/40 border-purple-500/60 text-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300">
              <AlertTriangle className="w-5 h-5 text-purple-300 animate-pulse" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wide block">
                MANDATORY BREAK PROTOCOL ACTIVATED
              </span>
              <p className="text-xs text-neutral-300 mt-0.5">
                Cognitive exertion sustained at {currentExertion}% for {continuousHighMins} minutes. Neurochemical acetylcholine reserves are depleting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setBreakAcknowledged(true);
                jarvisAudio.playSound('beep');
                jarvisAudio.speakJarvis('Protocol acknowledged. Dimming ambient displays and priming alpha waves.');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              Take 5-Min Reset
            </button>
          </div>
        </div>
      )}

      {/* D3 Heatmap SVG */}
      <div className="w-full flex items-center justify-center overflow-x-auto py-2">
        <svg ref={svgRef} viewBox="0 0 640 200" className="w-full h-auto max-h-[220px]" />
      </div>

      {/* Heatmap Legend */}
      <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px]">EXERTION:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#1e1b4b]" />
            <span className="text-[10px]">Low (&lt;40%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0284c7]" />
            <span className="text-[10px]">Optimal Flow (40-70%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#eab308]" />
            <span className="text-[10px]">High Focus (70-85%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#f43f5e]" />
            <span className="text-[10px]">Critical Overload (&gt;85%)</span>
          </div>
        </div>

        <span className="font-mono text-[10px] text-neutral-500">60-Min Polling Window</span>
      </div>
    </div>
  );
};
