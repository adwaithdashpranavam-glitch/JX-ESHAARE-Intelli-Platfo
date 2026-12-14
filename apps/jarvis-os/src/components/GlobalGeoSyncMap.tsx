import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  Globe2, 
  Radio, 
  Satellite, 
  MapPin, 
  Maximize2, 
  Layers, 
  ShieldCheck, 
  Zap,
  Info
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { subscribeRealSatellites } from '../lib/realSatellites';

interface GeoNode {
  id: string;
  name: string;
  type: 'master' | 'cloud' | 'gateway' | 'satellite' | 'workstation' | 'mobile';
  lat: number;
  lon: number;
  ip: string;
  latencyMs: number;
  bandwidth: string;
  status: 'ACTIVE_UPLINK' | 'BEAMFORMED' | 'STANDBY';
}

export const GlobalGeoSyncMap: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<GeoNode | null>(null);
  const [showBeamCone, setShowBeamCone] = useState(true);
  const [showTunnelRays, setShowTunnelRays] = useState(true);

  // Geographic coordinates for ecosystem nodes
  const nodes: GeoNode[] = [
    {
      id: 'node-dubai-master',
      name: 'Dubai Sovereign Master Hub (Leo HQ)',
      type: 'master',
      lat: 25.2048,
      lon: 55.2708,
      ip: '10.0.0.1 (Primary)',
      latencyMs: 1,
      bandwidth: '10 Gbps SFP+',
      status: 'ACTIVE_UPLINK'
    },
    {
      id: 'node-london-db',
      name: 'Google Cloud SQL (europe-west2)',
      type: 'cloud',
      lat: 51.5074,
      lon: -0.1278,
      ip: '34.89.120.4',
      latencyMs: 14,
      bandwidth: '5 Gbps Interconnect',
      status: 'ACTIVE_UPLINK'
    },
    {
      id: 'node-frankfurt-gw',
      name: 'Starlink Ka-Band Gateway (Frankfurt)',
      type: 'gateway',
      lat: 50.1109,
      lon: 8.6821,
      ip: '198.51.100.22',
      latencyMs: 18,
      bandwidth: '220 Mbps LEO',
      status: 'BEAMFORMED'
    },
    {
      id: 'node-texas-ast',
      name: 'AST SpaceMobile NTN Array (Texas)',
      type: 'gateway',
      lat: 31.9973,
      lon: -102.0779,
      ip: '203.0.113.8',
      latencyMs: 42,
      bandwidth: '48 Mbps Direct-to-Cell',
      status: 'STANDBY'
    },
    {
      id: 'node-singapore-edge',
      name: 'Asia Pacific Edge Relay (Singapore)',
      type: 'gateway',
      lat: 1.3521,
      lon: 103.8198,
      ip: '192.0.2.77',
      latencyMs: 29,
      bandwidth: '1 Gbps Dedicated',
      status: 'ACTIVE_UPLINK'
    },
    {
      id: 'node-thinkpad-x1',
      name: 'Lenovo ThinkPad X1 Linux Workstation',
      type: 'workstation',
      lat: 25.2148,
      lon: 55.2808,
      ip: '10.0.0.8 (Local Mesh)',
      latencyMs: 2,
      bandwidth: 'Wi-Fi 7 / 2.4 Gbps',
      status: 'ACTIVE_UPLINK'
    },
    {
      id: 'node-s26-ultra',
      name: 'Samsung Galaxy S26 Ultra (NTN NT)',
      type: 'mobile',
      lat: 25.2008,
      lon: 55.2658,
      ip: '10.0.0.4 (5G/NTN)',
      latencyMs: 3,
      bandwidth: 'NTN 3GPP Rel-18',
      status: 'ACTIVE_UPLINK'
    }
  ];

  // LIVE satellite orbital position from real NORAD TLEs (SGP4). Null until the feed connects.
  const [activeSatellite, setActiveSatellite] = useState<{ name: string; lat: number; lon: number; altitudeKm: number; elevationDeg: number } | null>(null);
  useEffect(() => {
    return subscribeRealSatellites((snap) => {
      const top = snap.nodes[0];
      if (top) {
        setActiveSatellite({ name: top.name, lat: top.currentLat, lon: top.currentLon, altitudeKm: top.altitudeKm, elevationDeg: top.elevationDeg });
      }
    });
  }, []);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = 800;
    const height = 400;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Map Projection: Natural Earth or Equirectangular
    const projection = d3.geoEquirectangular()
      .scale(125)
      .translate([width / 2, height / 2]);

    const pathGenerator = d3.geoPath().projection(projection);

    // Background Gradient and Defs
    const defs = svg.append('defs');

    // Radar pulse radial gradient
    const radarGrad = defs.append('radialGradient')
      .attr('id', 'beamformFootprint')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    radarGrad.append('stop').attr('offset', '0%').attr('stop-color', '#38bdf8').attr('stop-opacity', 0.4);
    radarGrad.append('stop').attr('offset', '60%').attr('stop-color', '#6366f1').attr('stop-opacity', 0.15);
    radarGrad.append('stop').attr('offset', '100%').attr('stop-color', '#0ea5e9').attr('stop-opacity', 0.0);

    // Map Container
    const g = svg.append('g');

    // Draw Graticule (Lat/Lon Grid lines)
    const graticule = d3.geoGraticule().step([30, 30]);
    g.append('path')
      .datum(graticule)
      .attr('d', pathGenerator)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255, 255, 255, 0.04)')
      .attr('stroke-width', 0.8);

    // Simplified Stylized World Continents / Coastlines
    // Synthetic aesthetic polygonal landmass paths
    const continents = [
      // Eurasia / Africa representation
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [-10, 35], [40, 35], [60, 25], [80, 20], [100, 10], [120, 25], [140, 45],
            [120, 65], [60, 70], [10, 60], [-10, 50], [-10, 35]
          ]]
        }
      },
      // Africa
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [-15, 30], [30, 30], [50, 12], [40, -10], [30, -35], [15, -34], [10, 5], [-15, 15], [-15, 30]
          ]]
        }
      },
      // Americas
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [-130, 50], [-70, 55], [-60, 45], [-80, 25], [-100, 20], [-125, 35], [-130, 50]
          ]]
        }
      },
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [-80, 10], [-40, -5], [-40, -25], [-65, -55], [-75, -45], [-80, -10], [-80, 10]
          ]]
        }
      }
    ];

    g.selectAll('.land')
      .data(continents)
      .enter()
      .append('path')
      .attr('d', pathGenerator as any)
      .attr('fill', 'rgba(255, 255, 255, 0.025)')
      .attr('stroke', 'rgba(255, 255, 255, 0.08)')
      .attr('stroke-width', 0.8);

    // Master Leo Location in Dubai
    const masterPos = projection([55.2708, 25.2048]) || [0, 0];
    const satPos = activeSatellite ? (projection([activeSatellite.lon, activeSatellite.lat]) || [0, 0]) : [-100, -100];

    // Beamforming Coverage Footprint (Ellipse over Dubai & Arabian Gulf)
    if (showBeamCone) {
      // Beam cone from Satellite to Master Hub
      g.append('polygon')
        .attr('points', `${satPos[0]},${satPos[1]} ${masterPos[0] - 65},${masterPos[1] + 25} ${masterPos[0] + 65},${masterPos[1] + 25}`)
        .attr('fill', 'url(#beamformFootprint)')
        .attr('opacity', 0.55);

      // Ground beamforming footprint ellipse
      g.append('ellipse')
        .attr('cx', masterPos[0])
        .attr('cy', masterPos[1])
        .attr('rx', 65)
        .attr('ry', 25)
        .attr('fill', 'url(#beamformFootprint)')
        .attr('stroke', '#38bdf8')
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '3 3')
        .attr('opacity', 0.85);

      // Radar pulse ring
      g.append('circle')
        .attr('cx', masterPos[0])
        .attr('cy', masterPos[1])
        .attr('r', 18)
        .attr('fill', 'none')
        .attr('stroke', '#34d399')
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.7);
    }

    // Encrypted Mesh Tunnel Great-Circles to Master Hub
    if (showTunnelRays) {
      nodes.filter(n => n.id !== 'node-dubai-master').forEach(n => {
        const targetPos = projection([n.lon, n.lat]) || [0, 0];

        // Draw curved bezier line between node and Dubai Master
        const dx = targetPos[0] - masterPos[0];
        const dy = targetPos[1] - masterPos[1];
        const cx = masterPos[0] + dx / 2;
        const cy = masterPos[1] + dy / 2 - 25; // upward curve

        g.append('path')
          .attr('d', `M ${masterPos[0]} ${masterPos[1]} Q ${cx} ${cy} ${targetPos[0]} ${targetPos[1]}`)
          .attr('fill', 'none')
          .attr('stroke', n.type === 'cloud' ? '#818cf8' : '#38bdf8')
          .attr('stroke-width', 1.2)
          .attr('stroke-dasharray', '4 3')
          .attr('opacity', 0.65);
      });
    }

    // Render Satellite Bird Icon / Dot
    g.append('circle')
      .attr('cx', satPos[0])
      .attr('cy', satPos[1])
      .attr('r', 5)
      .attr('fill', '#f59e0b')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);

    g.append('text')
      .attr('x', satPos[0] + 8)
      .attr('y', satPos[1] - 6)
      .attr('fill', '#f59e0b')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', 'bold')
      .text(activeSatellite ? `${activeSatellite.name} (${Math.round(activeSatellite.altitudeKm)}km)` : 'ACQUIRING LIVE TLE…');

    // Render Nodes
    nodes.forEach(n => {
      const pos = projection([n.lon, n.lat]) || [0, 0];
      const isMaster = n.type === 'master';

      const nodeG = g.append('g')
        .attr('cursor', 'pointer')
        .on('click', () => {
          setSelectedNode(n);
          jarvisAudio.playSound('blip');
        });

      // Outer ripple
      if (isMaster) {
        nodeG.append('circle')
          .attr('cx', pos[0])
          .attr('cy', pos[1])
          .attr('r', 8)
          .attr('fill', 'none')
          .attr('stroke', '#38bdf8')
          .attr('stroke-width', 1.5);
      }

      // Core point
      nodeG.append('circle')
        .attr('cx', pos[0])
        .attr('cy', pos[1])
        .attr('r', isMaster ? 5 : 3.5)
        .attr('fill', isMaster ? '#38bdf8' : n.type === 'cloud' ? '#818cf8' : '#34d399')
        .attr('stroke', '#090d16')
        .attr('stroke-width', 1.5);

      // Label
      nodeG.append('text')
        .attr('x', pos[0] + 7)
        .attr('y', pos[1] + 3)
        .attr('fill', isMaster ? '#ffffff' : '#a1a1aa')
        .attr('font-size', isMaster ? '10px' : '9px')
        .attr('font-family', 'ui-monospace, monospace')
        .attr('font-weight', isMaster ? 'bold' : 'normal')
        .text(isMaster ? 'Master Leo (Dubai)' : n.name.split(' ')[0]);
    });

  }, [nodes, showBeamCone, showTunnelRays]);

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="clean-panel p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold text-white">
              Global Geo-Sync &amp; Dynamic Beamforming Coverage
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/10 text-sky-400 border border-sky-500/20">
              LEO 550.4 KM
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            D3 orbital projection tracking all 7 ecosystem endpoints and Starlink V3-Direct beamforming cones aligned to Master Leo.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => {
              setShowBeamCone(!showBeamCone);
              jarvisAudio.playSound('blip');
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              showBeamCone
                ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                : 'bg-white/[0.04] text-neutral-400 border-white/[0.08]'
            }`}
          >
            Beamforming Footprint
          </button>

          <button
            onClick={() => {
              setShowTunnelRays(!showTunnelRays);
              jarvisAudio.playSound('blip');
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              showTunnelRays
                ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40'
                : 'bg-white/[0.04] text-neutral-400 border-white/[0.08]'
            }`}
          >
            PQC Mesh Tunnels
          </button>
        </div>
      </div>

      {/* D3 Map Canvas Container */}
      <div className="clean-panel p-3 rounded-xl relative overflow-hidden bg-black/40 border border-white/[0.08]">
        <svg
          ref={svgRef}
          viewBox="0 0 800 400"
          className="w-full h-auto max-h-[380px] select-none"
        />

        {/* Selected Node Overlay Card */}
        {selectedNode && (
          <div className="absolute bottom-4 left-4 max-w-xs clean-panel p-3.5 rounded-xl border border-sky-500/30 bg-[#0c121e]/95 backdrop-blur-md shadow-xl text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.08]">
              <span className="font-semibold text-white truncate">{selectedNode.name}</span>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-neutral-400 hover:text-white text-xs ml-2"
              >
                &times;
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div>
                <span className="text-neutral-500 block">IP:</span>
                <span className="text-neutral-200">{selectedNode.ip}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">LATENCY:</span>
                <span className="text-emerald-400">{selectedNode.latencyMs} ms</span>
              </div>
              <div>
                <span className="text-neutral-500 block">THROUGHPUT:</span>
                <span className="text-sky-400">{selectedNode.bandwidth}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">COORDS:</span>
                <span className="text-neutral-300">{selectedNode.lat.toFixed(2)}, {selectedNode.lon.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
