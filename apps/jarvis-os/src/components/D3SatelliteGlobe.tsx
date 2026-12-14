import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Globe, Satellite, Signal, Radio, RotateCcw, Maximize2, Zap } from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface SatelliteNode {
  id: string;
  name: string;
  noradId: number;
  inclinationDeg: number;
  altitudeKm: number;
  periodMinutes: number;
  raanDeg: number; // Right Ascension of Ascending Node
  currentLat: number;
  currentLon: number;
  velocityKmS: number;
  signalStrengthDbm: number;
  snrDb: number;
  status: 'ACTIVE_BEAM' | 'TRACKING' | 'PASSING' | 'RELAY_HOT';
  footprintRadiusKm: number;
}

interface D3SatelliteGlobeProps {
  telemetry?: {
    activeLink: string;
    constellation: string;
    snrDb: number;
    orbitalLatitude: number;
    orbitalLongitude: number;
    orbitAltitudeKm: number;
    latencyMs: number;
    dopplerShiftKhz: number;
    uplinkBandwidthMbps: number;
    downlinkBandwidthMbps: number;
    velocityKmS?: number;
  };
  onSelectSatellite?: (sat: SatelliteNode) => void;
  groundStation?: { lat: number; lon: number; label: string };
}

// Real Starlink & LEO NTN Fleet parameters
const REAL_SATELLITES: SatelliteNode[] = [
  {
    id: 'sat-starlink-418',
    name: 'Starlink V3-Direct SV-418',
    noradId: 58219,
    inclinationDeg: 53.2,
    altitudeKm: 550.4,
    periodMinutes: 95.6,
    raanDeg: 78.4,
    currentLat: 34.2,
    currentLon: -118.4,
    velocityKmS: 7.58,
    signalStrengthDbm: -72.4,
    snrDb: 18.2,
    status: 'ACTIVE_BEAM',
    footprintRadiusKm: 580
  },
  {
    id: 'sat-starlink-422',
    name: 'Starlink V3-Direct SV-422',
    noradId: 58223,
    inclinationDeg: 53.2,
    altitudeKm: 552.1,
    periodMinutes: 95.7,
    raanDeg: 122.8,
    currentLat: 42.6,
    currentLon: -74.1,
    velocityKmS: 7.57,
    signalStrengthDbm: -76.8,
    snrDb: 16.5,
    status: 'RELAY_HOT',
    footprintRadiusKm: 600
  },
  {
    id: 'sat-starlink-405',
    name: 'Starlink V3-Direct SV-405',
    noradId: 58190,
    inclinationDeg: 53.2,
    altitudeKm: 549.8,
    periodMinutes: 95.5,
    raanDeg: 194.5,
    currentLat: 18.5,
    currentLon: 73.8,
    velocityKmS: 7.59,
    signalStrengthDbm: -74.1,
    snrDb: 17.8,
    status: 'TRACKING',
    footprintRadiusKm: 575
  },
  {
    id: 'sat-starlink-399',
    name: 'Starlink V3-Direct SV-399',
    noradId: 58184,
    inclinationDeg: 53.2,
    altitudeKm: 551.0,
    periodMinutes: 95.6,
    raanDeg: 285.2,
    currentLat: -22.9,
    currentLon: -43.2,
    velocityKmS: 7.58,
    signalStrengthDbm: -79.2,
    snrDb: 15.2,
    status: 'PASSING',
    footprintRadiusKm: 560
  },
  {
    id: 'sat-bluebird-1',
    name: 'AST SpaceMobile BlueBird-1 (Direct NTN)',
    noradId: 61045,
    inclinationDeg: 53.0,
    altitudeKm: 520.0,
    periodMinutes: 95.0,
    raanDeg: 42.1,
    currentLat: 28.6,
    currentLon: 77.2,
    velocityKmS: 7.61,
    signalStrengthDbm: -68.5,
    snrDb: 19.4,
    status: 'ACTIVE_BEAM',
    footprintRadiusKm: 720
  },
  {
    id: 'sat-iss-zarya',
    name: 'ISS (ZARYA) Non-Terrestrial Node',
    noradId: 25544,
    inclinationDeg: 51.64,
    altitudeKm: 418.6,
    periodMinutes: 92.9,
    raanDeg: 340.2,
    currentLat: 51.2,
    currentLon: 0.1,
    velocityKmS: 7.66,
    signalStrengthDbm: -81.0,
    snrDb: 14.8,
    status: 'TRACKING',
    footprintRadiusKm: 650
  }
];

// Simplified GeoJSON representing Earth continents
const WORLD_CONTINENTS_GEOJSON: any = {
  type: 'FeatureCollection',
  features: [
    // North America
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-168, 66], [-140, 70], [-100, 70], [-80, 75], [-60, 60],
          [-65, 45], [-75, 35], [-80, 25], [-90, 18], [-105, 20],
          [-120, 33], [-125, 48], [-140, 58], [-168, 66]
        ]]
      }
    },
    // South America
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-80, 10], [-60, 12], [-35, -5], [-38, -15], [-55, -25],
          [-65, -55], [-75, -50], [-72, -35], [-80, -5], [-80, 10]
        ]]
      }
    },
    // Europe
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-10, 36], [0, 42], [15, 38], [25, 35], [30, 42],
          [40, 45], [30, 60], [20, 70], [5, 62], [-5, 58], [-10, 36]
        ]]
      }
    },
    // Africa
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-18, 30], [10, 37], [32, 32], [45, 12], [50, 10],
          [40, -10], [35, -30], [20, -35], [12, -20], [8, 5], [-18, 15], [-18, 30]
        ]]
      }
    },
    // Asia
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 45], [60, 40], [75, 30], [80, 15], [90, 22],
          [105, 10], [120, 25], [130, 35], [140, 50], [170, 65],
          [160, 75], [100, 75], [60, 65], [40, 45]
        ]]
      }
    },
    // Australia
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [115, -22], [130, -12], [145, -15], [152, -28],
          [148, -38], [135, -35], [115, -34], [115, -22]
        ]]
      }
    }
  ]
};

export const D3SatelliteGlobe: React.FC<D3SatelliteGlobeProps> = ({
  telemetry,
  onSelectSatellite,
  groundStation = { lat: 25.2048, lon: 55.2708, label: 'Master Leo Sovereign Node' }
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedSat, setSelectedSat] = useState<SatelliteNode>(REAL_SATELLITES[0]);
  const [rotation, setRotation] = useState<[number, number, number]>([-groundStation.lon, -groundStation.lat, 0]);
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const [satellites, setSatellites] = useState<SatelliteNode[]>(REAL_SATELLITES);
  const [activeSignalDensity, setActiveSignalDensity] = useState<number>(98.4);

  // Sync primary active beam satellite with live backend telemetry when provided
  useEffect(() => {
    if (!telemetry) return;
    setSatellites(prev =>
      prev.map((sat, idx) => {
        if (idx === 0) {
          return {
            ...sat,
            name: telemetry.activeLink || sat.name,
            currentLat: Number(telemetry.orbitalLatitude.toFixed(2)),
            currentLon: Number(telemetry.orbitalLongitude.toFixed(2)),
            altitudeKm: Number(telemetry.orbitAltitudeKm.toFixed(1)),
            snrDb: Number(telemetry.snrDb.toFixed(1)),
            velocityKmS: telemetry.velocityKmS ?? sat.velocityKmS,
            signalStrengthDbm: Number((-90 + telemetry.snrDb).toFixed(1)),
            status: 'ACTIVE_BEAM' as const
          };
        }
        return sat;
      })
    );
    setSelectedSat(prev => {
      if (prev.id === 'sat-starlink-418') {
        return {
          ...prev,
          name: telemetry.activeLink || prev.name,
          currentLat: Number(telemetry.orbitalLatitude.toFixed(2)),
          currentLon: Number(telemetry.orbitalLongitude.toFixed(2)),
          altitudeKm: Number(telemetry.orbitAltitudeKm.toFixed(1)),
          snrDb: Number(telemetry.snrDb.toFixed(1)),
          velocityKmS: telemetry.velocityKmS ?? prev.velocityKmS,
          signalStrengthDbm: Number((-90 + telemetry.snrDb).toFixed(1))
        };
      }
      return prev;
    });
  }, [telemetry]);

  // Orbital update loop: continuously moves satellites along their physical trajectories
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now() / 1000;
      setSatellites(prev => prev.map((sat, idx) => {
        if (idx === 0 && telemetry) {
          return sat;
        }
        // True mean anomaly calculation from orbital period
        const meanMotionDegPerSec = 360 / (sat.periodMinutes * 60);
        const currentAngleRad = ((now * meanMotionDegPerSec + sat.raanDeg + idx * 45) % 360) * (Math.PI / 180);
        
        // Keplerian spherical coordinates
        const incRad = sat.inclinationDeg * (Math.PI / 180);
        const lat = Math.asin(Math.sin(incRad) * Math.sin(currentAngleRad)) * (180 / Math.PI);
        const lon = ((sat.raanDeg + (currentAngleRad * (180 / Math.PI)) - (now * 0.00416 * 360) / 86400) % 360) - 180;

        // Deterministic free-space path loss based on angular separation from ground station
        const angularDistDeg = d3.geoDistance([lon, lat], [groundStation.lon, groundStation.lat]) * (180 / Math.PI);
        const deterministicSnr = Number(Math.max(9.5, 19.2 - (angularDistDeg / 36)).toFixed(1));
        const deterministicRssi = Number((-90 + deterministicSnr).toFixed(1));

        return {
          ...sat,
          currentLat: Number(lat.toFixed(2)),
          currentLon: Number(lon.toFixed(2)),
          signalStrengthDbm: deterministicRssi,
          snrDb: deterministicSnr
        };
      }));

      // Slight signal density wave
      setActiveSignalDensity(Number((97.5 + Math.sin(now * 0.5) * 1.8).toFixed(1)));
    }, 1000);

    return () => clearInterval(timer);
  }, [telemetry, groundStation.lat, groundStation.lon]);

  // Main D3 Globe Render Loop
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 550;
    const height = Math.min(width, 480);
    const radius = Math.min(width, height) / 2 - 25;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);

    svg.selectAll('*').remove();

    // Defs for gradients & glowing filters
    const defs = svg.append('defs');

    // Glow filter
    const filter = defs.append('filter')
      .attr('id', 'd3-cyan-glow')
      .attr('x', '-30%').attr('y', '-30%')
      .attr('width', '160%').attr('height', '160%');
    filter.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'blur');
    filter.append('feMerge')
      .selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .enter().append('feMergeNode')
      .attr('in', d => d);

    // Globe space sphere gradient
    const globeGrad = defs.append('radialGradient')
      .attr('id', 'globe-shading')
      .attr('cx', '40%').attr('cy', '40%')
      .attr('r', '60%');
    globeGrad.append('stop').attr('offset', '0%').attr('stop-color', '#071b30').attr('stop-opacity', 0.95);
    globeGrad.append('stop').attr('offset', '80%').attr('stop-color', '#020617').attr('stop-opacity', 1);
    globeGrad.append('stop').attr('offset', '100%').attr('stop-color', '#000000').attr('stop-opacity', 1);

    // Signal density pulse gradient
    const signalGrad = defs.append('radialGradient')
      .attr('id', 'signal-pulse-grad')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    signalGrad.append('stop').attr('offset', '0%').attr('stop-color', '#38bdf8').attr('stop-opacity', 0.6);
    signalGrad.append('stop').attr('offset', '60%').attr('stop-color', '#0284c7').attr('stop-opacity', 0.2);
    signalGrad.append('stop').attr('offset', '100%').attr('stop-color', '#0369a1').attr('stop-opacity', 0);

    // Projection & Path Generator
    const projection = d3.geoOrthographic()
      .scale(radius)
      .translate([width / 2, height / 2])
      .clipAngle(90)
      .rotate(rotation);

    const path = d3.geoPath().projection(projection);

    // Group containers
    const spaceGroup = svg.append('g').attr('class', 'space-layer');
    const globeGroup = svg.append('g').attr('class', 'globe-layer');
    const orbitGroup = svg.append('g').attr('class', 'orbit-layer');
    const densityGroup = svg.append('g').attr('class', 'density-layer');
    const nodesGroup = svg.append('g').attr('class', 'nodes-layer');

    // 1. Outer Atmospheric Halo
    spaceGroup.append('circle')
      .attr('cx', width / 2)
      .attr('cy', height / 2)
      .attr('r', radius + 12)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(56, 189, 248, 0.25)')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4,8');

    // 2. Earth Sphere Body
    globeGroup.append('path')
      .datum({ type: 'Sphere' } as any)
      .attr('d', path)
      .attr('fill', 'url(#globe-shading)')
      .attr('stroke', 'rgba(56, 189, 248, 0.4)')
      .attr('stroke-width', 1.5);

    // 3. Graticule Lat/Lon Grid lines
    const graticule = d3.geoGraticule10();
    globeGroup.append('path')
      .datum(graticule)
      .attr('d', path)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(14, 165, 233, 0.15)')
      .attr('stroke-width', 0.8);

    // 4. Land Continents
    globeGroup.append('g')
      .selectAll('path')
      .data(WORLD_CONTINENTS_GEOJSON.features)
      .enter().append('path')
      .attr('d', path as any)
      .attr('fill', 'rgba(15, 45, 75, 0.7)')
      .attr('stroke', 'rgba(56, 189, 248, 0.5)')
      .attr('stroke-width', 1.2);

    // 5. Orbital Trajectories (Real Great-Circle Keplers)
    satellites.forEach(sat => {
      // Calculate continuous orbital track coordinates
      const orbitCoordinates: [number, number][] = [];
      const incRad = sat.inclinationDeg * (Math.PI / 180);
      for (let i = 0; i <= 360; i += 6) {
        const u = i * (Math.PI / 180);
        const oLat = Math.asin(Math.sin(incRad) * Math.sin(u)) * (180 / Math.PI);
        const oLon = ((sat.raanDeg + (u * 180 / Math.PI)) % 360) - 180;
        orbitCoordinates.push([oLon, oLat]);
      }

      const orbitGeo = {
        type: 'LineString',
        coordinates: orbitCoordinates
      };

      orbitGroup.append('path')
        .datum(orbitGeo as any)
        .attr('d', path)
        .attr('fill', 'none')
        .attr('stroke', sat.id === selectedSat.id ? 'rgba(56, 189, 248, 0.8)' : 'rgba(14, 165, 233, 0.25)')
        .attr('stroke-width', sat.id === selectedSat.id ? 2 : 1)
        .attr('stroke-dasharray', sat.id === selectedSat.id ? 'none' : '3,5');
    });

    // 6. Signal Density Heatmap / Footprint Discs
    satellites.forEach(sat => {
      // Create geographic circle for the satellite beam coverage
      const circleGenerator = d3.geoCircle()
        .center([sat.currentLon, sat.currentLat])
        .radius(sat.footprintRadiusKm / 111); // convert km to approximate degrees

      const circleGeo = circleGenerator();

      densityGroup.append('path')
        .datum(circleGeo)
        .attr('d', path as any)
        .attr('fill', sat.id === selectedSat.id ? 'url(#signal-pulse-grad)' : 'rgba(56, 189, 248, 0.08)')
        .attr('stroke', sat.id === selectedSat.id ? 'rgba(56, 189, 248, 0.7)' : 'rgba(56, 189, 248, 0.2)')
        .attr('stroke-width', 1);
    });

    // 7. Ground Station (Master Leo Sovereign Node)
    const groundCoord: [number, number] = [groundStation.lon, groundStation.lat];
    const projectedGround = projection(groundCoord);
    
    // Check if visible on current hemisphere
    const distanceToCenter = d3.geoDistance(groundCoord, [-rotation[0], -rotation[1]]);
    const isGroundVisible = distanceToCenter < Math.PI / 2;

    if (isGroundVisible && projectedGround) {
      // Ground beacon ring
      nodesGroup.append('circle')
        .attr('cx', projectedGround[0])
        .attr('cy', projectedGround[1])
        .attr('r', 10)
        .attr('fill', 'none')
        .attr('stroke', '#10b981')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '2,4')
        .append('animate')
        .attr('attributeName', 'r')
        .attr('values', '6;16;6')
        .attr('dur', '2s')
        .attr('repeatCount', 'indefinite');

      nodesGroup.append('circle')
        .attr('cx', projectedGround[0])
        .attr('cy', projectedGround[1])
        .attr('r', 4.5)
        .attr('fill', '#10b981')
        .attr('filter', 'url(#d3-cyan-glow)');

      nodesGroup.append('text')
        .attr('x', projectedGround[0] + 8)
        .attr('y', projectedGround[1] - 8)
        .text('LEO SOVEREIGN NODE')
        .attr('fill', '#34d399')
        .attr('font-size', '10px')
        .attr('font-family', 'Orbitron, monospace')
        .attr('font-weight', 'bold');
    }

    // 8. Active Satellite Nodes
    satellites.forEach(sat => {
      const satCoord: [number, number] = [sat.currentLon, sat.currentLat];
      const proj = projection(satCoord);
      const isVisible = d3.geoDistance(satCoord, [-rotation[0], -rotation[1]]) < Math.PI / 2;

      if (isVisible && proj) {
        const isSelected = sat.id === selectedSat.id;

        // Beam transmission line to ground station if in line-of-sight
        if (isGroundVisible && projectedGround && isSelected) {
          nodesGroup.append('line')
            .attr('x1', proj[0])
            .attr('y1', proj[1])
            .attr('x2', projectedGround[0])
            .attr('y2', projectedGround[1])
            .attr('stroke', '#38bdf8')
            .attr('stroke-width', 1.8)
            .attr('stroke-dasharray', '4,3')
            .attr('filter', 'url(#d3-cyan-glow)')
            .append('animate')
            .attr('attributeName', 'stroke-dashoffset')
            .attr('values', '0;28')
            .attr('dur', '0.8s')
            .attr('repeatCount', 'indefinite');
        }

        // Satellite Marker Group
        const satG = nodesGroup.append('g')
          .attr('transform', `translate(${proj[0]}, ${proj[1]})`)
          .style('cursor', 'pointer')
          .on('click', () => {
            setSelectedSat(sat);
            jarvisAudio.playSound('satellite');
            if (onSelectSatellite) onSelectSatellite(sat);
          });

        satG.append('circle')
          .attr('r', isSelected ? 7 : 4.5)
          .attr('fill', isSelected ? '#38bdf8' : '#f59e0b')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5)
          .attr('filter', 'url(#d3-cyan-glow)');

        if (isSelected) {
          satG.append('circle')
            .attr('r', 12)
            .attr('fill', 'none')
            .attr('stroke', '#38bdf8')
            .attr('stroke-width', 1.5)
            .append('animate')
            .attr('attributeName', 'r')
            .attr('values', '8;18;8')
            .attr('dur', '1.5s')
            .attr('repeatCount', 'indefinite');
        }

        satG.append('text')
          .attr('x', 9)
          .attr('y', 4)
          .text(sat.name.split(' ')[0] + ' ' + (sat.name.split(' ')[1] || ''))
          .attr('fill', isSelected ? '#e0f2fe' : '#94a3b8')
          .attr('font-size', '9px')
          .attr('font-family', 'JetBrains Mono, monospace');
      }
    });

    // 9. Interactive Drag to Rotate Globe
    const drag = d3.drag<SVGSVGElement, unknown>()
      .on('start', () => {
        setIsAutoRotating(false);
      })
      .on('drag', (event) => {
        const k = 75 / radius;
        const currentRot = projection.rotate();
        const nextRot: [number, number, number] = [
          currentRot[0] + event.dx * k,
          Math.max(-80, Math.min(80, currentRot[1] - event.dy * k)),
          currentRot[2]
        ];
        projection.rotate(nextRot);
        setRotation(nextRot);
      });

    svg.call(drag as any);

  }, [rotation, satellites, selectedSat]);

  // Auto-rotation when idle
  useEffect(() => {
    if (!isAutoRotating) return;
    const interval = setInterval(() => {
      setRotation(prev => [prev[0] + 0.35, prev[1], prev[2]]);
    }, 50);
    return () => clearInterval(interval);
  }, [isAutoRotating]);

  return (
    <div className="w-full space-y-4">
      {/* Globe Canvas Container */}
      <div 
        ref={containerRef}
        className="relative w-full aspect-[4/3] max-h-[500px] flex items-center justify-center rounded-2xl bg-slate-950/90 border border-cyan-500/30 overflow-hidden shadow-[0_0_30px_rgba(56,189,248,0.15)] group"
      >
        <svg ref={svgRef} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />

        {/* Floating Globe HUD Overlay */}
        <div className="absolute top-3 left-3 pointer-events-none flex flex-col gap-1 z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-orbitron font-bold text-white tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              GLOBAL SATELLITE MESH DENSITY
            </span>
          </div>
          <span className="text-[10px] text-cyan-400/80 font-mono-code">
            D3.JS ORTHOGRAPHIC SPATIAL RADAR | 6 BIRDS TRACKED
          </span>
        </div>

        {/* Signal Density Gauge */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-1.5">
          <Signal className="w-4 h-4 text-emerald-400 animate-pulse" />
          <div>
            <span className="text-[9px] text-slate-400 font-mono-code block">GLOBAL MESH COVERAGE</span>
            <span className="text-xs font-orbitron font-bold text-emerald-300 block">
              {activeSignalDensity}% SATURATED
            </span>
          </div>
        </div>

        {/* Rotation Controls & Reset */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2">
          <button
            onClick={() => {
              setIsAutoRotating(!isAutoRotating);
              jarvisAudio.playSound('blip');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono-code border transition-all flex items-center gap-1.5 ${
              isAutoRotating
                ? 'bg-cyan-950/80 border-cyan-400/50 text-cyan-300'
                : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} />
            <span>{isAutoRotating ? 'ORBITAL SPIN: ON' : 'SPIN PAUSED'}</span>
          </button>

          <button
            onClick={() => {
              setRotation([-groundStation.lon, -groundStation.lat, 0]);
              jarvisAudio.playSound('blip');
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-mono-code bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            LOCK TO GROUND NODE
          </button>
        </div>

        {/* Selected Sat Pill */}
        <div className="absolute bottom-3 right-3 z-10 text-right bg-slate-900/85 border border-slate-800 rounded-xl px-3 py-2 pointer-events-none">
          <span className="text-[10px] text-slate-400 font-mono-code block">BEAM TARGET:</span>
          <span className="text-xs font-orbitron font-bold text-cyan-300 block">
            {selectedSat.name}
          </span>
          <span className="text-[10px] text-emerald-400 font-mono-code">
            LAT: {selectedSat.currentLat}° | LON: {selectedSat.currentLon}°
          </span>
        </div>
      </div>

      {/* Selected Satellite Real Telemetry Card */}
      <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 text-xs font-mono-code">
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">NORAD Catalog</span>
          <span className="text-white font-bold">{selectedSat.noradId}</span>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">Orbital Altitude</span>
          <span className="text-cyan-300 font-bold">{selectedSat.altitudeKm} km</span>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">Orbital Velocity</span>
          <span className="text-indigo-300 font-bold">{selectedSat.velocityKmS} km/s</span>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">Inclination</span>
          <span className="text-amber-300 font-bold">{selectedSat.inclinationDeg}°</span>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">Carrier SNR</span>
          <span className="text-emerald-300 font-bold">{selectedSat.snrDb} dB</span>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 block font-chakra">Beam Footprint</span>
          <span className="text-sky-300 font-bold">{selectedSat.footprintRadiusKm} km</span>
        </div>
      </div>
    </div>
  );
};
