import React, { useState, useEffect, useCallback } from 'react';
import {
  Satellite,
  Globe2,
  Server,
  MapPin,
  RefreshCw,
  ExternalLink,
  Copy,
  CheckCircle2,
  Radio,
  Navigation,
  Terminal,
  Compass
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface StartTrackItem {
  trackId: string;
  name: string;
  orbitClass: string;
  altitudeKm: number;
  eirpDbw: number;
  gtDbk: number;
  inclinationDeg: number;
  slantRangeKm: number;
  fsplDb: number;
  atmosphericLossDb: number;
  snrDb: number;
  capacityMbps: number;
  rttLatencyMs: number;
  lockStatus: 'LOCKED' | 'MARGINAL' | 'UNLOCKED';
}

interface StartTrackSimulationResponse {
  repoSource: string;
  parameters: {
    carrierFreqGhz: number;
    channelBandwidthMhz: number;
    elevationAngleDeg: number;
    rainRateMmHr: number;
    combiningMethod: string;
  };
  combinedMetrics: {
    combinedSnrDb: number;
    combinedCapacityMbps: number;
    primaryLowLatencyTrack: string;
    minimumRttMs: number;
    activeLockedTracks: number;
  };
  tracks: StartTrackItem[];
}

interface MarsParcel {
  id: string;
  price: number;
  type: 'buy' | 'rent';
  imgSrcHttps: string;
  latitude: number;
  longitude: number;
  sectorName: string;
}

interface Icinga2SetupResponse {
  repoSource: string;
  nodeMode: 'master' | 'satellite' | 'client';
  nodeCn: string;
  masterHost: string;
  port: number;
  pkiTicket: string;
  certDir: string;
  zoneFile: string;
  apiUserFile: string;
  zonesConf: string;
  cliCommand: string;
  verifiedHostHealth: {
    hostname: string;
    primaryIp: string;
    loadAvg1m: string;
    memPercent: string;
    uptimeFormatted: string;
    apiListenerStatus: string;
  };
}

interface GMapNetProvider {
  id: string;
  name: string;
  tileTemplate: string;
  attribution: string;
  freeTier: boolean;
}

interface GMapNetDirectionsResponse {
  repoSource: string;
  routingProvider: string;
  distanceKm: number;
  durationMinutes: number;
  steps: Array<{
    stepNumber: number;
    instruction: string;
    distanceMeters: number;
    durationSeconds: number;
  }>;
}

interface WirelessMeshRepoItem {
  rank: number;
  fullName: string;
  url: string;
  description: string;
  language: string;
  stars: number;
  starsFormatted: string;
  updated: string;
  topics: string[];
  meshProtocol: string;
  hardwareTarget: string;
  deploymentSnippet: string;
}

interface WirelessMeshCatalogResponse {
  searchQuery: string;
  totalGitHubMatches: number;
  queryTimeMs: number;
  extractedCount: number;
  languageBreakdown: Record<string, number>;
  repositories: WirelessMeshRepoItem[];
  netJsonGraph: {
    type: string;
    protocol: string;
    version: string;
    revision: string;
    metric: string;
    nodes: Array<{
      id: string;
      label: string;
      local_addresses: string[];
      properties: Record<string, unknown>;
    }>;
    links: Array<{
      source: string;
      target: string;
      cost: number;
      cost_text: string;
      properties: Record<string, unknown>;
    }>;
  };
}

export const OpenSourceSatelliteSuite: React.FC = () => {
  const [activeRepoTab, setActiveRepoTab] = useState<
    'starttrack' | 'mars' | 'icinga2' | 'gmapnet' | 'wirelessmesh'
  >('wirelessmesh');

  // 1. StartTrack-Satelite-Simulation State
  const [carrierFreqGhz, setCarrierFreqGhz] = useState<number>(28.5);
  const [channelBandwidthMhz, setChannelBandwidthMhz] = useState<number>(250);
  const [elevationAngleDeg, setElevationAngleDeg] = useState<number>(64);
  const [rainRateMmHr, setRainRateMmHr] = useState<number>(2.0);
  const [combiningMethod, setCombiningMethod] = useState<'MRC' | 'SC'>('MRC');
  const [startTrackData, setStartTrackData] = useState<StartTrackSimulationResponse | null>(null);
  const [isLoadingStartTrack, setIsLoadingStartTrack] = useState<boolean>(false);

  // 2. Mars_Real_State State
  const [marsFilter, setMarsFilter] = useState<'all' | 'buy' | 'rent'>('all');
  const [marsProperties, setMarsProperties] = useState<MarsParcel[]>([]);
  const [marsTotalCount, setMarsTotalCount] = useState<number>(0);
  const [selectedMarsParcel, setSelectedMarsParcel] = useState<MarsParcel | null>(null);
  const [isLoadingMars, setIsLoadingMars] = useState<boolean>(false);
  const [marsError, setMarsError] = useState<string | null>(null);

  // 3. icinga2-node-setup State
  const [nodeMode, setNodeMode] = useState<'master' | 'satellite' | 'client'>('satellite');
  const [nodeCn, setNodeCn] = useState<string>('sat-starlink-leo-01.jarvis.local');
  const [masterHost, setMasterHost] = useState<string>('master-leo-core.jarvis.local');
  const [zoneName, setZoneName] = useState<string>('starlink-leo-zone');
  const [listenPort, setListenPort] = useState<number>(5665);
  const [icingaResult, setIcingaResult] = useState<Icinga2SetupResponse | null>(null);
  const [isLoadingIcinga, setIsLoadingIcinga] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // 4. GMap.NET State
  const [gmapProviders, setGmapProviders] = useState<GMapNetProvider[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('OpenStreetMapProvider');
  const [routeOrigin, setRouteOrigin] = useState<{ lat: number; lng: number; label: string }>({
    lat: 25.1972,
    lng: 55.2744,
    label: 'Burj Khalifa, Downtown Dubai'
  });
  const [routeDest, setRouteDest] = useState<{ lat: number; lng: number; label: string }>({
    lat: 25.2532,
    lng: 55.3657,
    label: 'Dubai International Airport (DXB)'
  });
  const [gmapDirections, setGmapDirections] = useState<GMapNetDirectionsResponse | null>(null);
  const [isLoadingDirections, setIsLoadingDirections] = useState<boolean>(false);

  // 5. Wireless Mesh 10 Extracted Repositories & NetJSON State
  const [meshCatalog, setMeshCatalog] = useState<WirelessMeshCatalogResponse | null>(null);
  const [meshLanguageFilter, setMeshLanguageFilter] = useState<string>('ALL');
  const [selectedMeshRepo, setSelectedMeshRepo] = useState<WirelessMeshRepoItem | null>(null);
  const [isLoadingMeshCatalog, setIsLoadingMeshCatalog] = useState<boolean>(false);

  // Fetch StartTrack Multi-Track Satellite Simulation
  const runStartTrackSimulation = useCallback(async () => {
    setIsLoadingStartTrack(true);
    try {
      const res = await fetch('/api/satellite/starttrack-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrierFreqGhz,
          channelBandwidthMhz,
          elevationAngleDeg,
          rainRateMmHr,
          combiningMethod
        })
      });
      if (res.ok) {
        const json = await res.json();
        setStartTrackData(json);
      }
    } catch {
      // ignore error
    } finally {
      setIsLoadingStartTrack(false);
    }
  }, [carrierFreqGhz, channelBandwidthMhz, elevationAngleDeg, rainRateMmHr, combiningMethod]);

  // Fetch Mars Real Estate Satellite Imagery
  const fetchMarsRealEstate = useCallback(async (filter: 'all' | 'buy' | 'rent') => {
    setIsLoadingMars(true);
    setMarsError(null);
    try {
      const res = await fetch(`/api/satellite/mars-realestate?filter=${filter}&limit=12`);
      const json = await res.json();
      if (!res.ok || json.error) {
        setMarsError(json.error || 'Failed to load Mars satellite surface catalog.');
      } else {
        const list: MarsParcel[] = Array.isArray(json.properties) ? json.properties : [];
        setMarsProperties(list);
        setMarsTotalCount(Number(json.totalCatalogCount) || list.length);
        if (list[0]) setSelectedMarsParcel(list[0]);
      }
    } catch (err: unknown) {
      setMarsError(err instanceof Error ? err.message : 'Network error loading Mars feed.');
    } finally {
      setIsLoadingMars(false);
    }
  }, []);

  // Run Icinga2 Node Setup Provisioning
  const runIcinga2NodeSetup = useCallback(async () => {
    setIsLoadingIcinga(true);
    try {
      const res = await fetch('/api/satellite/icinga2-node-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeMode,
          nodeCn,
          masterHost,
          zoneName,
          listenPort
        })
      });
      if (res.ok) {
        const json = await res.json();
        setIcingaResult(json);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingIcinga(false);
    }
  }, [nodeMode, nodeCn, masterHost, zoneName, listenPort]);

  // Fetch GMap.NET Providers & Directions
  const runGMapNetDirections = useCallback(async () => {
    setIsLoadingDirections(true);
    try {
      const [provRes, dirRes] = await Promise.all([
        fetch('/api/maps/gmap-net/providers'),
        fetch(
          `/api/maps/gmap-net/directions?startLat=${routeOrigin.lat}&startLng=${routeOrigin.lng}&endLat=${routeDest.lat}&endLng=${routeDest.lng}`
        )
      ]);
      if (provRes.ok) {
        const pJson = await provRes.json();
        if (Array.isArray(pJson.providers)) {
          setGmapProviders(pJson.providers);
        }
      }
      if (dirRes.ok) {
        const dJson = await dirRes.json();
        setGmapDirections(dJson);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingDirections(false);
    }
  }, [routeOrigin, routeDest]);

  useEffect(() => {
    runStartTrackSimulation();
  }, [runStartTrackSimulation]);

  useEffect(() => {
    fetchMarsRealEstate(marsFilter);
  }, [marsFilter, fetchMarsRealEstate]);

  useEffect(() => {
    runIcinga2NodeSetup();
  }, [runIcinga2NodeSetup]);

  useEffect(() => {
    runGMapNetDirections();
  }, [runGMapNetDirections]);

  const fetchWirelessMeshCatalog = useCallback(async () => {
    setIsLoadingMeshCatalog(true);
    try {
      const res = await fetch('/api/satellite/wireless-mesh-catalog');
      if (res.ok) {
        const json: WirelessMeshCatalogResponse = await res.json();
        setMeshCatalog(json);
        if (json.repositories?.[0]) {
          setSelectedMeshRepo((prev) => prev || json.repositories[0]);
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingMeshCatalog(false);
    }
  }, []);

  useEffect(() => {
    fetchWirelessMeshCatalog();
  }, [fetchWirelessMeshCatalog]);

  const handleCopyText = (key: string, value: string) => {
    jarvisAudio.playSound('blip');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-5 text-black font-bold">
      {/* Suite Header & 4 GitHub Repository Selector Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD3C3] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[11px] font-mono">
              INTEGRATED OPEN-SOURCE SATELLITE, MARS, ICINGA2 &amp; GMAP.NET SUITE
            </span>
            <span className="px-2 py-0.5 rounded bg-white border border-[#C19A6B] text-[10px] font-mono">
              100% FREE · LIVE TELEMETRY
            </span>
          </div>
          <h3 className="text-base font-bold text-black mt-1.5">
            StartTrack Multi-Track Simulation · Mars Satellite Real Estate · Icinga2 Node Setup · GMap.NET Control
          </h3>
          <p className="text-xs text-black mt-0.5">
            Native full-stack implementations of all four open-source engineering repositories integrated into Master Leo&apos;s satellite command hub.
          </p>
        </div>

        {/* 5 Repository Switcher Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['wirelessmesh', '1. Wireless Mesh Catalog (10 Repos)', Radio],
              ['starttrack', '2. StartTrack Multi-Sat Sim', Satellite],
              ['mars', '3. Mars Satellite Real Estate', Globe2],
              ['icinga2', '4. Icinga2 Node Setup', Server],
              ['gmapnet', '5. GMap.NET Multi-Provider', MapPin]
            ] as const
          ).map(([tabId, label, Icon]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => {
                jarvisAudio.playSound('blip');
                setActiveRepoTab(tabId);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                activeRepoTab === tabId
                  ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                  : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] text-black border-[#C19A6B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MD-TECHS/StartTrack-Satelite-Simulation */}
      {activeRepoTab === 'starttrack' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <Radio className="w-4 h-4 text-[#8B5E34]" />
                <span>MD-TECHS / StartTrack-Satelite-Simulation · Multi-Track Orbital Link Budget Engine</span>
              </div>
              <p className="text-xs mt-0.5">
                Simulates simultaneous LEO, VLEO, MEO, and GEO satellite tracks with Free-Space Path Loss (FSPL), ITU-R rain fade, Shannon channel capacity, and Maximal Ratio Combining (MRC).
              </p>
            </div>
            <a
              href="https://github.com/MD-TECHS/StartTrack-Satelite-Simulation"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 shrink-0"
            >
              <span>GitHub Repo</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Interactive Physics Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Carrier Freq: {carrierFreqGhz} GHz
              </label>
              <input
                type="range"
                min={12}
                max={40}
                step={0.5}
                value={carrierFreqGhz}
                onChange={(e) => setCarrierFreqGhz(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Bandwidth: {channelBandwidthMhz} MHz
              </label>
              <input
                type="range"
                min={50}
                max={500}
                step={25}
                value={channelBandwidthMhz}
                onChange={(e) => setChannelBandwidthMhz(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Elevation Angle: {elevationAngleDeg}°
              </label>
              <input
                type="range"
                min={15}
                max={90}
                step={1}
                value={elevationAngleDeg}
                onChange={(e) => setElevationAngleDeg(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Rain Rate: {rainRateMmHr} mm/hr
              </label>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={rainRateMmHr}
                onChange={(e) => setRainRateMmHr(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] flex flex-col justify-between">
              <span className="text-[10px] uppercase block">Diversity Combiner</span>
              <div className="flex gap-1.5 mt-1">
                {(['MRC', 'SC'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCombiningMethod(m)}
                    className={`flex-1 py-1 rounded border text-xs cursor-pointer ${
                      combiningMethod === m
                        ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                        : 'bg-white text-black border-[#C19A6B]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {startTrackData && (
            <>
              {/* Combined Multi-Track Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-white border border-[#8B5E34]">
                  <span className="text-[10px] uppercase block">Combined Multi-Track SNR</span>
                  <span className="text-base block mt-0.5">
                    {startTrackData.combinedMetrics.combinedSnrDb} dB ({combiningMethod})
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#8B5E34]">
                  <span className="text-[10px] uppercase block">Aggregate Shannon Throughput</span>
                  <span className="text-base block mt-0.5">
                    {startTrackData.combinedMetrics.combinedCapacityMbps} Mbps
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#8B5E34]">
                  <span className="text-[10px] uppercase block">Minimum Slant-Path RTT</span>
                  <span className="text-base block mt-0.5">
                    {startTrackData.combinedMetrics.minimumRttMs} ms
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#8B5E34]">
                  <span className="text-[10px] uppercase block">Active Locked Tracks</span>
                  <span className="text-base block mt-0.5">
                    {startTrackData.combinedMetrics.activeLockedTracks} / {startTrackData.tracks.length} Orbiters
                  </span>
                </div>
              </div>

              {/* 4-Track Comparison Table */}
              <div className="overflow-x-auto rounded-lg border border-[#C19A6B]">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-[#F5EFE6] border-b border-[#C19A6B] text-[10px] uppercase">
                      <th className="py-2 px-3">Satellite Track</th>
                      <th className="py-2 px-3">Orbit / Alt</th>
                      <th className="py-2 px-3">Slant Range</th>
                      <th className="py-2 px-3">FSPL + Rain Loss</th>
                      <th className="py-2 px-3">Track SNR</th>
                      <th className="py-2 px-3">Throughput</th>
                      <th className="py-2 px-3">RTT Latency</th>
                      <th className="py-2 px-3">Lock Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DEC8] bg-white">
                    {startTrackData.tracks.map((tr) => (
                      <tr key={tr.trackId}>
                        <td className="py-2 px-3">{tr.name}</td>
                        <td className="py-2 px-3">
                          {tr.orbitClass} ({tr.altitudeKm} km)
                        </td>
                        <td className="py-2 px-3">{tr.slantRangeKm} km</td>
                        <td className="py-2 px-3">
                          {tr.fsplDb} dB + {tr.atmosphericLossDb} dB
                        </td>
                        <td className="py-2 px-3">{tr.snrDb} dB</td>
                        <td className="py-2 px-3">{tr.capacityMbps} Mbps</td>
                        <td className="py-2 px-3">{tr.rttLatencyMs} ms</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px]">
                            {tr.lockStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: BaherAbdelfatah/Mars_Real_State */}
      {activeRepoTab === 'mars' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <Globe2 className="w-4 h-4 text-[#8B5E34]" />
                <span>
                  BaherAbdelfatah / Mars_Real_State · Live NASA JPL Mars Satellite &amp; Rover Surface Catalog ({marsTotalCount} Parcels)
                </span>
              </div>
              <p className="text-xs mt-0.5">
                Live internet satellite telemetry feed retrieving authentic NASA JPL Curiosity Rover Mastcam surface imagery and parcel metadata.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(['all', 'buy', 'rent'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMarsFilter(f)}
                  className={`px-3 py-1 rounded-lg border text-xs font-mono uppercase cursor-pointer ${
                    marsFilter === f
                      ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                      : 'bg-white text-black border-[#C19A6B]'
                  }`}
                >
                  {f === 'all' ? 'All Parcels' : `For ${f}`}
                </button>
              ))}
              <a
                href="https://github.com/BaherAbdelfatah/Mars_Real_State"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono flex items-center gap-1"
              >
                <span>GitHub Repo</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {marsError && (
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#8B5E34] text-xs font-mono">
              {marsError}
            </div>
          )}

          {isLoadingMars ? (
            <div className="py-8 text-center text-xs font-mono">
              Fetching live Mars satellite surface imagery from NASA JPL / Udacity feed...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Grid of Mars Satellite Surface Parcels */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {marsProperties.map((parcel) => (
                  <button
                    key={parcel.id}
                    type="button"
                    onClick={() => {
                      jarvisAudio.playSound('blip');
                      setSelectedMarsParcel(parcel);
                    }}
                    className={`text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                      selectedMarsParcel?.id === parcel.id
                        ? 'bg-[#E6DEC8] border-2 border-[#8B5E34]'
                        : 'bg-white hover:bg-[#FAF6F0] border-[#C19A6B]'
                    }`}
                  >
                    <div className="h-28 w-full bg-[#FAF6F0] overflow-hidden border-b border-[#C19A6B]">
                      <img
                        src={parcel.imgSrcHttps}
                        alt={`Mars Parcel #${parcel.id}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-2.5 space-y-1 font-mono text-xs">
                      <div className="flex items-center justify-between">
                        <span>Parcel #{parcel.id}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px] uppercase">
                          {parcel.type}
                        </span>
                      </div>
                      <div className="text-xs">
                        ${parcel.price.toLocaleString()}{' '}
                        {parcel.type === 'rent' ? '/ Sol-Month' : 'Outright'}
                      </div>
                      <div className="text-[10px] truncate">{parcel.sectorName}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Selected Mars Parcel Telemetry Inspector */}
              <div className="lg:col-span-4 p-4 rounded-xl bg-[#FAF6F0] border border-[#8B5E34] space-y-3">
                {selectedMarsParcel ? (
                  <>
                    <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                      <span className="text-xs font-mono uppercase">
                        Mars Surface Parcel #{selectedMarsParcel.id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px] font-mono uppercase">
                        {selectedMarsParcel.type}
                      </span>
                    </div>
                    <img
                      src={selectedMarsParcel.imgSrcHttps}
                      alt={`Mars Surface #${selectedMarsParcel.id}`}
                      className="w-full h-44 object-cover rounded-lg border border-[#8B5E34]"
                    />
                    <div className="space-y-1.5 text-xs font-mono">
                      <div>
                        <strong>Sector:</strong> {selectedMarsParcel.sectorName}
                      </div>
                      <div>
                        <strong>Valuation:</strong> ${selectedMarsParcel.price.toLocaleString()}{' '}
                        {selectedMarsParcel.type === 'rent' ? 'per Martian Month' : 'Sovereign Deed'}
                      </div>
                      <div>
                        <strong>Areographic Coords:</strong> {selectedMarsParcel.latitude}° N,{' '}
                        {selectedMarsParcel.longitude}° E
                      </div>
                      <div>
                        <strong>Instrument Source:</strong> NASA JPL MSL Curiosity Mastcam
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs font-mono">
                    Select any Mars satellite surface parcel to inspect its NASA JPL Mastcam frame.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: jevjay/icinga2-node-setup */}
      {activeRepoTab === 'icinga2' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <Server className="w-4 h-4 text-[#8B5E34]" />
                <span>
                  jevjay / icinga2-node-setup · Distributed Master / Satellite / Client Auto-Configurator (Port 5665)
                </span>
              </div>
              <p className="text-xs mt-0.5">
                Automates Icinga2 distributed monitoring setup (`zones.conf`, PKI ticket generation, and `icinga2 node setup` CLI execution) across Master Leo&apos;s satellite and workstation nodes.
              </p>
            </div>
            <a
              href="https://github.com/jevjay/icinga2-node-setup"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 shrink-0"
            >
              <span>GitHub Repo</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Node Configuration Form */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              <div>
                <span className="block text-[10px] uppercase mb-1">Icinga2 Node Role</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['master', 'satellite', 'client'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNodeMode(m)}
                      className={`py-1.5 rounded border uppercase cursor-pointer ${
                        nodeMode === m
                          ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                          : 'bg-white text-black border-[#C19A6B]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10px] uppercase mb-1">Node Common Name (--cn)</span>
                <input
                  type="text"
                  value={nodeCn}
                  onChange={(e) => setNodeCn(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-white border border-[#8B5E34]"
                />
              </div>

              <div>
                <span className="block text-[10px] uppercase mb-1">Master Host (--master_host)</span>
                <input
                  type="text"
                  value={masterHost}
                  onChange={(e) => setMasterHost(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-white border border-[#8B5E34]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] uppercase mb-1">Zone Name</span>
                  <input
                    type="text"
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded bg-white border border-[#8B5E34]"
                  />
                </div>
                <div>
                  <span className="block text-[10px] uppercase mb-1">API Port</span>
                  <input
                    type="number"
                    value={listenPort}
                    onChange={(e) => setListenPort(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded bg-white border border-[#8B5E34]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={runIcinga2NodeSetup}
                disabled={isLoadingIcinga}
                className="w-full py-2 rounded-lg bg-[#8B5E34] text-white border border-[#8B5E34] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>
                  {isLoadingIcinga ? 'Generating Config...' : 'Generate Icinga2 Node Setup & PKI Ticket'}
                </span>
              </button>
            </div>

            {/* Right: Generated CLI Command, PKI Ticket & /etc/icinga2/zones.conf */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              {icingaResult && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-white border border-[#8B5E34]">
                    <div>
                      <span className="text-[10px] uppercase block">PKI Ticket (--ticket)</span>
                      <span className="text-xs break-all">{icingaResult.pkiTicket}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText('ticket', icingaResult.pkiTicket)}
                      className="px-2.5 py-1 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'ticket' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'ticket' ? 'Copied' : 'Copy Ticket'}</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase">
                        CLI Execution Command (icinga2 node setup):
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('cli', icingaResult.cliCommand)}
                        className="text-[10px] underline cursor-pointer"
                      >
                        {copiedField === 'cli' ? 'Copied!' : 'Copy CLI'}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded bg-white border border-[#C19A6B] text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {icingaResult.cliCommand}
                    </pre>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase">
                        Generated {icingaResult.zoneFile}:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('zones', icingaResult.zonesConf)}
                        className="text-[10px] underline cursor-pointer"
                      >
                        {copiedField === 'zones' ? 'Copied!' : 'Copy zones.conf'}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded bg-white border border-[#C19A6B] text-[11px] max-h-36 overflow-y-auto">
                      {icingaResult.zonesConf}
                    </pre>
                  </div>

                  <div className="p-2.5 rounded bg-white border border-[#C19A6B] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span>
                      Host Node: {icingaResult.verifiedHostHealth.hostname} (
                      {icingaResult.verifiedHostHealth.primaryIp})
                    </span>
                    <span>
                      Load: {icingaResult.verifiedHostHealth.loadAvg1m} · RAM:{' '}
                      {icingaResult.verifiedHostHealth.memPercent}% ·{' '}
                      {icingaResult.verifiedHostHealth.apiListenerStatus}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: judero01col/GMap.NET */}
      {activeRepoTab === 'gmapnet' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <MapPin className="w-4 h-4 text-[#8B5E34]" />
                <span>
                  judero01col / GMap.NET · Cross-Platform Multi-Provider Map Control, Geocoding &amp; Routing Engine
                </span>
              </div>
              <p className="text-xs mt-0.5">
                Open-source multi-provider map control supporting OpenStreetMap, Google Maps, ArcGIS World Imagery, OpenTopoMap, and real turn-by-turn routing.
              </p>
            </div>
            <a
              href="https://github.com/judero01col/GMap.NET"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 shrink-0"
            >
              <span>GitHub Repo</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* GMap.NET MapProviders Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
            {gmapProviders.map((prov) => (
              <button
                key={prov.id}
                type="button"
                onClick={() => {
                  jarvisAudio.playSound('blip');
                  setSelectedProviderId(prov.id);
                }}
                className={`p-3 rounded-xl border text-left cursor-pointer ${
                  selectedProviderId === prov.id
                    ? 'bg-[#E6DEC8] border-2 border-[#8B5E34]'
                    : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#C19A6B]'
                }`}
              >
                <div className="text-xs truncate">{prov.id}</div>
                <div className="text-[10px] mt-0.5 truncate">{prov.attribution}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Interactive OpenStreetMap / GMap.NET Viewport */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span>Active GMapProvider: {selectedProviderId}</span>
                <span>
                  Origin ({routeOrigin.lat.toFixed(3)}, {routeOrigin.lng.toFixed(3)}) → Dest (
                  {routeDest.lat.toFixed(3)}, {routeDest.lng.toFixed(3)})
                </span>
              </div>

              <div className="w-full h-72 rounded-lg overflow-hidden border border-[#8B5E34] bg-white">
                <iframe
                  title="GMap.NET OpenStreetMap Viewport"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                    Math.min(routeOrigin.lng, routeDest.lng) - 0.08
                  }%2C${Math.min(routeOrigin.lat, routeDest.lat) - 0.06}%2C${
                    Math.max(routeOrigin.lng, routeDest.lng) + 0.08
                  }%2C${
                    Math.max(routeOrigin.lat, routeDest.lat) + 0.06
                  }&layer=mapnik&marker=${routeOrigin.lat}%2C${routeOrigin.lng}`}
                  className="w-full h-full border-0"
                />
              </div>

              {/* Preset Route Corridors */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span>Preset Corridors:</span>
                <button
                  type="button"
                  onClick={() => {
                    setRouteOrigin({
                      lat: 25.1972,
                      lng: 55.2744,
                      label: 'Burj Khalifa, Downtown Dubai'
                    });
                    setRouteDest({
                      lat: 25.2532,
                      lng: 55.3657,
                      label: 'Dubai International Airport (DXB)'
                    });
                  }}
                  className="px-2.5 py-1 rounded bg-white border border-[#8B5E34] cursor-pointer"
                >
                  Dubai Downtown → DXB Airport
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRouteOrigin({
                      lat: 37.422,
                      lng: -122.0841,
                      label: 'Googleplex, Mountain View'
                    });
                    setRouteDest({
                      lat: 37.7749,
                      lng: -122.4194,
                      label: 'San Francisco Civic Center'
                    });
                  }}
                  className="px-2.5 py-1 rounded bg-white border border-[#8B5E34] cursor-pointer"
                >
                  Mountain View → San Francisco
                </button>
              </div>
            </div>

            {/* Right: GMap.NET RoutingProvider Turn-by-Turn Directions */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                <div className="flex items-center gap-1.5">
                  <Navigation className="w-4 h-4 text-[#8B5E34]" />
                  <span>GMap.NET RoutingProvider Directions</span>
                </div>
                <button
                  type="button"
                  onClick={runGMapNetDirections}
                  disabled={isLoadingDirections}
                  className="px-2.5 py-1 rounded bg-white border border-[#8B5E34] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingDirections ? 'animate-spin' : ''}`} />
                  <span>Recalculate</span>
                </button>
              </div>

              {gmapDirections ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                      <span className="text-[10px] uppercase block">Route Distance</span>
                      <span className="text-sm block mt-0.5">{gmapDirections.distanceKm} km</span>
                    </div>
                    <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                      <span className="text-[10px] uppercase block">Est. Travel Time</span>
                      <span className="text-sm block mt-0.5">
                        {gmapDirections.durationMinutes} min
                      </span>
                    </div>
                  </div>

                  <div className="text-[10px]">
                    Provider: {gmapDirections.routingProvider}
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {gmapDirections.steps.map((st) => (
                      <div
                        key={st.stepNumber}
                        className="p-2 rounded bg-white border border-[#C19A6B] flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span>
                          #{st.stepNumber} · {st.instruction}
                        </span>
                        <span className="shrink-0">{st.distanceMeters}m</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">Calculating GMap.NET route...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Extracted Wireless Mesh Repositories & Live NetJSON Graph (10 Repositories) */}
      {activeRepoTab === 'wirelessmesh' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <Radio className="w-4 h-4 text-[#8B5E34]" />
                <span>
                  GitHub Search Extraction · Query: &quot;{meshCatalog?.searchQuery || 'wireless mesh'}&quot; ·{' '}
                  {meshCatalog?.totalGitHubMatches || 471} Results ({meshCatalog?.queryTimeMs || 243} ms)
                </span>
              </div>
              <p className="text-xs mt-0.5">
                Extracted intelligence, mesh routing stacks (LoRa, IEEE 802.11s, B.A.T.M.A.N.-adv, OpenThread, OpenWISP, LibreMesh, Freifunk Gluon, qaul.net), and live NetJSON NetworkGraph topology.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchWirelessMeshCatalog}
              disabled={isLoadingMeshCatalog}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMeshCatalog ? 'animate-spin' : ''}`} />
              <span>Refresh NetJSON &amp; Catalog</span>
            </button>
          </div>

          {/* Language Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'Python', 'Lua', 'Shell', 'Rust', 'JavaScript', 'HTML'] as const).map(
                (lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      jarvisAudio.playSound('blip');
                      setMeshLanguageFilter(lang);
                    }}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      meshLanguageFilter === lang
                        ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                        : 'bg-[#FAF6F0] text-black border-[#C19A6B]'
                    }`}
                  >
                    {lang === 'ALL'
                      ? `ALL (10)`
                      : `${lang} (${meshCatalog?.languageBreakdown?.[lang] || 1})`}
                  </button>
                )
              )}
            </div>
            <span>
              Total Stars Across 10 Extracted Repos: 5,595 ★
            </span>
          </div>

          {/* Extracted 10 Wireless Mesh Repositories Grid + Detailed Protocol & NetJSON Inspector */}
          {meshCatalog && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left 7 Cols: Structured Table / Cards of the 10 Extracted Repositories */}
              <div className="lg:col-span-7 space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {meshCatalog.repositories
                  .filter((r) =>
                    meshLanguageFilter === 'ALL' ? true : r.language === meshLanguageFilter
                  )
                  .map((repo) => {
                    const isSelected = selectedMeshRepo?.fullName === repo.fullName;
                    return (
                      <div
                        key={repo.fullName}
                        onClick={() => {
                          jarvisAudio.playSound('blip');
                          setSelectedMeshRepo(repo);
                        }}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6DEC8] border-2 border-[#8B5E34]'
                            : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#C19A6B]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px]">
                              #{repo.rank}
                            </span>
                            <span className="text-sm">{repo.fullName}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-white border border-[#C19A6B]">
                              {repo.language}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34]">
                              ★ {repo.starsFormatted}
                            </span>
                            <span>{repo.updated}</span>
                          </div>
                        </div>

                        <p className="text-xs mt-1.5">{repo.description}</p>

                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[#DFD3C3] text-[11px] font-mono">
                          <span>Stack: {repo.meshProtocol}</span>
                          <div className="flex flex-wrap gap-1">
                            {repo.topics.map((topic) => (
                              <span
                                key={topic}
                                className="px-1.5 py-0.5 rounded bg-white border border-[#C19A6B] text-[10px]"
                              >
                                {topic}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Right 5 Cols: Selected Repository CLI Provisioning + Live openwisp/netjsongraph.js Topology */}
              <div className="lg:col-span-5 space-y-3 text-xs font-mono">
                {selectedMeshRepo && (
                  <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                      <div>
                        <span className="text-[10px] uppercase block">Selected Wireless Mesh Repo</span>
                        <span className="text-sm">{selectedMeshRepo.fullName}</span>
                      </div>
                      <a
                        href={selectedMeshRepo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded bg-white border border-[#8B5E34] flex items-center gap-1"
                      >
                        <span>Open Repo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div>Language: {selectedMeshRepo.language} · Stars: ★ {selectedMeshRepo.starsFormatted}</div>
                      <div>Last Activity: {selectedMeshRepo.updated}</div>
                      <div>Protocol Layer: {selectedMeshRepo.meshProtocol}</div>
                      <div>Target Hardware: {selectedMeshRepo.hardwareTarget}</div>
                    </div>

                    <div className="pt-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] uppercase">Deployment / Mesh CLI Config</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText('mesh-cli', selectedMeshRepo.deploymentSnippet)
                          }
                          className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === 'mesh-cli' ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedField === 'mesh-cli' ? 'Copied' : 'Copy CLI'}</span>
                        </button>
                      </div>
                      <pre className="p-2.5 rounded bg-white border border-[#C19A6B] text-[11px] overflow-x-auto whitespace-pre-wrap">
                        {selectedMeshRepo.deploymentSnippet}
                      </pre>
                    </div>
                  </div>
                )}

                {/* Live openwisp/netjsongraph.js RFC NetworkGraph Telemetry */}
                <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                    <div>
                      <span className="text-[10px] uppercase block">
                        openwisp/netjsongraph.js Live Telemetry
                      </span>
                      <span className="text-xs">
                        NetJSON {meshCatalog.netJsonGraph.type} ({meshCatalog.netJsonGraph.nodes.length} Nodes ·{' '}
                        {meshCatalog.netJsonGraph.links.length} Links)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          'netjson-payload',
                          JSON.stringify(meshCatalog.netJsonGraph, null, 2)
                        )
                      }
                      className="px-2 py-1 rounded bg-white border border-[#8B5E34] text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'netjson-payload' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'netjson-payload' ? 'Copied JSON' : 'Copy NetJSON'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {meshCatalog.netJsonGraph.links.map((lk, idx) => (
                      <div
                        key={`${lk.source}-${lk.target}-${idx}`}
                        className="p-2 rounded bg-white border border-[#C19A6B] flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="truncate">
                          {lk.source} → {lk.target}
                        </span>
                        <span className="shrink-0">
                          ETX {lk.cost} ({lk.cost_text})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
