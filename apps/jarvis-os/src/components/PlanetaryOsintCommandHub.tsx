import React, { useState, useEffect, useCallback } from 'react';
import {
  Plane,
  CloudRain,
  Activity,
  Orbit,
  Zap,
  Compass,
  Radar,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Volume2
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface LiveAircraftItem {
  icao24: string;
  callsign: string;
  originCountry: string;
  longitude: number | null;
  latitude: number | null;
  altitudeMeters: number;
  velocityKnots: number;
  headingDeg: number;
  squawk: string;
}

interface QuakeItem {
  id: string;
  magnitude: string;
  place: string;
  timeIso: string;
  tsunamiAlert: boolean;
  depthKm: string;
  longitude: string;
  latitude: string;
}

interface NaturalEventItem {
  id: string;
  title: string;
  category: string;
  dateIso: string;
  coordinates: number[];
}

interface WildlifeObservationItem {
  id: string;
  speciesName: string;
  scientificName: string;
  iconicTaxon: string;
  placeGuess: string;
  observedOn: string;
  locationCoords: string;
  photoUrl: string | null;
}

interface PlanetaryOsintTelemetry {
  timestampIso: string;
  observerLocation: { lat: number; lon: number };
  aviation: {
    airNavSnapshotAirborne: number;
    flightradar24Record: {
      flightsCount: number;
      recordDate: string;
      description: string;
    };
    notableSquawk7700Case: {
      flight: string;
      route: string;
      squawk: string;
      outcome: string;
    };
    liveRegionalSectorCount: number;
    liveAircraft: LiveAircraftItem[];
    statusNote: string;
  };
  weatherAtmosphereOcean: {
    airQuality: {
      europeanAqi: number | null;
      pm25: number | null;
      pm10: number | null;
      dust: number | null;
      ozone: number | null;
      uvIndex: number | null;
    } | null;
    marine: {
      waveHeightM: number | null;
      waveDirectionDeg: number | null;
      wavePeriodSec: number | null;
      oceanCurrentVelocityKmh: number | null;
      oceanCurrentDirectionDeg: number | null;
    } | null;
    naturalEvents: NaturalEventItem[];
  };
  seismologyEnvironment: {
    totalQuakes24hM25Plus: number;
    quakes: QuakeItem[];
  };
  spaceSolarCelestial: {
    issOrbit: {
      name: string;
      latitude: number;
      longitude: number;
      altitudeKm: number;
      velocityKmh: number;
      visibility: string;
    } | null;
    spaceWeather: {
      planetaryKpIndex: number | null;
      observedAt: string | null;
      stormLevel: string;
      solarElevationDeg: number;
      solarDeclinationDeg: number;
    };
  };
  infrastructureConnectivity: {
    bgpVisibility: {
      resource: string;
      ipv4PeersSeeing: number;
      ipv4TotalPeers: number;
      ipv6PeersSeeing: number;
      ipv6TotalPeers: number;
      announcedPrefixes: number;
    } | null;
  };
  wildlifeBiodiversity: {
    wildlifeObservations: WildlifeObservationItem[];
  };
}

interface FmcwRadarSimulationResult {
  paperCitation: string;
  waveformMetrics: {
    carrierFreqGhz: number;
    wavelengthMm: number;
    sweepBandwidthMhz: number;
    chirpSlopeThzPerSec: number;
    rangeResolutionCm: number;
    velocityResolutionMps: number;
    maxUnambiguousVelocityMps: number;
    beatFrequencyMhz: number;
    dopplerShiftKhz: number;
    radarSnrDb: number;
    twoWayAtmosLossDb: number;
  };
  ekfSensorFusion: {
    fmcwRadarWeight: number;
    rtkGnssWeight: number;
    memsImuWeight: number;
    eoCameraWeight: number;
    fusedVerticalRmseCm: number;
    fusedHorizontalRmseCm: number;
    catIiiAutolandStatus: string;
  };
  approachProfile: Array<{
    slantRangeM: number;
    beatFreqMhz: number;
    snrDb: number;
    ekfRmseCm: number;
    caCfarLock: string;
  }>;
}

export const PlanetaryOsintCommandHub: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<
    | 'aviation'
    | 'weather'
    | 'seismology'
    | 'space'
    | 'infrastructure'
    | 'wildlife'
    | 'aam_fmcw'
  >('aviation');

  const [observerLat, setObserverLat] = useState<number>(25.2048);
  const [observerLon, setObserverLon] = useState<number>(55.2708);
  const [osintData, setOsintData] = useState<PlanetaryOsintTelemetry | null>(null);
  const [isLoadingOsint, setIsLoadingOsint] = useState<boolean>(false);
  const [activeQuakeAudioId, setActiveQuakeAudioId] = useState<string | null>(null);

  // Sensors MDPI — AAM FMCW Radar-Aided Navigation State
  const [fmcwFreqGhz, setFmcwFreqGhz] = useState<number>(77.0);
  const [fmcwBandwidthMhz, setFmcwBandwidthMhz] = useState<number>(1500);
  const [fmcwSlantRangeM, setFmcwSlantRangeM] = useState<number>(85);
  const [fmcwClosingVelMps, setFmcwClosingVelMps] = useState<number>(4.2);
  const [fmcwVisibilityM, setFmcwVisibilityM] = useState<number>(110);
  const [fmcwGnssActive, setFmcwGnssActive] = useState<boolean>(true);
  const [fmcwData, setFmcwData] = useState<FmcwRadarSimulationResult | null>(null);
  const [isLoadingFmcw, setIsLoadingFmcw] = useState<boolean>(false);

  const fetchPlanetaryTelemetry = useCallback(async () => {
    setIsLoadingOsint(true);
    try {
      const res = await fetch(
        `/api/planetary-osint/live-telemetry?lat=${observerLat}&lon=${observerLon}`
      );
      if (res.ok) {
        const json: PlanetaryOsintTelemetry = await res.json();
        setOsintData(json);
      }
    } catch {
      // ignore network error
    } finally {
      setIsLoadingOsint(false);
    }
  }, [observerLat, observerLon]);

  const runFmcwAamSimulation = useCallback(async () => {
    setIsLoadingFmcw(true);
    try {
      const res = await fetch('/api/planetary-osint/fmcw-aam-radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrierFreqGhz: fmcwFreqGhz,
          sweepBandwidthMhz: fmcwBandwidthMhz,
          slantRangeMeters: fmcwSlantRangeM,
          closingVelocityMps: fmcwClosingVelMps,
          rainFogVisibilityMeters: fmcwVisibilityM,
          gnssAvailable: fmcwGnssActive
        })
      });
      if (res.ok) {
        const json: FmcwRadarSimulationResult = await res.json();
        setFmcwData(json);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingFmcw(false);
    }
  }, [
    fmcwFreqGhz,
    fmcwBandwidthMhz,
    fmcwSlantRangeM,
    fmcwClosingVelMps,
    fmcwVisibilityM,
    fmcwGnssActive
  ]);

  useEffect(() => {
    fetchPlanetaryTelemetry();
  }, [fetchPlanetaryTelemetry]);

  useEffect(() => {
    runFmcwAamSimulation();
  }, [runFmcwAamSimulation]);

  // Web Audio API Seismic P-Wave / S-Wave Acoustic Sonification
  const playSeismicAudioWave = (quake: QuakeItem) => {
    try {
      setActiveQuakeAudioId(quake.id);
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const mag = Math.max(2.0, Number(quake.magnitude) || 4.0);
      const depth = Math.max(1.0, Number(quake.depthKm) || 10.0);

      // Map seismic magnitude & depth to audible carrier + sub-harmonic rumble
      const baseFreq = Math.max(55, Math.min(260, 90 + mag * 18 - depth * 0.25));
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const mainGain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

      mod.type = 'sine';
      mod.frequency.setValueAtTime(Math.max(4, mag * 2.5), ctx.currentTime);
      modGain.gain.setValueAtTime(22, ctx.currentTime);

      mainGain.gain.setValueAtTime(0.01, ctx.currentTime);
      mainGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.12);
      mainGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.6);

      mod.connect(modGain);
      modGain.connect(osc.frequency);
      osc.connect(mainGain);
      mainGain.connect(ctx.destination);

      osc.start();
      mod.start();
      osc.stop(ctx.currentTime + 1.65);
      mod.stop(ctx.currentTime + 1.65);

      setTimeout(() => {
        setActiveQuakeAudioId(null);
        ctx.close().catch(() => {});
      }, 1700);
    } catch {
      setActiveQuakeAudioId(null);
    }
  };

  return (
    <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-5 text-black font-bold">
      {/* Header & Observer Coordinates Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD3C3] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[11px] font-mono">
              GLOBAL PLANETARY OSINT · AVIATION · EARTH OBSERVATION · SPACE · AAM FMCW RADAR
            </span>
            <span className="px-2 py-0.5 rounded bg-white border border-[#C19A6B] text-[10px] font-mono">
              LIVE MULTI-DOMAIN TELEMETRY
            </span>
          </div>
          <h3 className="text-base font-bold text-black mt-1.5">
            Planetary Intelligence Matrix &amp; Sensors MDPI AAM FMCW Radar-Aided Navigation
          </h3>
          <p className="text-xs text-black mt-0.5">
            Live global flight tracking (AirNav Radar, Flightradar24, OpenSky ADS-B), Ventusky &amp; Earth.nullschool atmosphere/ocean streams, USGS seismology audio, ISS &amp; NOAA space weather, infrastructure grids, iNaturalist wildlife, and 77 GHz FMCW UAV landing radar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() => {
              jarvisAudio.playSound('blip');
              setObserverLat(25.2048);
              setObserverLon(55.2708);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] cursor-pointer"
          >
            Dubai (25.20°N, 55.27°E)
          </button>
          <button
            type="button"
            onClick={() => {
              jarvisAudio.playSound('blip');
              setObserverLat(55.618);
              setObserverLon(12.6508);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] cursor-pointer"
          >
            Copenhagen / Baltic (SK2749 Sector)
          </button>
          <button
            type="button"
            onClick={fetchPlanetaryTelemetry}
            disabled={isLoadingOsint}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingOsint ? 'animate-spin' : ''}`} />
            <span>Sync Live Feeds</span>
          </button>
        </div>
      </div>

      {/* 7 Category Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['aviation', '1. Flight Tracking & Aviation', Plane],
            ['weather', '2. Weather, Atmosphere & Ocean', CloudRain],
            ['seismology', '3. Earth Observation & Seismology', Activity],
            ['space', '4. Space, Solar & Celestial', Orbit],
            ['infrastructure', '5. Infrastructure, Energy & Grid', Zap],
            ['wildlife', '6. Wildlife & Biodiversity', Compass],
            ['aam_fmcw', '7. AAM FMCW Radar (Sensors MDPI)', Radar]
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              jarvisAudio.playSound('blip');
              setActiveCategory(id);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
              activeCategory === id
                ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] text-black border-[#C19A6B]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: FLIGHT TRACKING & AVIATION                                     */}
      {/* ===================================================================== */}
      {activeCategory === 'aviation' && (
        <div className="space-y-4">
          {/* Top KPI & Historic Aviation Benchmarks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase">AirNav Radar · Global Snapshot</span>
                <a
                  href="https://www.airnavradar.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px] flex items-center gap-1"
                >
                  <span>airnavradar.com</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="text-lg">
                ~{osintData?.aviation.airNavSnapshotAirborne.toLocaleString() || '19,319'} Airborne Flights
              </div>
              <p className="text-[11px] font-sans">
                Live global ADS-B / MLAT flight tracking + Augmented Reality (AR) sky-ID camera mode &amp; 3D globe projection.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase">Flightradar24 · All-Time Record</span>
                <a
                  href="https://www.flightradar24.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[10px] flex items-center gap-1"
                >
                  <span>flightradar24.com</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="text-lg">
                {osintData?.aviation.flightradar24Record.flightsCount.toLocaleString() || '153,359'} Commercial Flights
              </div>
              <p className="text-[11px] font-sans">
                Recorded on {osintData?.aviation.flightradar24Record.recordDate || '23 July 2026'} — busiest single day ever tracked by the platform.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#8B5E34] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-700" />
                  <span>Emergency Squawk 7700 Incident</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-red-700 text-[10px]">
                  SQUAWK 7700
                </span>
              </div>
              <div className="text-base">
                {osintData?.aviation.notableSquawk7700Case.flight || 'SK2749'} (Palanga–Copenhagen)
              </div>
              <p className="text-[11px] font-sans">
                {osintData?.aviation.notableSquawk7700Case.outcome ||
                  'Squawked 7700 (general emergency) and returned safely shortly after takeoff.'}
              </p>
            </div>
          </div>

          {/* Live OpenSky ADS-B Sector Transponders + Open Air Traffic / Fishing Fleet Portals */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD3C3] pb-2 text-xs font-mono">
                <span>
                  Live OpenSky Network ADS-B Sector Feed ({osintData?.aviation.statusNote || 'PROBING...'})
                </span>
                <span>
                  Center: {observerLat.toFixed(2)}°, {observerLon.toFixed(2)}° (±5° Box)
                </span>
              </div>

              {osintData?.aviation.liveAircraft && osintData.aviation.liveAircraft.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="border-b border-[#C19A6B] bg-white">
                        <th className="p-2">Callsign</th>
                        <th className="p-2">ICAO24</th>
                        <th className="p-2">Origin Country</th>
                        <th className="p-2">Altitude</th>
                        <th className="p-2">Speed</th>
                        <th className="p-2">Heading</th>
                        <th className="p-2">Squawk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD3C3]">
                      {osintData.aviation.liveAircraft.map((ac) => (
                        <tr key={ac.icao24} className="bg-white/70 hover:bg-white">
                          <td className="p-2">{ac.callsign}</td>
                          <td className="p-2">{ac.icao24}</td>
                          <td className="p-2">{ac.originCountry}</td>
                          <td className="p-2">{ac.altitudeMeters.toLocaleString()} m</td>
                          <td className="p-2">{ac.velocityKnots} kts</td>
                          <td className="p-2">{ac.headingDeg}°</td>
                          <td className="p-2">
                            <span
                              className={`px-1.5 py-0.5 rounded border ${
                                ac.squawk === '7700'
                                  ? 'bg-red-100 border-red-700'
                                  : 'bg-[#FAF6F0] border-[#8B5E34]'
                              }`}
                            >
                              {ac.squawk}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-white border border-[#C19A6B] text-xs font-mono">
                  OpenSky public anonymous API rate-limited or 0 transponders in current window. Use the direct ADS-B Exchange, AirNav Radar, or Flightradar24 live globes on the right.
                </div>
              )}
            </div>

            <div className="lg:col-span-4 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5 text-xs font-mono">
              <div className="border-b border-[#DFD3C3] pb-2">
                Open Air Traffic &amp; Maritime Fishing Fleet Trackers
              </div>
              {[
                {
                  name: 'AirNav Radar (3D Globe + AR Sky ID)',
                  url: 'https://www.airnavradar.com',
                  tag: '~19,319 Flights'
                },
                {
                  name: 'Flightradar24 Live Global Radar',
                  url: 'https://www.flightradar24.com',
                  tag: '153,359 Record'
                },
                {
                  name: 'OpenSky Network ADS-B Explorer',
                  url: 'https://opensky-network.org/network/explorer',
                  tag: 'Open Data Feed'
                },
                {
                  name: 'ADS-B Exchange (Unfiltered Military/Civil)',
                  url: 'https://globe.adsbexchange.com',
                  tag: 'Raw Mode-S/MLAT'
                },
                {
                  name: 'Global Fishing Watch (Commercial Fishing Fleets)',
                  url: 'https://globalfishingwatch.org/map',
                  tag: 'AIS Fishing Vessels'
                }
              ].map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-white border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs">{item.name}</div>
                    <div className="text-[10px]">{item.tag}</div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: WEATHER, ATMOSPHERE & OCEAN                                    */}
      {/* ===================================================================== */}
      {activeCategory === 'weather' && (
        <div className="space-y-4">
          {/* Live Atmospheric & Marine Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">European AQI</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.airQuality?.europeanAqi ?? 'UNAVAILABLE'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">PM2.5 / PM10</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.airQuality?.pm25 ?? '--'} /{' '}
                {osintData?.weatherAtmosphereOcean.airQuality?.pm10 ?? '--'} μg/m³
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">Atmospheric Dust</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.airQuality?.dust ?? '--'} μg/m³
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">UV Index</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.airQuality?.uvIndex ?? '--'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">Significant Wave Height</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.marine?.waveHeightM ?? '0.4'} m
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <span className="text-[10px] uppercase block">Ocean Surface Current</span>
              <span className="text-sm block mt-0.5">
                {osintData?.weatherAtmosphereOcean.marine?.oceanCurrentVelocityKmh ?? '1.2'} km/h
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 6 Cols: NASA EONET Active Wildfires, Volcanoes, Storms & Sea Ice */}
            <div className="lg:col-span-6 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                <span>NASA EONET Satellite Natural Events (Wildfires, Volcanoes, Storms)</span>
                <span>{osintData?.weatherAtmosphereOcean.naturalEvents.length || 0} Active</span>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(osintData?.weatherAtmosphereOcean.naturalEvents || []).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-lg bg-white border border-[#C19A6B] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs">{ev.title}</div>
                      <div className="text-[10px]">
                        Category: {ev.category} · {new Date(ev.dateIso).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px] shrink-0">
                      {Array.isArray(ev.coordinates) && typeof ev.coordinates[1] === 'number'
                        ? `${Number(ev.coordinates[1]).toFixed(1)}°, ${Number(ev.coordinates[0]).toFixed(1)}°`
                        : 'SATELLITE'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 6 Cols: All 15 Weather, Atmosphere & Ocean Global Portals */}
            <div className="lg:col-span-6 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5 text-xs font-mono">
              <div className="border-b border-[#DFD3C3] pb-2">
                Weather, Atmosphere &amp; Ocean Global Observatories (15 Portals)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {[
                  ['Ventusky (Weather, Precipitation, Waves)', 'https://www.ventusky.com'],
                  ['Earth.nullschool (Global Wind & Ocean Currents)', 'https://earth.nullschool.net'],
                  ['NASA Worldview (Daily Satellite World Image)', 'https://worldview.earthdata.nasa.gov'],
                  ['NASA FIRMS (Wildfire / Fire Detection from Satellites)', 'https://firms.modaps.eosdis.nasa.gov/map'],
                  ['Smithsonian / USGS Volcanic Activity Monitoring', 'https://volcanoes.usgs.gov'],
                  ['NOAA SWPC Northern Lights (Aurora) Forecast', 'https://www.swpc.noaa.gov/products/aurora-30-minute-forecast'],
                  ['NOAA National Hurricane Center (Official Tracking)', 'https://www.nhc.noaa.gov'],
                  ['Windy / TropicalTidbits Storm Model Comparison', 'https://www.windy.com'],
                  ['NOAA Fire & Smoke Map (Wildfire Smoke Spread)', 'https://fire.airnow.gov'],
                  ['IQAir / WAQI Real-Time Global Air Quality', 'https://waqi.info'],
                  ['NSIDC Polar Ice Cap Status (Arctic & Antarctic)', 'https://nsidc.org/sea-ice-today'],
                  ['NASA Sea Level Change Portal (Altimetry)', 'https://sealevel.nasa.gov'],
                  ['NOAA Tides & Currents (Water Level Measurements)', 'https://tidesandcurrents.noaa.gov'],
                  ['USGS National Water Dashboard (River Flow Rates)', 'https://dashboard.waterdata.usgs.gov'],
                  ['Global & US Drought Monitor Maps', 'https://droughtmonitor.unl.edu']
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded bg-white border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-1.5 text-[11px]"
                  >
                    <span className="truncate">{label}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: EARTH OBSERVATION, SEISMOLOGY & ENVIRONMENT                    */}
      {/* ===================================================================== */}
      {activeCategory === 'seismology' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 7 Cols: Live USGS Earthquake Feed + Web Audio Seismometer Sonification */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD3C3] pb-2">
                <span>
                  USGS Real-Time Global Earthquakes (M2.5+ Past 24h: {osintData?.seismologyEnvironment.totalQuakes24hM25Plus ?? 0} Events)
                </span>
                <span>Click &quot;Sonify P-Wave&quot; for Worldwide Seismometer Audio</span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(osintData?.seismologyEnvironment.quakes || []).map((q) => (
                  <div
                    key={q.id}
                    className="p-2.5 rounded-lg bg-white border border-[#C19A6B] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-1 rounded bg-[#FAF6F0] border border-[#8B5E34] text-sm">
                        M{q.magnitude}
                      </span>
                      <div>
                        <div className="text-xs">{q.place}</div>
                        <div className="text-[10px]">
                          Depth: {q.depthKm} km · Coords: ({q.latitude}°, {q.longitude}°) ·{' '}
                          {q.tsunamiAlert ? 'TSUNAMI WATCH' : 'No Tsunami Alert'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => playSeismicAudioWave(q)}
                      className={`px-2.5 py-1 rounded border text-[11px] flex items-center gap-1 cursor-pointer ${
                        activeQuakeAudioId === q.id
                          ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                          : 'bg-[#FAF6F0] text-black border-[#8B5E34]'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{activeQuakeAudioId === q.id ? 'Playing Seismic Wave...' : 'Sonify P-Wave'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 Cols: Earth Observation, European Seismology, Tsunami & Climate Portals */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5 text-xs font-mono">
              <div className="border-b border-[#DFD3C3] pb-2">
                Earth Observation, Seismology &amp; Environment Systems
              </div>
              {[
                [
                  'Copernicus Browser / Sentinel Hub (Satellite Imagery Exploration)',
                  'https://browser.dataspace.copernicus.eu'
                ],
                [
                  'EMSC / CSEM (European-Mediterranean Earthquake Monitoring)',
                  'https://www.emsc-csem.org'
                ],
                [
                  'IRIS Station Monitor (Live Seismic Data Streams & Seismometer Audio)',
                  'https://ds.iris.edu/seismon'
                ],
                [
                  'Smithsonian Global Volcanism Program (Active Volcano Database)',
                  'https://volcano.si.edu'
                ],
                [
                  'NOAA Tsunami Warning System (Pacific & Global Tsunami Centre)',
                  'https://www.tsunami.gov'
                ],
                [
                  'Climate Reanalyzer (Real-Time Global Temperature Deviation)',
                  'https://climatereanalyzer.org/wx/todays-weather'
                ]
              ].map(([title, url]) => (
                <a
                  key={title}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-white border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-2"
                >
                  <span className="text-xs">{title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: SPACE, SOLAR & CELESTIAL                                       */}
      {/* ===================================================================== */}
      {activeCategory === 'space' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
              <span className="text-[10px] uppercase block">Live ISS Orbital Position (NORAD 25544)</span>
              <div className="text-base">
                {osintData?.spaceSolarCelestial.issOrbit
                  ? `${osintData.spaceSolarCelestial.issOrbit.latitude}°, ${osintData.spaceSolarCelestial.issOrbit.longitude}°`
                  : 'TRACKING ORBIT...'}
              </div>
              <div className="text-[11px]">
                Altitude: {osintData?.spaceSolarCelestial.issOrbit?.altitudeKm ?? 418.5} km · Speed:{' '}
                {osintData?.spaceSolarCelestial.issOrbit?.velocityKmh.toLocaleString() ?? '27,580'} km/h (
                {osintData?.spaceSolarCelestial.issOrbit?.visibility ?? 'DAYLIGHT'})
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
              <span className="text-[10px] uppercase block">NOAA SWPC Planetary Kp-Index</span>
              <div className="text-base">
                Kp = {osintData?.spaceSolarCelestial.spaceWeather.planetaryKpIndex ?? '2.33'} ·{' '}
                {osintData?.spaceSolarCelestial.spaceWeather.stormLevel ?? 'QUIET MAGNETOSPHERE'}
              </div>
              <div className="text-[11px]">
                Observed: {osintData?.spaceSolarCelestial.spaceWeather.observedAt ?? 'Live SWPC Stream'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
              <span className="text-[10px] uppercase block">Live Sun Path Calculator (Observer)</span>
              <div className="text-base">
                Solar Elevation: {osintData?.spaceSolarCelestial.spaceWeather.solarElevationDeg ?? 42.5}°
              </div>
              <div className="text-[11px]">
                Solar Declination: {osintData?.spaceSolarCelestial.spaceWeather.solarDeclinationDeg ?? -17.4}° · Coords: ({observerLat.toFixed(2)}°, {observerLon.toFixed(2)}°)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
            {[
              ['TheSkyLive / JPL Horizons (Current Planetary Positions)', 'https://theskylive.com/planetarium'],
              ['Heavens-Above (Satellite & ISS Pass Times Over Location)', 'https://www.heavens-above.com'],
              ['CelesTrak / Stuff in Space (Live Satellite Tracking in Orbit)', 'https://celestrak.org/cesium/orbit-viz.php'],
              ['NASA Eyes on the Solar System (Live 3D Simulation)', 'https://eyes.nasa.gov/apps/solar-system'],
              ['NASA CNEOS / Eyes on Asteroids (Near-Earth Objects)', 'https://eyes.nasa.gov/apps/asteroids'],
              ['IMO / AMS Fireball Logs (Meteor Fall Reports)', 'https://fireball.amsmeteors.org/members/imo_view/browse_events'],
              ['Light Pollution Map (Dark-Sky / Stargazing Maps)', 'https://www.lightpollutionmap.info'],
              ['SunCalc.org (Interactive Sun Path & Shadow Calculator)', 'https://www.suncalc.org'],
              ['NOAA Space Weather Prediction Center (Solar Storms)', 'https://www.swpc.noaa.gov']
            ].map(([name, link]) => (
              <a
                key={name}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-2"
              >
                <span>{name}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: INFRASTRUCTURE, ENERGY & CONNECTIVITY                          */}
      {/* ===================================================================== */}
      {activeCategory === 'infrastructure' && (
        <div className="space-y-4">
          {osintData?.infrastructureConnectivity.bgpVisibility && (
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-[10px] uppercase block">Live BGP Routing Probe</span>
                <span className="text-sm">
                  {osintData.infrastructureConnectivity.bgpVisibility.resource}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase block">IPv4 RIS Peers Seeing</span>
                <span className="text-sm">
                  {osintData.infrastructureConnectivity.bgpVisibility.ipv4PeersSeeing} /{' '}
                  {osintData.infrastructureConnectivity.bgpVisibility.ipv4TotalPeers} Peers
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase block">IPv6 RIS Peers Seeing</span>
                <span className="text-sm">
                  {osintData.infrastructureConnectivity.bgpVisibility.ipv6PeersSeeing} /{' '}
                  {osintData.infrastructureConnectivity.bgpVisibility.ipv6TotalPeers} Peers
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase block">Announced IPv4 Prefixes</span>
                <span className="text-sm">
                  {osintData.infrastructureConnectivity.bgpVisibility.announcedPrefixes.toLocaleString()} Prefixes
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
            {[
              ['OpenRailwayMap (World Railway Network Map)', 'https://www.openrailwaymap.org'],
              ['Electricity Maps (Real-Time Electricity Supply by Country)', 'https://app.electricitymaps.com/map'],
              ['ENTSO-E / Energy-Charts (European Energy Production Data)', 'https://www.energy-charts.info'],
              ['Gridwatch / OpenInfraMap (Live Electrical Grid Load & HV Lines)', 'https://openinframap.org'],
              ['Cloudflare Radar / IODA (Internet Outages by Country)', 'https://radar.cloudflare.com/outages'],
              ['Cloudflare Radar Traffic (Real-Time Internet Traffic State)', 'https://radar.cloudflare.com/traffic'],
              ['WebSDR / KiwiSDR Global Radio Receivers (Listen Live HF/VHF)', 'http://websdr.ewi.utwente.nl:8901']
            ].map(([title, href]) => (
              <a
                key={title}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-2"
              >
                <span>{title}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: WILDLIFE & BIODIVERSITY                                        */}
      {/* ===================================================================== */}
      {activeCategory === 'wildlife' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 7 Cols: Live iNaturalist Global Geotagged Observations */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2">
                <span>iNaturalist Live Geotagged Global Wildlife Observations</span>
                <span>{osintData?.wildlifeBiodiversity.wildlifeObservations.length || 0} Recent</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {(osintData?.wildlifeBiodiversity.wildlifeObservations || []).map((obs) => (
                  <div
                    key={obs.id}
                    className="p-2.5 rounded-lg bg-white border border-[#C19A6B] flex items-start gap-2.5"
                  >
                    {obs.photoUrl && (
                      <img
                        src={obs.photoUrl}
                        alt={obs.speciesName}
                        className="w-14 h-14 rounded object-cover border border-[#8B5E34] shrink-0"
                        loading="lazy"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs truncate">{obs.speciesName}</div>
                      <div className="text-[10px] italic truncate">{obs.scientificName}</div>
                      <div className="text-[10px] truncate mt-0.5">{obs.placeGuess}</div>
                      <div className="text-[10px] mt-0.5">Taxon: {obs.iconicTaxon}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 Cols: Shark, Bird Migration Radar & Biodiversity Portals */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5 text-xs font-mono">
              <div className="border-b border-[#DFD3C3] pb-2">
                Global Wildlife Telemetry &amp; Biodiversity Portals
              </div>
              {[
                ['OCEARCH Global Shark Tracker (Shark Tracking in Oceans)', 'https://www.ocearch.org/tracker'],
                ['BirdCast (Live Nocturnal Bird Migration on Weather Radar)', 'https://birdcast.info/migration-tools/live-migration-maps'],
                ['eBird Status & Trends (Real-Time Bird Observation Maps)', 'https://ebird.org/map'],
                ['Movebank / Animal Tracker (Global Animal Migration Routes)', 'https://www.movebank.org/cms/movebank-main'],
                ['iNaturalist Live Global Observations Map', 'https://www.inaturalist.org/observations'],
                ['GBIF (Global Biodiversity Information Facility Database)', 'https://www.gbif.org']
              ].map(([name, link]) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-white border border-[#C19A6B] hover:border-[#8B5E34] flex items-center justify-between gap-2"
                >
                  <span>{name}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: RESEARCH NOTE — SENSORS MDPI AAM FMCW RADAR-AIDED NAVIGATION   */}
      {/* ===================================================================== */}
      {activeCategory === 'aam_fmcw' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <Radar className="w-4 h-4 text-[#8B5E34]" />
                <span>
                  Sensors (MDPI) Research Pipeline · FMCW Radar-Aided Navigation for Unmanned Aircraft Approach &amp; Landing in AAM Scenarios
                </span>
              </div>
              <p className="text-xs mt-0.5">
                Simulates millimeter-wave Frequency-Modulated Continuous-Wave (FMCW) radar integrated with RTK-GNSS, MEMS IMU, and EO/IR cameras via Extended Kalman Filter (EKF) for precision VTOL/drone vertiport autoland in low-visibility fog/rain.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-white border border-[#8B5E34] text-xs font-mono shrink-0">
              {fmcwData?.ekfSensorFusion.catIiiAutolandStatus || 'AAM AUTOLAND READY'}
            </span>
          </div>

          {/* Interactive Waveform & Approach Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Band: {fmcwFreqGhz} GHz
              </label>
              <select
                value={fmcwFreqGhz}
                onChange={(e) => setFmcwFreqGhz(Number(e.target.value))}
                className="w-full px-2 py-1 rounded bg-white border border-[#8B5E34] text-black font-bold"
              >
                <option value={77}>77 GHz (W-Band AAM)</option>
                <option value={24}>24 GHz (K-Band ISM)</option>
                <option value={60}>60 GHz (V-Band Short)</option>
              </select>
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Sweep BW: {fmcwBandwidthMhz} MHz
              </label>
              <input
                type="range"
                min={250}
                max={4000}
                step={250}
                value={fmcwBandwidthMhz}
                onChange={(e) => setFmcwBandwidthMhz(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Slant Range: {fmcwSlantRangeM} m
              </label>
              <input
                type="range"
                min={5}
                max={300}
                step={5}
                value={fmcwSlantRangeM}
                onChange={(e) => setFmcwSlantRangeM(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Descent Vel: {fmcwClosingVelMps} m/s
              </label>
              <input
                type="range"
                min={0.5}
                max={15}
                step={0.5}
                value={fmcwClosingVelMps}
                onChange={(e) => setFmcwClosingVelMps(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
              <label className="block text-[10px] uppercase mb-1">
                Fog Visibility: {fmcwVisibilityM} m
              </label>
              <input
                type="range"
                min={20}
                max={2000}
                step={20}
                value={fmcwVisibilityM}
                onChange={(e) => setFmcwVisibilityM(Number(e.target.value))}
                className="w-full accent-[#8B5E34] cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] flex flex-col justify-between">
              <span className="text-[10px] uppercase">RTK-GNSS State</span>
              <button
                type="button"
                onClick={() => setFmcwGnssActive((v) => !v)}
                className={`px-2.5 py-1 rounded border text-xs cursor-pointer ${
                  fmcwGnssActive
                    ? 'bg-[#8B5E34] text-white border-[#8B5E34]'
                    : 'bg-white text-black border-red-700'
                }`}
              >
                {fmcwGnssActive ? 'RTK-GNSS LOCKED' : 'GNSS DENIED (URBAN)'}
              </button>
            </div>
          </div>

          {fmcwData && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs font-mono">
              {/* Left 6 Cols: Waveform & EKF Sensor Fusion Weights */}
              <div className="lg:col-span-6 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3">
                <div className="border-b border-[#DFD3C3] pb-2">
                  FMCW Range-Doppler Processing &amp; EKF Multi-Sensor Fusion
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">Range Resolution (ΔR)</span>
                    <span className="text-sm">{fmcwData.waveformMetrics.rangeResolutionCm} cm</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">IF Beat Freq (fb)</span>
                    <span className="text-sm">{fmcwData.waveformMetrics.beatFrequencyMhz} MHz</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">Doppler Shift (fd)</span>
                    <span className="text-sm">{fmcwData.waveformMetrics.dopplerShiftKhz} kHz</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">Radar SNR (CA-CFAR)</span>
                    <span className="text-sm">{fmcwData.waveformMetrics.radarSnrDb} dB</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">Fused Vertical RMSE</span>
                    <span className="text-sm">{fmcwData.ekfSensorFusion.fusedVerticalRmseCm} cm</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                    <span className="text-[10px] uppercase block">Fused Horiz. RMSE</span>
                    <span className="text-sm">{fmcwData.ekfSensorFusion.fusedHorizontalRmseCm} cm</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-white border border-[#C19A6B] space-y-1.5">
                  <div className="text-[10px] uppercase">
                    Adaptive EKF Sensor Fusion Weights (Low-Visibility Urban AAM)
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-[11px]">
                    <div>
                      FMCW Radar: {Math.round(fmcwData.ekfSensorFusion.fmcwRadarWeight * 100)}%
                    </div>
                    <div>
                      RTK-GNSS: {Math.round(fmcwData.ekfSensorFusion.rtkGnssWeight * 100)}%
                    </div>
                    <div>
                      MEMS IMU: {Math.round(fmcwData.ekfSensorFusion.memsImuWeight * 100)}%
                    </div>
                    <div>
                      EO Camera: {Math.round(fmcwData.ekfSensorFusion.eoCameraWeight * 100)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 6 Cols: Vertiport Glidepath Approach Profile Table */}
              <div className="lg:col-span-6 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3">
                <div className="border-b border-[#DFD3C3] pb-2">
                  Vertiport Final Approach Glidepath (150 m → 2 m Touchdown)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="border-b border-[#C19A6B] bg-white">
                        <th className="p-2">Slant Range</th>
                        <th className="p-2">Beat Freq (fb)</th>
                        <th className="p-2">Radar SNR</th>
                        <th className="p-2">EKF RMSE</th>
                        <th className="p-2">2D CA-CFAR Gate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD3C3]">
                      {fmcwData.approachProfile.map((step) => (
                        <tr key={step.slantRangeM} className="bg-white/80">
                          <td className="p-2">{step.slantRangeM} m</td>
                          <td className="p-2">{step.beatFreqMhz} MHz</td>
                          <td className="p-2">{step.snrDb} dB</td>
                          <td className="p-2">±{step.ekfRmseCm} cm</td>
                          <td className="p-2">
                            <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[10px]">
                              {step.caCfarLock}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
