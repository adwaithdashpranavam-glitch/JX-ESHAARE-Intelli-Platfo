import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { 
  Brain, 
  Calendar, 
  TrendingUp, 
  Activity, 
  Sparkles, 
  Download, 
  CheckCircle2, 
  Camera, 
  Clock, 
  Zap, 
  Cpu, 
  Laptop, 
  Smartphone, 
  Database,
  ArrowRight
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { NeuroState } from './NeuroTransmitterHub';

export interface DailyNeuralSnapshot {
  id: string;
  dayNumber: number; // 1 to 30
  dateString: string; // e.g. "Oct 26"
  fullDate: string;   // e.g. "2026-10-26"
  focusState: string;
  flowScore: number;       // 0-100
  cognitiveExertion: number; // 0-100
  dominantBand: 'GAMMA' | 'BETA' | 'ALPHA' | 'THETA';
  dominantFreq: string;
  peakHours: string;       // e.g. "09:30 - 13:45 GST"
  directivesExecuted: number;
  activeWorkstations: string[];
  systemLoadGb: number;
  kyberRotations: number;
  summaryNotes: string;
}

interface NeuralMemoryArchiveProps {
  currentNeuroState: NeuroState;
}

export const NeuralMemoryArchive: React.FC<NeuralMemoryArchiveProps> = ({
  currentNeuroState
}) => {
  const chartRef = useRef<SVGSVGElement | null>(null);

  // Generate 30 days of realistic historical data for Master Leo
  const generateInitialArchive = (): DailyNeuralSnapshot[] => {
    const snapshots: DailyNeuralSnapshot[] = [];
    const focusTitles = [
      'Deep Sovereign Kernel Architecture',
      'Orbital Satellite NTN Handshake',
      'Post-Quantum Kyber-1024 Mesh Sync',
      'Super-Intelligent Code Mode LLVM Build',
      'Galaxy Ring & Fitband 3 Biometric Entrainment',
      'Central Server Cloud SQL Interconnect',
      'Autonomous Proactive Cache Pre-fetching',
      'Sovereign Latency Guard Calibration',
      'High-Speed Gamma Problem Solving',
      'Restorative Flow State & Alpha Entrainment'
    ];

    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateString = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullDate = d.toISOString().split('T')[0];

      // Realistic cyclical variance
      const cycle = Math.sin((30 - i) / 2.5);
      const flowScore = Math.min(98, Math.max(68, Math.round(84 + cycle * 10 + (i % 3))));
      const cognitiveExertion = Math.min(95, Math.max(30, Math.round(62 + Math.cos(i) * 22)));
      const dominantBand: 'GAMMA' | 'BETA' | 'ALPHA' | 'THETA' = 
        flowScore > 88 ? 'GAMMA' : flowScore > 78 ? 'ALPHA' : 'BETA';

      const dominantFreq = dominantBand === 'GAMMA' ? '42.3 Hz' : dominantBand === 'ALPHA' ? '10.5 Hz' : '22.1 Hz';
      const focusIndex = (30 - i) % focusTitles.length;

      snapshots.push({
        id: `snap-${30 - i}`,
        dayNumber: 30 - i,
        dateString,
        fullDate,
        focusState: focusTitles[focusIndex],
        flowScore,
        cognitiveExertion,
        dominantBand,
        dominantFreq,
        peakHours: '09:30 — 14:15 GST',
        directivesExecuted: Math.round(35 + (flowScore * 0.6)),
        activeWorkstations: ['Lenovo ThinkPad X1 Linux', 'HP Workstation Host', 'Samsung Galaxy S26 Ultra'],
        systemLoadGb: Number((1.8 + (cognitiveExertion * 0.04)).toFixed(1)),
        kyberRotations: Math.round(140 + (flowScore * 0.5)),
        summaryNotes: `Autonomous ecosystem telemetry aligned with Master Leo's directives. Zero biometric anomalies or network drops recorded.`
      });
    }

    return snapshots;
  };

  const [archive, setArchive] = useState<DailyNeuralSnapshot[]>(generateInitialArchive);
  const [selectedSnapshot, setSelectedSnapshot] = useState<DailyNeuralSnapshot>(
    archive[archive.length - 1]
  );
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Capture Current Real-Time Snapshot
  const handleCaptureSnapshot = () => {
    jarvisAudio.playSound('synapse');
    const today = new Date();
    const newSnap: DailyNeuralSnapshot = {
      id: `snap-${Date.now()}`,
      dayNumber: archive.length + 1,
      dateString: today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      fullDate: today.toISOString().split('T')[0],
      focusState: currentNeuroState.currentMentalFocus || 'Active Sovereign Command Directives',
      flowScore: Math.round(currentNeuroState.brainwaves.alpha.power),
      cognitiveExertion: Math.round(currentNeuroState.brainwaves.gamma.power),
      dominantBand: currentNeuroState.brainwaves.gamma.power > currentNeuroState.brainwaves.alpha.power ? 'GAMMA' : 'ALPHA',
      dominantFreq: currentNeuroState.brainwaves.gamma.freq,
      peakHours: `${today.toLocaleTimeString()} Live`,
      directivesExecuted: 42,
      activeWorkstations: ['Lenovo ThinkPad X1 Linux', 'HP Workstation Host', 'Samsung Galaxy S26 Ultra'],
      systemLoadGb: 2.8,
      kyberRotations: 184,
      summaryNotes: `Instant snapshot captured by Master Leo. Subject synaptic fidelity at ${currentNeuroState.thoughtIntentConfidence}%.`
    };

    setArchive(prev => [...prev.slice(1), newSnap]);
    setSelectedSnapshot(newSnap);
    setSaveSuccessMsg('Neural memory snapshot captured and persisted to archive.');
    jarvisAudio.speakJarvis('Neural memory snapshot archived for Master Leo. Flow index and system parameters committed to 30-day timeline.');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  // D3 Spline Chart Rendering
  useEffect(() => {
    if (!chartRef.current || archive.length === 0) return;

    const width = 640;
    const height = 180;
    const margin = { top: 20, right: 35, bottom: 25, left: 35 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(chartRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale
    const xScale = d3.scalePoint()
      .domain(archive.map(d => d.dateString))
      .range([0, innerWidth])
      .padding(0.1);

    // Y Scale (0 to 100)
    const yScale = d3.scaleLinear()
      .domain([30, 100])
      .range([innerHeight, 0]);

    // Gradient definitions
    const defs = svg.append('defs');

    // Flow Area Grad
    const flowGrad = defs.append('linearGradient')
      .attr('id', 'flowArchGrad')
      .attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    flowGrad.append('stop').attr('offset', '0%').attr('stop-color', '#34d399').attr('stop-opacity', 0.25);
    flowGrad.append('stop').attr('offset', '100%').attr('stop-color', '#34d399').attr('stop-opacity', 0.0);

    // Exertion Area Grad
    const exertGrad = defs.append('linearGradient')
      .attr('id', 'exertArchGrad')
      .attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    exertGrad.append('stop').attr('offset', '0%').attr('stop-color', '#818cf8').attr('stop-opacity', 0.15);
    exertGrad.append('stop').attr('offset', '100%').attr('stop-color', '#818cf8').attr('stop-opacity', 0.0);

    // Horizontal grid
    g.selectAll('.grid-line')
      .data(yScale.ticks(4))
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', 'rgba(255, 255, 255, 0.05)')
      .attr('stroke-dasharray', '2 2');

    // Area Paths
    const flowArea = d3.area<DailyNeuralSnapshot>()
      .x(d => xScale(d.dateString) || 0)
      .y0(innerHeight)
      .y1(d => yScale(d.flowScore))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(archive)
      .attr('fill', 'url(#flowArchGrad)')
      .attr('d', flowArea);

    // Flow Line
    const flowLine = d3.line<DailyNeuralSnapshot>()
      .x(d => xScale(d.dateString) || 0)
      .y(d => yScale(d.flowScore))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(archive)
      .attr('fill', 'none')
      .attr('stroke', '#34d399')
      .attr('stroke-width', 2)
      .attr('d', flowLine);

    // Exertion Line
    const exertLine = d3.line<DailyNeuralSnapshot>()
      .x(d => xScale(d.dateString) || 0)
      .y(d => yScale(d.cognitiveExertion))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(archive)
      .attr('fill', 'none')
      .attr('stroke', '#818cf8')
      .attr('stroke-width', 1.8)
      .attr('stroke-dasharray', '3 2')
      .attr('d', exertLine);

    // Data dots (every 3rd day to prevent clutter, plus selected day)
    archive.forEach((d, idx) => {
      const isSelected = selectedSnapshot.id === d.id;
      const isKeyPoint = idx % 3 === 0 || idx === archive.length - 1 || isSelected;

      if (isKeyPoint) {
        g.append('circle')
          .attr('cx', xScale(d.dateString) || 0)
          .attr('cy', yScale(d.flowScore))
          .attr('r', isSelected ? 5.5 : 3)
          .attr('fill', isSelected ? '#ffffff' : '#34d399')
          .attr('stroke', isSelected ? '#34d399' : '#090d16')
          .attr('stroke-width', isSelected ? 2.5 : 1.5)
          .attr('cursor', 'pointer')
          .on('click', () => {
            setSelectedSnapshot(d);
            jarvisAudio.playSound('blip');
          });
      }
    });

    // X Axis text labels (every 5th day)
    g.selectAll('.x-label')
      .data(archive.filter((_, idx) => idx % 5 === 0 || idx === archive.length - 1))
      .enter()
      .append('text')
      .attr('x', d => xScale(d.dateString) || 0)
      .attr('y', innerHeight + 16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .text(d => d.dateString);

  }, [archive, selectedSnapshot]);

  // Aggregate Metrics
  const avgFlow = Math.round(archive.reduce((acc, c) => acc + c.flowScore, 0) / archive.length);
  const totalDirectives = archive.reduce((acc, c) => acc + c.directivesExecuted, 0);

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold text-white">
              Neural Memory Archive (30-Day Long-Term Analysis)
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              30 SNAPSHOTS STORED
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Historical cognitive states, synaptic flow index, and synchronized workstation telemetry dedicated to Master Leo (Adwaith Das).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={handleCaptureSnapshot}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Take Snapshot Now</span>
          </button>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Aggregate Productivity Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-500 font-mono block">30-DAY MEAN FLOW</span>
          <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
            {avgFlow}% <span className="text-xs font-normal text-neutral-400">Optimal</span>
          </span>
          <span className="text-[10px] text-neutral-400 block mt-1">+4.2% vs previous cycle</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-500 font-mono block">TOTAL SYNTHESIZED DIRECTIVES</span>
          <span className="text-lg font-bold text-white font-mono mt-0.5">
            {totalDirectives.toLocaleString()} <span className="text-xs font-normal text-neutral-400">actions</span>
          </span>
          <span className="text-[10px] text-emerald-400 block mt-1">100% Sovereign Approved</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-500 font-mono block">PEAK FOCUS WINDOW</span>
          <span className="text-sm font-semibold text-sky-400 font-mono mt-1 block">
            09:30 — 14:15 GST
          </span>
          <span className="text-[10px] text-neutral-400 block mt-1">High Acetylcholine &amp; Dopamine</span>
        </div>

        <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
          <span className="text-[10px] text-neutral-500 font-mono block">NEURAL FATIGUE RISK</span>
          <span className="text-sm font-semibold text-emerald-400 font-mono mt-1 block">
            LOW (PROTECTED)
          </span>
          <span className="text-[10px] text-neutral-400 block mt-1">Mandatory Break Guard Armed</span>
        </div>
      </div>

      {/* D3 30-Day Trend Chart */}
      <div className="p-4 rounded-xl bg-black/30 border border-white/[0.06] space-y-2">
        <div className="flex items-center justify-between text-xs pb-1">
          <span className="font-medium text-white">30-Day Longitudinal Productivity Curve</span>
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
              Flow Index (%)
            </span>
            <span className="flex items-center gap-1.5 text-indigo-400">
              <span className="w-2.5 h-0.5 bg-indigo-400 inline-block" />
              Cognitive Exertion (%)
            </span>
          </div>
        </div>

        <div className="w-full flex items-center justify-center overflow-x-auto">
          <svg ref={chartRef} viewBox="0 0 640 180" className="w-full h-auto max-h-[190px]" />
        </div>
      </div>

      {/* 30-Day Heatmap Grid (Click to Select Snapshot) */}
      <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-neutral-300">30-Day Synaptic Calendar Matrix</span>
          <span className="text-[11px] text-neutral-500 font-mono">Select any day to inspect full telemetry</span>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-15 gap-1.5 pt-1">
          {archive.map((snap) => {
            const isSelected = selectedSnapshot.id === snap.id;
            return (
              <button
                key={snap.id}
                onClick={() => {
                  setSelectedSnapshot(snap);
                  jarvisAudio.playSound('blip');
                }}
                className={`p-1.5 rounded-lg border text-center transition-all ${
                  isSelected
                    ? 'bg-emerald-500/25 border-emerald-400 text-white font-bold ring-1 ring-emerald-400/50'
                    : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.06] text-neutral-400'
                }`}
                title={`${snap.dateString}: ${snap.focusState} (Flow: ${snap.flowScore}%)`}
              >
                <span className="text-[9px] font-mono block truncate">{snap.dateString}</span>
                <span className={`text-[10px] font-mono font-bold block mt-0.5 ${
                  snap.flowScore >= 85 ? 'text-emerald-400' : 'text-sky-300'
                }`}>
                  {snap.flowScore}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Inspector Panel */}
      <div className="clean-panel p-4 rounded-xl border border-emerald-500/30 bg-[#0a101b] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-bold text-white">
              MEMORY SNAPSHOT · {selectedSnapshot.fullDate} ({selectedSnapshot.dateString})
            </span>
          </div>
          <span className="text-[11px] text-emerald-400 font-mono">
            DOMINANT BAND: {selectedSnapshot.dominantBand} ({selectedSnapshot.dominantFreq})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] space-y-1">
            <span className="text-[10px] text-neutral-500 font-mono block">PRIMARY FOCUS STATE</span>
            <span className="font-semibold text-white block mt-0.5">{selectedSnapshot.focusState}</span>
            <span className="text-[11px] text-neutral-400 block mt-1">
              Peak Hours: {selectedSnapshot.peakHours}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] space-y-1">
            <span className="text-[10px] text-neutral-500 font-mono block">ASSOCIATED WORKSTATIONS</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {selectedSnapshot.activeWorkstations.map(ws => (
                <span key={ws} className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.05] border border-white/[0.08] text-neutral-300">
                  {ws.split(' ')[0]} {ws.split(' ')[1]}
                </span>
              ))}
            </div>
            <span className="text-[11px] text-neutral-400 block mt-1">
              System Cache: {selectedSnapshot.systemLoadGb} GB Indexed
            </span>
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] space-y-1">
            <span className="text-[10px] text-neutral-500 font-mono block">SECURITY &amp; DIRECTIVES</span>
            <span className="text-white block font-mono">
              {selectedSnapshot.directivesExecuted} Directives Executed
            </span>
            <span className="text-emerald-400 text-[11px] font-mono block">
              {selectedSnapshot.kyberRotations} Kyber-1024 Rotations Locked
            </span>
          </div>
        </div>

        <p className="text-[11px] text-neutral-400 italic bg-black/30 p-2.5 rounded-lg border border-white/[0.04]">
          &ldquo;{selectedSnapshot.summaryNotes}&rdquo;
        </p>
      </div>
    </div>
  );
};
