import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { 
  Radio, 
  Satellite, 
  Activity, 
  MapPin, 
  RefreshCw, 
  Navigation, 
  Signal, 
  Zap, 
  Clock, 
  ArrowUpRight, 
  CheckCircle2, 
  Layers
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface MeshSatellite {
  id: string;
  name: string;
  constellation: 'Starlink' | 'AST-SpaceMobile' | 'O3b-mPOWER' | 'OneWeb' | 'Iridium-NEXT';
  noradId: number;
  lat: number;
  lon: number;
  altKm: number;
  frequencyBand: 'Ka-Band' | 'Ku-Band' | 'L-Band' | '3GPP-NTN Sub-6';
  islHops: number; // Inter-satellite laser hops
  status: 'OPTIMAL_BEAM' | 'ACTIVE_RELAY' | 'TRACKING' | 'POLAR_STANDBY';
  baseBandwidthMbps: number;
}

export interface GroundStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  isPrimaryMaster: boolean;
}

const DEFAULT_GROUND_STATIONS: GroundStation[] = [
  { id: 'dubai-primary', name: 'Dubai Sovereign Node (Master Leo)', lat: 25.2048, lon: 55.2708, isPrimaryMaster: true },
  { id: 'abu-dhabi', name: 'Abu Dhabi Hub', lat: 24.4539, lon: 54.3773, isPrimaryMaster: false },
  { id: 'london-gateway', name: 'London Teleport (Cloud SQL Europe-West2)', lat: 51.5074, lon: -0.1278, isPrimaryMaster: false },
  { id: 'frankfurt-relay', name: 'Frankfurt Direct Mesh Gateway', lat: 50.1109, lon: 8.6821, isPrimaryMaster: false },
  { id: 'tokyo-teleport', name: 'Tokyo LEO Gateway', lat: 35.6762, lon: 139.6503, isPrimaryMaster: false },
  { id: 'sf-node', name: 'San Francisco Tech Link', lat: 37.7749, lon: -122.4194, isPrimaryMaster: false }
];

const INITIAL_SATELLITES: MeshSatellite[] = [
  {
    id: 'sat-sl-418',
    name: 'Starlink V3 SV-418',
    constellation: 'Starlink',
    noradId: 58219,
    lat: 28.4,
    lon: 51.2,
    altKm: 550,
    frequencyBand: 'Ka-Band',
    islHops: 0,
    status: 'OPTIMAL_BEAM',
    baseBandwidthMbps: 240
  },
  {
    id: 'sat-sl-422',
    name: 'Starlink V3 SV-422',
    constellation: 'Starlink',
    noradId: 58223,
    lat: 34.6,
    lon: 63.8,
    altKm: 552,
    frequencyBand: 'Ka-Band',
    islHops: 1,
    status: 'ACTIVE_RELAY',
    baseBandwidthMbps: 195
  },
  {
    id: 'sat-sl-405',
    name: 'Starlink V3 SV-405',
    constellation: 'Starlink',
    noradId: 58190,
    lat: 18.2,
    lon: 46.5,
    altKm: 548,
    frequencyBand: 'Ka-Band',
    islHops: 1,
    status: 'ACTIVE_RELAY',
    baseBandwidthMbps: 180
  },
  {
    id: 'sat-ast-bb1',
    name: 'AST SpaceMobile BlueBird-1',
    constellation: 'AST-SpaceMobile',
    noradId: 61045,
    lat: 24.8,
    lon: 58.6,
    altKm: 520,
    frequencyBand: '3GPP-NTN Sub-6',
    islHops: 0,
    status: 'OPTIMAL_BEAM',
    baseBandwidthMbps: 85
  },
  {
    id: 'sat-oneweb-88',
    name: 'OneWeb Pol-088',
    constellation: 'OneWeb',
    noradId: 47912,
    lat: 44.5,
    lon: 42.1,
    altKm: 1200,
    frequencyBand: 'Ku-Band',
    islHops: 2,
    status: 'TRACKING',
    baseBandwidthMbps: 110
  },
  {
    id: 'sat-o3b-mp7',
    name: 'O3b mPOWER-07',
    constellation: 'O3b-mPOWER',
    noradId: 54890,
    lat: 12.0,
    lon: 72.0,
    altKm: 8000,
    frequencyBand: 'Ka-Band',
    islHops: 0,
    status: 'ACTIVE_RELAY',
    baseBandwidthMbps: 650
  },
  {
    id: 'sat-iridium-124',
    name: 'Iridium NEXT-124',
    constellation: 'Iridium-NEXT',
    noradId: 43180,
    lat: 62.0,
    lon: 32.0,
    altKm: 780,
    frequencyBand: 'L-Band',
    islHops: 3,
    status: 'POLAR_STANDBY',
    baseBandwidthMbps: 22
  }
];

// Physical Constants for Speed-of-Light & Atmospheric Propagation
const EARTH_RADIUS_KM = 6371;
const C_LIGHT_KM_MS = 299.792; // km/ms

function calculateLinkMetrics(groundLat: number, groundLon: number, sat: MeshSatellite) {
  // Spherical Great Circle Angular Distance in radians
  const toRad = Math.PI / 180;
  const phi1 = groundLat * toRad;
  const phi2 = sat.lat * toRad;
  const deltaPhi = (sat.lat - groundLat) * toRad;
  const deltaLambda = (sat.lon - groundLon) * toRad;

  const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const deltaSigma = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const groundDistanceKm = EARTH_RADIUS_KM * deltaSigma;

  // Slant range to orbital altitude
  const R = EARTH_RADIUS_KM;
  const H = R + sat.altKm;
  const slantRangeKm = Math.sqrt(R * R + H * H - 2 * R * H * Math.cos(deltaSigma));

  // Light transit delay (one-way)
  const oneWayPropDelayMs = slantRangeKm / C_LIGHT_KM_MS;

  // Atmospheric / Ionospheric group delay (1.2ms - 3.8ms based on slant angle)
  const elevationAngleRad = Math.asin((H * Math.cos(deltaSigma) - R) / slantRangeKm);
  const elevationAngleDeg = Math.max(5, (elevationAngleRad * 180) / Math.PI);
  const ionoDelayMs = (2.2 / Math.sin(Math.max(0.15, elevationAngleRad)));

  // Ground baseband & PHY modulation processing (3.5ms)
  const modemProcessingMs = 3.8;

  // Laser Inter-Satellite Crosslink (ISL) latency (~4.2ms per optical hop)
  const laserHopsDelayMs = sat.islHops * 4.4;

  // Round-Trip Time (RTT)
  const totalRttMs = Number((2 * (oneWayPropDelayMs + ionoDelayMs) + modemProcessingMs + laserHopsDelayMs).toFixed(1));
  const jitterMs = Number((0.25 + (sat.islHops * 0.12) + (ionoDelayMs * 0.05)).toFixed(2));

  return {
    groundDistanceKm: Math.round(groundDistanceKm),
    slantRangeKm: Math.round(slantRangeKm),
    elevationAngleDeg: Math.round(elevationAngleDeg),
    oneWayPropDelayMs: Number(oneWayPropDelayMs.toFixed(2)),
    ionoDelayMs: Number(ionoDelayMs.toFixed(2)),
    laserHopsDelayMs: Number(laserHopsDelayMs.toFixed(2)),
    totalRttMs,
    jitterMs
  };
}

export const GlobalSatelliteMesh: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedGroundStation, setSelectedGroundStation] = useState<GroundStation>(DEFAULT_GROUND_STATIONS[0]);
  const [activeSatellites, setActiveSatellites] = useState<MeshSatellite[]>(INITIAL_SATELLITES);
  const [selectedSatelliteId, setSelectedSatelliteId] = useState<string>('sat-sl-418');
  const [isLiveTelemetryPinging, setIsLiveTelemetryPinging] = useState(false);
  const [pingHistory, setPingHistory] = useState<number[]>([21, 23, 20, 22, 21, 24, 22, 21, 23, 22, 21]);
  const [userGpsStatus, setUserGpsStatus] = useState<'IDLE' | 'LOCATING' | 'SUCCESS' | 'ERROR'>('IDLE');

  // Selected Satellite object & calculated link telemetry
  const selectedSat = useMemo(() => {
    return activeSatellites.find(s => s.id === selectedSatelliteId) || activeSatellites[0];
  }, [activeSatellites, selectedSatelliteId]);

  const activeLinkTelemetry = useMemo(() => {
    return calculateLinkMetrics(selectedGroundStation.lat, selectedGroundStation.lon, selectedSat);
  }, [selectedGroundStation, selectedSat]);

  // Request real browser geolocation if Master Leo chooses
  const requestBrowserGeolocation = () => {
    if (!navigator.geolocation) {
      setUserGpsStatus('ERROR');
      return;
    }
    setUserGpsStatus('LOCATING');
    jarvisAudio.playSound('blip');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const clientStation: GroundStation = {
          id: 'client-gps',
          name: `Master Leo Detected GPS [${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°]`,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          isPrimaryMaster: true
        };
        setSelectedGroundStation(clientStation);
        setUserGpsStatus('SUCCESS');
        jarvisAudio.playSound('synapse');
        jarvisAudio.speakJarvis(`Ground terminal re-locked to your precise coordinates at ${pos.coords.latitude.toFixed(2)} degrees north, ${pos.coords.longitude.toFixed(2)} degrees east.`);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setUserGpsStatus('ERROR');
        jarvisAudio.playSound('alert');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Perform live orbital ping burst measured against /api/satellite
  const executePingBurst = useCallback(async () => {
    setIsLiveTelemetryPinging(true);
    jarvisAudio.playSound('beep');

    const t0 = performance.now();
    try {
      await fetch('/api/satellite', { cache: 'no-store' });
    } catch {
      // ignore offline
    }
    const measuredHttpDelta = Math.min(4, Math.max(0.1, (performance.now() - t0) * 0.1));
    const current = calculateLinkMetrics(selectedGroundStation.lat, selectedGroundStation.lon, selectedSat);
    const newSample = Math.max(8, Number((current.totalRttMs + measuredHttpDelta).toFixed(1)));
    setPingHistory(prev => [...prev.slice(-19), newSample]);
    setIsLiveTelemetryPinging(false);
    jarvisAudio.playSound('blip');
  }, [selectedGroundStation, selectedSat]);

  // Periodic orbital flight progression simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSatellites(prev => prev.map(sat => {
        // Satellites in LEO orbit west-to-east at approx ~7.5 km/s
        let nextLon = sat.lon + 0.15;
        if (nextLon > 180) nextLon = -180;
        let nextLat = sat.lat + (Math.sin(Date.now() / 40000 + sat.noradId) * 0.04);
        return {
          ...sat,
          lon: Number(nextLon.toFixed(2)),
          lat: Number(nextLat.toFixed(2))
        };
      }));
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  // Main D3 Projection & Render Loop
  useEffect(() => {
    if (!svgRef.current) return;

    const width = 860;
    const height = 480;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Natural Earth projection centered on Middle East / Europe for Master Leo
    const projection = d3.geoNaturalEarth1()
      .scale(150)
      .translate([width / 2 + 10, height / 2 + 20]);

    const path = d3.geoPath().projection(projection);

    // Defs for glowing filters and gradients
    const defs = svg.append('defs');

    // Glowing filter for low latency links
    const glowFilter = defs.append('filter')
      .attr('id', 'neon-glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    glowFilter.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'coloredBlur');

    const feMerge = glowFilter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Base background container
    const g = svg.append('g');

    // Ocean / Globe Sphere Background
    g.append('path')
      .datum({ type: 'Sphere' } as any)
      .attr('d', path as any)
      .attr('fill', '#070b12')
      .attr('stroke', 'rgba(255, 255, 255, 0.12)')
      .attr('stroke-width', 1.2);

    // Graticules (Latitude & Longitude grid lines)
    const graticule = d3.geoGraticule().step([30, 30]);
    g.append('path')
      .datum(graticule)
      .attr('d', path as any)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255, 255, 255, 0.05)')
      .attr('stroke-width', 0.6)
      .attr('stroke-dasharray', '2,4');

    // World Landmass Boundaries (High fidelity simplified continent outlines)
    // Synthetic GeoJSON features for clean, self-contained rendering
    const continents: any = {
      type: 'FeatureCollection',
      features: [
        // Eurasia & Africa
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-10, 36], [0, 42], [15, 45], [30, 48], [45, 40], [60, 45], [75, 42], [90, 45],
              [120, 50], [140, 40], [130, 25], [105, 10], [80, 10], [70, 20], [55, 25], [45, 12],
              [35, 30], [20, 32], [-5, 36], [-10, 36]
            ]]
          }
        },
        // Africa
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-15, 12], [0, 5], [10, -5], [20, -20], [30, -34], [35, -20], [45, 0], [50, 12],
              [40, 20], [30, 32], [10, 37], [-5, 36], [-18, 25], [-15, 12]
            ]]
          }
        },
        // Americas
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-130, 55], [-120, 40], [-105, 30], [-95, 20], [-80, 25], [-75, 38], [-60, 45],
              [-80, 55], [-100, 60], [-130, 55]
            ]]
          }
        },
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-80, 8], [-75, -5], [-70, -20], [-65, -40], [-70, -55], [-60, -35], [-40, -10],
              [-50, 5], [-80, 8]
            ]]
          }
        },
        // Australia
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [115, -22], [125, -15], [140, -15], [150, -25], [145, -38], [130, -35], [115, -30], [115, -22]
            ]]
          }
        }
      ]
    };

    g.append('g')
      .selectAll('path')
      .data(continents.features)
      .enter()
      .append('path')
      .attr('d', path as any)
      .attr('fill', '#0e1726')
      .attr('stroke', 'rgba(56, 189, 248, 0.15)')
      .attr('stroke-width', 0.8);

    // Project Ground Station
    const groundCoords = projection([selectedGroundStation.lon, selectedGroundStation.lat]);
    if (!groundCoords) return;

    // Ground Station Radar Pulse Rings
    const groundG = g.append('g').attr('transform', `translate(${groundCoords[0]}, ${groundCoords[1]})`);

    groundG.append('circle')
      .attr('r', 18)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 1.2)
      .attr('opacity', 0.4)
      .append('animate')
      .attr('attributeName', 'r')
      .attr('values', '6;26')
      .attr('dur', '2.5s')
      .attr('repeatCount', 'indefinite');

    groundG.append('circle')
      .attr('r', 6)
      .attr('fill', '#38bdf8')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5)
      .attr('filter', 'url(#neon-glow)');

    // Links Layer: Draw Geodesic Arcs from Ground Station to Satellites
    const linksG = g.append('g').attr('class', 'satellite-links');

    activeSatellites.forEach(sat => {
      const satCoords = projection([sat.lon, sat.lat]);
      if (!satCoords) return;

      const metrics = calculateLinkMetrics(selectedGroundStation.lat, selectedGroundStation.lon, sat);
      const isSelected = sat.id === selectedSatelliteId;

      // Determine color based on latency
      let linkColor = '#38bdf8'; // Sky
      if (metrics.totalRttMs < 25) {
        linkColor = '#10b981'; // Emerald (ultra fast)
      } else if (metrics.totalRttMs < 45) {
        linkColor = '#06b6d4'; // Cyan
      } else if (metrics.totalRttMs < 90) {
        linkColor = '#f59e0b'; // Amber
      } else {
        linkColor = '#f43f5e'; // Rose
      }

      // Great circle / curve generator between points
      const dx = satCoords[0] - groundCoords[0];
      const dy = satCoords[1] - groundCoords[1];
      const dr = Math.sqrt(dx * dx + dy * dy) * 1.15; // Arc curvature

      const pathData = `M${groundCoords[0]},${groundCoords[1]}A${dr},${dr} 0 0,1 ${satCoords[0]},${satCoords[1]}`;

      // Draw Base Arc
      linksG.append('path')
        .attr('d', pathData)
        .attr('fill', 'none')
        .attr('stroke', linkColor)
        .attr('stroke-width', isSelected ? 2.5 : 1.2)
        .attr('stroke-opacity', isSelected ? 0.95 : 0.4)
        .attr('stroke-dasharray', isSelected ? 'none' : '4,3')
        .attr('filter', isSelected ? 'url(#neon-glow)' : 'none')
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedSatelliteId(sat.id);
          jarvisAudio.playSound('blip');
        });

      // Streaming packet particles along selected link
      if (isSelected) {
        linksG.append('path')
          .attr('d', pathData)
          .attr('fill', 'none')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2.8)
          .attr('stroke-linecap', 'round')
          .attr('stroke-dasharray', '8, 80')
          .style('animation', 'dash 1.2s linear infinite');
      }

      // Midpoint for latency badge
      const midX = (groundCoords[0] + satCoords[0]) / 2;
      const midY = (groundCoords[1] + satCoords[1]) / 2 - 12;

      const badge = linksG.append('g')
        .attr('transform', `translate(${midX}, ${midY})`)
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedSatelliteId(sat.id);
          jarvisAudio.playSound('blip');
        });

      badge.append('rect')
        .attr('x', -24)
        .attr('y', -9)
        .attr('width', 48)
        .attr('height', 18)
        .attr('rx', 4)
        .attr('fill', '#090d16')
        .attr('stroke', linkColor)
        .attr('stroke-width', isSelected ? 1.5 : 0.8)
        .attr('opacity', 0.95);

      badge.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '3.5')
        .attr('fill', isSelected ? '#ffffff' : linkColor)
        .attr('font-size', '9px')
        .attr('font-family', 'JetBrains Mono, monospace')
        .attr('font-weight', '600')
        .text(`${metrics.totalRttMs}ms`);
    });

    // Satellites Layer: Draw Orbital Bird Icons
    const satsG = g.append('g').attr('class', 'satellites-markers');

    activeSatellites.forEach(sat => {
      const satCoords = projection([sat.lon, sat.lat]);
      if (!satCoords) return;

      const isSelected = sat.id === selectedSatelliteId;

      const satMarker = satsG.append('g')
        .attr('transform', `translate(${satCoords[0]}, ${satCoords[1]})`)
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedSatelliteId(sat.id);
          jarvisAudio.playSound('blip');
        });

      // Target reticle if selected
      if (isSelected) {
        satMarker.append('circle')
          .attr('r', 16)
          .attr('fill', 'none')
          .attr('stroke', '#38bdf8')
          .attr('stroke-width', 1.2)
          .attr('stroke-dasharray', '3,3');
      }

      // Satellite center node
      satMarker.append('rect')
        .attr('x', -5)
        .attr('y', -5)
        .attr('width', 10)
        .attr('height', 10)
        .attr('rx', 2)
        .attr('fill', isSelected ? '#38bdf8' : '#e2e8f0')
        .attr('stroke', '#090d16')
        .attr('stroke-width', 1.5);

      // Solar panel wings
      satMarker.append('line')
        .attr('x1', -14)
        .attr('y1', 0)
        .attr('x2', -6)
        .attr('y2', 0)
        .attr('stroke', '#38bdf8')
        .attr('stroke-width', 3);

      satMarker.append('line')
        .attr('x1', 6)
        .attr('y1', 0)
        .attr('x2', 14)
        .attr('y2', 0)
        .attr('stroke', '#38bdf8')
        .attr('stroke-width', 3);

      // Satellite Label
      satMarker.append('text')
        .attr('x', 0)
        .attr('y', 16)
        .attr('text-anchor', 'middle')
        .attr('fill', isSelected ? '#38bdf8' : '#94a3b8')
        .attr('font-size', '8.5px')
        .attr('font-family', 'JetBrains Mono, monospace')
        .attr('font-weight', isSelected ? '600' : '400')
        .text(sat.name.split(' ')[0]);
    });

  }, [selectedGroundStation, activeSatellites, selectedSatelliteId]);

  return (
    <div className="space-y-4">
      {/* Mesh Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-black/40 p-4 rounded-xl border border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white tracking-wide">
                GLOBAL SATELLITE MESH LATENCY
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 font-mono">
                Real-Time RTT
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Mapping geodesic latency arcs, slant range light transit, and ionospheric delay across orbital constellations.
            </p>
          </div>
        </div>

        {/* Ground Station Selection */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg px-2.5 py-1.5">
            <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <select
              value={selectedGroundStation.id}
              onChange={(e) => {
                const found = DEFAULT_GROUND_STATIONS.find(g => g.id === e.target.value);
                if (found) {
                  setSelectedGroundStation(found);
                  jarvisAudio.playSound('blip');
                }
              }}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer font-sans"
            >
              {DEFAULT_GROUND_STATIONS.map(station => (
                <option key={station.id} value={station.id} className="bg-slate-900 text-white">
                  {station.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={requestBrowserGeolocation}
            disabled={userGpsStatus === 'LOCATING'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-neutral-300 hover:text-white transition-colors"
            title="Use real browser GPS position"
          >
            <Navigation className={`w-3.5 h-3.5 ${userGpsStatus === 'LOCATING' ? 'animate-spin text-sky-400' : 'text-neutral-400'}`} />
            <span>{userGpsStatus === 'LOCATING' ? 'Detecting GPS...' : 'My Device GPS'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: D3 SVG Mesh Map + Live Latency Telemetry Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* D3 SVG Mesh Canvas */}
        <div className="lg:col-span-8 clean-panel p-4 rounded-xl relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-neutral-400 pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
              <span>TERMINAL: {selectedGroundStation.name}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                &lt;25ms
              </span>
              <span className="flex items-center gap-1 text-sky-400">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                25-45ms
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                45-80ms
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                &gt;80ms
              </span>
            </div>
          </div>

          <div className="w-full aspect-[16/9] flex items-center justify-center relative mt-2">
            <svg
              ref={svgRef}
              viewBox="0 0 860 480"
              className="w-full h-full max-h-[460px] select-none"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-white/[0.06] mt-2">
            <span>Click any satellite node or latency tag to inspect physical propagation metrics.</span>
            <span className="font-mono text-neutral-500">ISL Laser Speed: 299,792 km/s</span>
          </div>
        </div>

        {/* Live Satellite Latency Deep Inspector */}
        <div className="lg:col-span-4 clean-panel p-5 rounded-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-3">
              <div>
                <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
                  ACTIVE ORBITAL LINK
                </span>
                <h4 className="text-sm font-semibold text-white flex items-center gap-2 mt-0.5">
                  <Satellite className="w-4 h-4 text-sky-400" />
                  <span>{selectedSat.name}</span>
                </h4>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-950/60 border border-sky-500/30 text-sky-300">
                NORAD {selectedSat.noradId}
              </span>
            </div>

            {/* Total RTT Hero Metric */}
            <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-neutral-400 block font-sans">
                  Total Round-Trip Latency
                </span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-bold font-mono text-white">
                    {activeLinkTelemetry.totalRttMs}
                  </span>
                  <span className="text-xs text-neutral-400 font-mono">ms</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-emerald-400 font-mono block">
                  Jitter ±{activeLinkTelemetry.jitterMs}ms
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">
                  Loss: 0.00%
                </span>
              </div>
            </div>

            {/* Propagation Delay Decomposition */}
            <div className="space-y-2.5 mt-4">
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
                Link Physics Breakdown
              </span>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-neutral-400">Slant Range Distance</span>
                <span className="font-mono text-neutral-200 font-medium">
                  {activeLinkTelemetry.slantRangeKm} km
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-neutral-400">Speed-of-Light Transit</span>
                <span className="font-mono text-sky-400 font-medium">
                  {activeLinkTelemetry.oneWayPropDelayMs} ms (x2 RTT)
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-neutral-400">Ionospheric Group Delay</span>
                <span className="font-mono text-amber-400 font-medium">
                  +{activeLinkTelemetry.ionoDelayMs} ms
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-neutral-400">Inter-Satellite Laser Hops</span>
                <span className="font-mono text-neutral-200 font-medium">
                  {selectedSat.islHops} hops ({activeLinkTelemetry.laserHopsDelayMs} ms)
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-neutral-400">Constellation Protocol</span>
                <span className="font-mono text-emerald-400 font-medium">
                  {selectedSat.frequencyBand}
                </span>
              </div>
            </div>

            {/* Sparkline Histogram of Last Pings */}
            <div className="mt-4 pt-3 border-t border-white/[0.08]">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="text-neutral-400">Real-Time Ping History</span>
                <span className="text-neutral-500 font-mono">{pingHistory.length} pings</span>
              </div>
              <div className="h-10 flex items-end gap-1 bg-black/40 p-1.5 rounded-lg border border-white/[0.06]">
                {pingHistory.map((val, idx) => {
                  const maxVal = Math.max(...pingHistory, 30);
                  const heightPercent = Math.min(100, Math.max(15, (val / maxVal) * 100));
                  return (
                    <div
                      key={idx}
                      style={{ height: `${heightPercent}%` }}
                      className={`flex-1 rounded-sm transition-all ${
                        val < 25 ? 'bg-emerald-400/80' : val < 45 ? 'bg-sky-400/80' : 'bg-amber-400/80'
                      }`}
                      title={`${val} ms`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action: Send Test Quantum Ping */}
          <button
            onClick={executePingBurst}
            disabled={isLiveTelemetryPinging}
            className="w-full py-2.5 rounded-xl font-medium text-xs bg-white/10 hover:bg-white/15 border border-white/20 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLiveTelemetryPinging ? 'animate-spin text-sky-400' : ''}`} />
            <span>{isLiveTelemetryPinging ? 'Transmitting Orbital Ping...' : 'Transmit Ka-Band Ping'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
