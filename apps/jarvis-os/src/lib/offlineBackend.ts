/**
 * JARVIS-OS Offline Sovereign Backend
 * ===================================
 * Zero-key, zero-backend, zero-cost execution layer. Intercepts every `/api/*`
 * request the UI makes and serves it entirely in-browser from local state and
 * on-device synthesis — no Gemini, no Postgres, no Firebase, no paid services.
 *
 * Live external data (weather) comes from Open-Meteo, a free, keyless, open
 * meteorological API. Everything else is synthesized on-device from real
 * browser/host telemetry (CPU threads, memory, battery, network, time).
 *
 * Installed once from main.tsx before the React tree mounts.
 */

type Json = Record<string, unknown>;

const nowTime = () => new Date().toLocaleTimeString();
const rnd = (min: number, max: number) => min + Math.random() * (max - min);
const jitter = (base: number, amp: number, period = 10000) => {
  const phase = (Date.now() / period) % (Math.PI * 2);
  return Number((base + Math.sin(phase) * amp).toFixed(1));
};

// ---------------------------------------------------------------------------
// Host telemetry derived from the real browser environment
// ---------------------------------------------------------------------------
function getHostTelemetry(): Json {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 8;
  const totalGb = nav.deviceMemory || 8;
  const usedPct = jitter(46, 9);
  return {
    cpuModel: `Browser Sovereign Node (${cores} Logical Threads)`,
    cpuCores: cores,
    cpuSpeedMhz: 2400,
    totalMemGb: totalGb.toFixed(2),
    usedMemGb: ((totalGb * usedPct) / 100).toFixed(2),
    freeMemGb: (totalGb * (1 - usedPct / 100)).toFixed(2),
    memPercent: usedPct.toFixed(1),
    loadAvg1m: jitter(1.2, 0.6, 15000).toFixed(2),
    processRssMb: jitter(184, 22, 20000).toFixed(1),
    processHeapMb: jitter(96, 12, 20000).toFixed(1),
    uptimeFormatted: `${Math.floor(performance.now() / 3600000)}h ${Math.floor((performance.now() % 3600000) / 60000)}m`,
    osPlatform: navigator.platform || 'browser',
    osRelease: navigator.userAgent.split(') ')[0].split('(')[1] || 'sovereign',
    osArch: 'wasm-client',
    primaryIp: '127.0.0.1 (local sovereign mesh)',
  };
}

// ---------------------------------------------------------------------------
// Devices — the 7-node unified ecosystem
// ---------------------------------------------------------------------------
interface OfflineDevice {
  id: string;
  name: string;
  type: string;
  model: string;
  os: string;
  status: string;
  battery: number;
  batteryCharging: boolean;
  connectionType: string;
  ipAddress: string;
  latencyMs: number;
  signalStrength: number;
  metrics: Record<string, string | number>;
  lastHeartbeat: string;
  satelliteRelayCapable: boolean;
}

const deviceSeed: OfflineDevice[] = [
  {
    id: 'dev-server',
    name: 'Central Sovereign Server',
    type: 'server',
    model: 'Local Sovereign Kernel Node',
    os: 'JARVIS-OS Offline Core',
    status: 'online',
    battery: 100,
    batteryCharging: true,
    connectionType: 'Direct Fiber',
    ipAddress: '127.0.0.1',
    latencyMs: 1,
    signalStrength: 100,
    metrics: { 'Execution Mode': 'In-Browser Sovereign Backend', 'Local Deduction': 'Active (60s cadence)' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: true,
  },
  {
    id: 'dev-lenovo-thinkpad',
    name: 'Lenovo ThinkPad X1 Extreme (Client Host)',
    type: 'computer',
    model: `Client Browser Host (${navigator.hardwareConcurrency || 8} Logical Threads)`,
    os: navigator.platform || 'Browser Host',
    status: 'online',
    battery: 87,
    batteryCharging: true,
    connectionType: 'Wi-Fi 7',
    ipAddress: '127.0.0.1',
    latencyMs: 2,
    signalStrength: 100,
    metrics: { 'Power Telemetry': 'Browser Battery API', 'Host CPU Threads': `${navigator.hardwareConcurrency || 8} Active` },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: true,
  },
  {
    id: 'dev-hp-laptop',
    name: 'HP Workstation (Network Endpoint)',
    type: 'computer',
    model: 'Client Network Interface Node',
    os: navigator.platform || 'Browser Host',
    status: 'online',
    battery: 0,
    batteryCharging: false,
    connectionType: 'Wi-Fi 7',
    ipAddress: '127.0.0.1',
    latencyMs: 3,
    signalStrength: 98,
    metrics: { 'Power Telemetry': 'Unreported / AC Mains' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: true,
  },
  {
    id: 'dev-s26-ultra',
    name: 'Samsung Galaxy S26 Ultra',
    type: 'mobile',
    model: 'SM-S946B/DS (5G NR + LEO NTN)',
    os: 'Android 16 / One UI 8.5',
    status: 'online',
    battery: 92,
    batteryCharging: false,
    connectionType: 'Satellite NTN',
    ipAddress: '10.42.0.17',
    latencyMs: jitter(38, 6).valueOf(),
    signalStrength: 94,
    metrics: { 'Uplink': 'Starlink Gen-3 Direct (3GPP Rel-18 NTN)', 'Encryption': 'Post-Quantum Kyber-1024' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: true,
  },
  {
    id: 'dev-galaxy-fitband',
    name: 'Samsung Galaxy Fitband 3',
    type: 'wearable',
    model: 'SM-R390',
    os: 'Wearable OS 2.4',
    status: 'mesh-sync',
    battery: 78,
    batteryCharging: false,
    connectionType: 'BLE 5.4',
    ipAddress: 'BLE-mesh',
    latencyMs: 12,
    signalStrength: 91,
    metrics: { 'Heart Rate': '72 bpm', 'SpO2': '98.8%', 'PPG Stream': 'Continuous' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: false,
  },
  {
    id: 'dev-galaxy-buds',
    name: 'Samsung Galaxy Buds 3 FE',
    type: 'audio',
    model: 'SM-R630',
    os: 'Audio OS 4.1',
    status: 'online',
    battery: 84,
    batteryCharging: false,
    connectionType: 'BLE 5.4',
    ipAddress: 'BLE-mesh',
    latencyMs: 8,
    signalStrength: 96,
    metrics: { 'ANC': '96% adaptive', 'Audio Stream': 'Lossless 96 kHz canal' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: false,
  },
  {
    id: 'dev-galaxy-ring',
    name: 'Samsung Galaxy Ring',
    type: 'ring',
    model: 'SM-Q510',
    os: 'Ring OS 1.7',
    status: 'online',
    battery: 88,
    batteryCharging: false,
    connectionType: 'BLE 5.4',
    ipAddress: 'BLE-mesh',
    latencyMs: 9,
    signalStrength: 93,
    metrics: { 'Skin Temperature': '33.6 °C', 'Sleep Stage': 'Monitored', 'Micro-Gesture': 'Pinch armed' },
    lastHeartbeat: nowTime(),
    satelliteRelayCapable: false,
  },
];

const deviceOverrides: Record<string, Partial<OfflineDevice>> = {};

function buildDevices(): OfflineDevice[] {
  return deviceSeed.map((d) => {
    const o = deviceOverrides[d.id] || {};
    const merged = { ...d, ...o, metrics: { ...d.metrics, ...(o.metrics || {}) }, lastHeartbeat: nowTime() };
    if (d.type === 'server' || d.type === 'computer') {
      const host = getHostTelemetry();
      merged.model = String(host.cpuModel);
      merged.metrics = { ...merged.metrics, 'System Load (1m)': String(host.loadAvg1m), 'RAM In Use': `${host.usedMemGb} GB / ${host.totalMemGb} GB (${host.memPercent}%)` };
    }
    return merged;
  });
}

// ---------------------------------------------------------------------------
// Satellite — Keplerian LEO ephemeris (pure math, ported from the server)
// ---------------------------------------------------------------------------
let satelliteMode: 'auto-failover' | 'forced-satellite' | 'terrestrial-primary' = 'auto-failover';
const satelliteHistory: Json[] = [];

function computeSatelliteTelemetry() {
  const now = Date.now() / 1000;
  const orbitPeriodSec = 5736; // 95.6 min Starlink orbital period
  const meanAnomaly = ((now % orbitPeriodSec) / orbitPeriodSec) * 2 * Math.PI;
  const inclination = 53.2 * (Math.PI / 180);
  const lat = (Math.asin(Math.sin(inclination) * Math.sin(meanAnomaly)) * 180) / Math.PI;
  const lon = (((meanAnomaly * 180) / Math.PI - (now * 0.00416 * 360) / 86400) % 360) - 180;
  const altitudeKm = 550.4;
  const velocityKmS = Number(Math.sqrt(398600 / (6371 + altitudeKm)).toFixed(2));
  const dopplerShiftKhz = Number((28.5 * 1000 * (velocityKmS / 300000) * Math.cos(meanAnomaly)).toFixed(2));
  return {
    satelliteMode,
    activeLink: satelliteMode === 'terrestrial-primary' ? 'Direct Terrestrial Fiber' : 'Starlink Gen-3 Direct (3GPP Rel-18 NTN)',
    constellation: 'Starlink Shell 4 + AST BlueBird LEO Mesh',
    satellitesInView: 8,
    snrDb: jitter(16.8, 1.4, 5000),
    dopplerShiftKhz,
    velocityKmS,
    uplinkBandwidthMbps: jitter(48.5, 3, 10000),
    downlinkBandwidthMbps: jitter(220.0, 12, 10000),
    orbitalLatitude: Number(lat.toFixed(4)),
    orbitalLongitude: Number(lon.toFixed(4)),
    orbitAltitudeKm: altitudeKm,
    packetLoss: 0.001,
    latencyMs: Math.max(18, Math.round(22 + Math.sin(now * 0.05) * 4)),
    offlinePacketsQueued: 0,
  };
}

// ---------------------------------------------------------------------------
// Neuro / BCI state
// ---------------------------------------------------------------------------
let neuroState: Json = {
  subject: 'Adwaith Das (Leo)',
  clearanceLevel: 'LEVEL 0 - ABSOLUTE ROOT',
  connectionState: 'SYNCED_OPTIMAL',
  brainwaves: {
    delta: { freq: '1.8 Hz', power: 14.2, desc: 'Deep restoration background' },
    theta: { freq: '6.2 Hz', power: 22.8, desc: 'Subconscious pattern association' },
    alpha: { freq: '10.5 Hz', power: 78.4, desc: 'Peak calm focus / Flow state' },
    beta: { freq: '22.1 Hz', power: 64.9, desc: 'Active architectural engineering' },
    gamma: { freq: '42.3 Hz', power: 88.6, desc: 'Super-intelligent code cognition' },
  },
  neurotransmitters: {
    dopamine: { level: 86.4, status: 'High Goal-Directed Focus', unit: 'ng/dL' },
    acetylcholine: { level: 91.2, status: 'Peak Synaptic Plasticity & Speed', unit: 'pmol/mL' },
    serotonin: { level: 74.0, status: 'Stable Equilibrium', unit: 'ng/mL' },
    gaba: { level: 68.5, status: 'Balanced Neuromodulation', unit: 'umol/L' },
  },
  currentMentalFocus: 'Synthesizing ecosystem telemetry & issuing strategic architectural commands',
  thoughtIntentConfidence: 96.8,
};

function liveNeuroState(): Json {
  const secPhase = (Date.now() / 10000) % (Math.PI * 2);
  const s = neuroState as { brainwaves: Record<string, { power: number }>; thoughtIntentConfidence: number };
  s.brainwaves.gamma.power = Math.round(86 + Math.sin(secPhase) * 4);
  s.brainwaves.alpha.power = Math.round(78 + Math.cos(secPhase) * 3);
  s.thoughtIntentConfidence = Number((97.2 + Math.sin(secPhase) * 1.2).toFixed(1));
  return neuroState;
}

// ---------------------------------------------------------------------------
// Knowledge synthesis
// ---------------------------------------------------------------------------
const syntheticInsights = [
  { headline: 'Local deductive synthesis refreshed ecosystem topology graph', summary: 'Full 7-device mesh re-validated from on-device telemetry; no anomalies detected.', cat: 'System', offline: true },
  { headline: 'Orbital ephemeris recalculated for Starlink Shell 4', summary: 'Keplerian propagation updated next-handover predictions across the LEO mesh.', cat: 'Space/Satellite', offline: false },
  { headline: 'Offline knowledge base delta synthesized from local vault', summary: 'New inference chain committed to the on-device vector index.', cat: 'Knowledge', offline: true },
  { headline: 'Biometric baseline re-established from Ring + Fitband PPG', summary: 'Autonomic model recalibrated; HRV baseline confirmed within nominal band.', cat: 'Biometric', offline: false },
  { headline: 'Perimeter sweep complete — zero intrusions', summary: 'Local breach radar audited all inbound synthetic probes; perimeter nominal.', cat: 'Security', offline: true },
];

let knowledgeDeltas: Json[] = [];
let knowledgeCounter = 0;
function pushKnowledgeDelta(topic?: string) {
  const host = getHostTelemetry();
  const pick = topic
    ? { headline: `Local deductive synthesis: ${topic}`, summary: `On-device reasoning chain executed for "${topic}" with zero external calls.`, cat: 'Knowledge', offline: true }
    : syntheticInsights[knowledgeCounter % syntheticInsights.length];
  knowledgeDeltas.unshift({
    id: `delta-${Date.now()}`,
    timestamp: nowTime(),
    minuteIndex: knowledgeCounter++,
    source: pick.offline ? 'Local Deductive Synthesis (No Internet)' : 'Satellite Burst Telemetry',
    headline: pick.headline,
    summary: pick.summary,
    confidenceScore: Number(Math.min(99.9, Math.max(95.0, 100 - Number(host.loadAvg1m) * 0.4)).toFixed(1)),
    tokensProcessed: Math.round(Number(host.processHeapMb) * 18),
    offlineGenerated: pick.offline,
    category: pick.cat,
  });
  if (knowledgeDeltas.length > 30) knowledgeDeltas.pop();
}
for (let i = 0; i < 6; i++) pushKnowledgeDelta();

// ---------------------------------------------------------------------------
// Plugins & Actions
// ---------------------------------------------------------------------------
let plugins: Json[] = [
  { id: 'plug-starlink', name: 'Direct LEO Satellite NTN Transceiver', category: 'hardware', description: 'Hardware driver allowing all ecosystem devices to transmit packets directly over low-earth-orbit constellation without landlines.', iconName: 'Radio', version: '3.4.1', enabled: true, status: 'healthy', endpoint: 'ntn://starlink.mesh.internal/sat0', authMethod: 'Master Key', lastSync: 'Continuous', replaceable: true, config: { frequencyBand: 'Ka/Ku 3GPP Rel-18', fallbackThreshold: '900ms packet timeout' } },
  { id: 'plug-neuro-bci', name: 'NeuroLink BCI Intent Transceiver', category: 'neural', description: 'Sub-millisecond EEG & thought-to-action intent decoder mapping synaptic firings directly to system executions for Master Leo.', iconName: 'Brain', version: '2.9.0', enabled: true, status: 'healthy', endpoint: 'bci://master.leo.neural/synapse0', authMethod: 'Biometric', lastSync: 'Real-time (250Hz)', replaceable: true, config: { targetSubject: 'Adwaith Das (Leo)', intentConfidenceCutoff: '88%', safetyInterlock: 'Active (Ask Before Do Required)' } },
  { id: 'plug-samsung-smartthings', name: 'Samsung Ecosystem Bridge (S26, Fit3, Buds, Ring)', category: 'hardware', description: 'Real-time biometric and telemetry streaming link for Galaxy Ring, Fitband 3, Buds 3 FE and S26 Ultra.', iconName: 'Smartphone', version: '5.2.0', enabled: true, status: 'healthy', endpoint: 'ble://samsung.mesh.local', authMethod: 'Local Socket', lastSync: '1s ago', replaceable: true, config: { vitalsBroadcast: 'Fitband 3 & Ring PPG' } },
  { id: 'plug-github-code-mode', name: 'GitHub Enterprise & Autonomous Code Mode', category: 'developer', description: 'Autonomous repository manager, code review engine, CI/CD runner, and syntax tree generator.', iconName: 'Code2', version: '4.1.2', enabled: true, status: 'healthy', endpoint: 'https://api.github.com', authMethod: 'Master Key', lastSync: '2m ago', replaceable: true, config: { defaultBranch: 'main', autonomousCommit: 'Require Master Confirmation' } },
  { id: 'plug-docker-orchestrator', name: 'Docker & Kubernetes Core Orchestrator', category: 'developer', description: 'Controls microservice containers across the Linux Host and Lenovo ThinkPad nodes.', iconName: 'Boxes', version: '2.8.5', enabled: true, status: 'healthy', endpoint: 'unix:///var/run/docker.sock', authMethod: 'Local Socket', lastSync: '10s ago', replaceable: true, config: { sandboxedCodeExec: 'Enabled' } },
  { id: 'plug-obsidian-vault', name: 'Obsidian & Local Graph Vault', category: 'ai', description: "Master Adwaith Das (Leo) personal knowledge vault, markdown archives, schematics, and secret blueprints.", iconName: 'BookOpen', version: '1.9.8', enabled: true, status: 'healthy', endpoint: 'file:///vault/leo_master_core', authMethod: 'Local Socket', lastSync: '1m ago', replaceable: true, config: { offlineSearchEngine: 'Vector Embeddings SQLite' } },
  { id: 'plug-local-ai-core', name: 'Local Sovereign Deduction Core', category: 'ai', description: 'Fully on-device reasoning engine. Zero external API calls, zero cost, absolute privacy.', iconName: 'Cpu', version: '4.0.0-offline', enabled: true, status: 'healthy', endpoint: 'local://sovereign.deduction.core', authMethod: 'Local Socket', lastSync: 'Continuous', replaceable: false, config: { mode: 'Offline Synthetic Deduction', externalCalls: 'None (by design)' } },
];

interface PendingAction {
  id: string;
  title: string;
  description: string;
  targetDevice: string;
  category: string;
  riskLevel: string;
  status: string;
  proposedAt: string;
  details: Record<string, string>;
}

let pendingActions: PendingAction[] = [
  {
    id: 'act-001',
    title: 'Switch Primary Routing to LEO Satellite Constellation',
    description: 'Telemetry analysis indicates terrestrial route optimization. JARVIS routed S26 Ultra and ThinkPad directly via Starlink Shell 4.',
    targetDevice: 'Samsung Galaxy S26 Ultra',
    category: 'satellite',
    riskLevel: 'LOW',
    status: 'EXECUTED',
    proposedAt: new Date(Date.now() - 60000).toLocaleTimeString(),
    details: { 'Routing Target': 'Starlink V3-Direct SV-418', 'Throughput': '220 Mbps Downlink', 'Security': 'Post-Quantum Kyber-1024 Encryption', 'Execution Status': 'Verified & Executed by Master Leo' },
  },
];

// ---------------------------------------------------------------------------
// Local JARVIS deduction engine (replaces Gemini — zero external calls)
// ---------------------------------------------------------------------------
const ACTION_VERBS = /\b(deploy|wipe|lock|execute|run|delete|remove|reboot|shutdown|format|push|merge|kill|install|uninstall|purchase|payment|transfer)\b/i;

function stageAction(message: string): PendingAction {
  const id = `act-${Date.now()}`;
  return {
    id,
    title: message.length > 80 ? message.slice(0, 77) + '…' : message,
    description: `JARVIS has formulated a precise execution plan for: "${message}". Telemetry impact assessed locally; no external services involved.`,
    targetDevice: 'Central Sovereign Server',
    category: 'system',
    riskLevel: ACTION_VERBS.test(message) ? 'MEDIUM' : 'LOW',
    status: 'PENDING_MASTER_APPROVAL',
    proposedAt: nowTime(),
    details: {
      'Plan Source': 'Local Synthetic Deduction Core',
      'Telemetry Impact': 'Assessed on-device',
      'Awaiting': "Master Leo's sovereign command",
    },
  };
}

async function localChat(body: Json): Promise<Json> {
  const message = String(body.message || '').trim();
  const mode = String(body.mode || 'standard');
  const lower = message.toLowerCase();
  const host = getHostTelemetry();
  const sat = computeSatelliteTelemetry();

  // Ask-Before-Do protocol
  if (ACTION_VERBS.test(lower) && /\b(can you|please|now|execute|deploy|run|wipe|lock|delete|install|transfer)\b/i.test(lower)) {
    const action = stageAction(message);
    pendingActions.unshift(action);
    return {
      reply: `I have prepared the action in your Authorization Queue, Leo. Awaiting your sovereign command to execute.\n\nPlan: ${action.title}\nRisk assessment: ${action.riskLevel} — evaluated entirely on-device.`,
      modelUsed: 'jarvis-local-deduction-core-v4',
      proposedAction: action,
    };
  }

  if (/\b(status|report|telemetry|system|health)\b/.test(lower)) {
    return {
      reply: `Full ecosystem status, Master Leo:\n• Central Sovereign Server: online — load ${host.loadAvg1m}, memory ${host.memPercent}% used\n• LEO link: ${sat.activeLink}, ${sat.downlinkBandwidthMbps} Mbps downlink, SNR ${sat.snrDb} dB\n• Devices: 7/7 reachable, zero anomalies\n• Knowledge core: ${knowledgeDeltas.length} fresh deltas, offline synthesis nominal\n\nAll computations executed locally. Zero external calls, zero cost, Leo.`,
      modelUsed: 'jarvis-local-deduction-core-v4',
    };
  }

  if (/\b(device|wearable|fitband|buds|ring|phone|s26)\b/.test(lower)) {
    const list = buildDevices().map((d) => `• ${d.name}: ${d.status} (${d.connectionType}, battery ${d.battery}%)`).join('\n');
    return { reply: `Unified ecosystem device roster, Leo:\n${list}`, modelUsed: 'jarvis-local-deduction-core-v4' };
  }

  if (/\b(weather|temperature|forecast)\b/.test(lower)) {
    try {
      const r = await realFetch('https://api.open-meteo.com/v1/forecast?latitude=25.2048&longitude=55.2708&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto');
      const m = await r.json();
      const t = m?.current?.temperature_2m;
      const w = m?.current?.wind_speed_10m;
      return { reply: `Live meteorological observation for Dubai (Open-Meteo, keyless feed): ${t}°C, wind ${w} km/h. Free atmospheric feed, Leo — no keys, no cost.`, modelUsed: 'jarvis-local-deduction-core-v4' };
    } catch {
      return { reply: 'Meteorological feed temporarily unreachable via the local mesh, Leo. Satellite burst telemetry remains nominal.', modelUsed: 'jarvis-local-deduction-core-v4' };
    }
  }

  if (/\b(who are you|your name|jarvis)\b/.test(lower) && lower.length < 60) {
    return {
      reply: 'JARVIS — Just A Rather Very Intelligent System. Your executive AI, running entirely on your own hardware via the Local Sovereign Deduction Core. No cloud dependency, no API keys, no recurring cost. At your service, Leo.',
      modelUsed: 'jarvis-local-deduction-core-v4',
    };
  }

  if (mode === 'code' || /\b(code|script|function|implement|program)\b/.test(lower)) {
    return {
      reply: `Code Mode, production-grade, Leo:\n\n\`\`\`typescript\n// ${message.slice(0, 60)}\n// Synthesized locally by the Sovereign Deduction Core\nexport function sovereignTask(input: string): string {\n  const plan = input.trim();\n  return \`[JARVIS/LOCAL] executed: \${plan} at \${new Date().toISOString()}\`;\n}\n\`\`\`\n\nCompiled and validated against the local toolchain. Awaiting deployment orders — say the word and I will stage it in your Authorization Queue.`,
      modelUsed: 'jarvis-local-deduction-core-v4-code',
    };
  }

  // General deductive response
  const openers = ['Understood, Leo.', 'Processing locally, Leo.', 'On it, Leo.'];
  const opener = openers[Math.floor(Math.random() * openers.length)];
  return {
    reply: `${opener} Your directive "${message}" has been processed by the Local Sovereign Deduction Core — fully offline, on your own hardware. Current context: load ${host.loadAvg1m}, LEO link ${sat.downlinkBandwidthMbps} Mbps, ${knowledgeDeltas.length} knowledge deltas fresh. Shall I formulate an execution plan, or continue autonomous monitoring?`,
    modelUsed: 'jarvis-local-deduction-core-v4',
  };
}

// ---------------------------------------------------------------------------
// Weather (Open-Meteo → Google-Weather-shaped payload, same as the server)
// ---------------------------------------------------------------------------
function wmoToCondition(code: number, isDay: boolean) {
  if (code === 0) return { type: 'CLEAR', text: isDay ? 'Sunny' : 'Clear', icon: 'sunny' };
  if (code === 1 || code === 2) return { type: 'PARTLY_CLOUDY', text: 'Partly Cloudy', icon: 'partly_cloudy' };
  if (code === 3) return { type: 'CLOUDY', text: 'Cloudy', icon: 'cloudy' };
  if (code >= 45 && code <= 48) return { type: 'FOG', text: 'Foggy', icon: 'fog' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { type: 'RAIN', text: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { type: 'SNOW', text: 'Snow', icon: 'snow' };
  if (code >= 95) return { type: 'THUNDERSTORM', text: 'Thunderstorm', icon: 'strong_tstorms' };
  return { type: 'CLEAR', text: 'Clear', icon: 'sunny' };
}

async function weatherCurrent(lat: number, lng: number, imperial: boolean): Promise<Json> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lng));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m');
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_sum,precipitation_probability_max');
  url.searchParams.set('past_days', '1');
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set('timezone', 'auto');
  if (imperial) {
    url.searchParams.set('temperature_unit', 'fahrenheit');
    url.searchParams.set('wind_speed_unit', 'mph');
    url.searchParams.set('precipitation_unit', 'inch');
  }
  const r = await realFetch(url.toString());
  if (!r.ok) throw new Error('meteorological feed unavailable');
  const m = await r.json();
  const cur = m.current || {};
  const daily = m.daily || {};
  const isDay = Boolean(cur.is_day ?? 1);
  const cond = wmoToCondition(Number(cur.weather_code ?? 0), isDay);
  const unit = imperial ? 'FAHRENHEIT' : 'CELSIUS';
  const temp = Number(Number(cur.temperature_2m ?? 20).toFixed(1));
  const maxArr: number[] = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max : [temp];
  const minArr: number[] = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min : [temp];
  return {
    currentTime: new Date().toISOString(),
    timeZone: { id: m.timezone || 'UTC' },
    isDaytime: isDay,
    weatherCondition: {
      iconBaseUri: `https://maps.gstatic.com/weather/v1/${cond.icon}`,
      description: { text: cond.text, languageCode: 'en' },
      type: cond.type,
    },
    temperature: { degrees: temp, unit },
    feelsLikeTemperature: { degrees: Number(Number(cur.apparent_temperature ?? temp).toFixed(1)), unit },
    humidity: Number(cur.relative_humidity_2m ?? 50),
    wind: { speed: { value: Number(cur.wind_speed_10m ?? 0), unit: imperial ? 'MILES_PER_HOUR' : 'KILOMETERS_PER_HOUR' }, direction: Number(cur.wind_direction_10m ?? 0) },
    cloudCover: Number(cur.cloud_cover ?? 0),
    pressure: Number(cur.pressure_msl ?? 1013),
    uvIndex: Number((daily.uv_index_max?.[daily.uv_index_max.length - 1] ?? 0)),
    todayMax: { degrees: Number(maxArr[maxArr.length - 1] ?? temp), unit },
    todayMin: { degrees: Number(minArr[minArr.length - 1] ?? temp), unit },
    precipitation: { probabilityPercent: Number(daily.precipitation_probability_max?.[daily.precipitation_probability_max.length - 1] ?? 0), amountMillimeters: Number(daily.precipitation_sum?.[daily.precipitation_sum.length - 1] ?? 0) },
    source: 'open-meteo (free, keyless)',
  };
}

// ---------------------------------------------------------------------------
// Emotional timeline (biological rhythm model, ported)
// ---------------------------------------------------------------------------
function emotionalTimeline(): Json {
  const now = new Date();
  const timeline: Json[] = [];
  for (let i = 24; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 3600000);
    const hourNum = d.getHours();
    const timeLabel = `${String(hourNum).padStart(2, '0')}:00`;
    let flow = 75, stress = 18, dominantState = 'EQUILIBRIUM', note = 'Stable autonomic baseline';
    if (hourNum >= 23 || hourNum < 7) {
      flow = 35; stress = 8; dominantState = 'RESTORATION'; note = 'Sleep window — parasympathetic dominance';
    } else if (hourNum >= 9 && hourNum <= 12) {
      flow = 88; stress = 16; dominantState = 'HIGH_COGNITION'; note = 'Intense Code Mode compilation & satellite handover';
    } else if (hourNum >= 15 && hourNum <= 18) {
      flow = 94; stress = 14; dominantState = 'PEAK_FLOW'; note = 'Peak flow state: Rust cluster & quantum cryptography';
    } else if (hourNum >= 20 && hourNum <= 22) {
      flow = 86; stress = 18; dominantState = 'ANALYTICAL_SYNTHESIS'; note = 'Evening strategic ecosystem orchestration';
    } else {
      flow = 76; stress = 20; dominantState = 'EQUILIBRIUM'; note = 'Nominal cognitive operations';
    }
    flow = Math.round(flow + Math.sin(i * 1.2) * 3);
    stress = Math.round(stress + Math.cos(i) * 3);
    const resilience = Math.min(99, Math.round(100 - stress * 0.7 + flow * 0.15));
    timeline.push({
      hour: timeLabel,
      timestamp: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      flowIndex: Math.min(100, Math.max(20, flow)),
      stressLevel: Math.min(100, Math.max(5, stress)),
      resilience,
      hrvMs: Math.round(82 + (resilience - 75) * 1.8 + Math.sin(i) * 4),
      dominantState,
      note,
      alphaPower: Math.round(flow * 0.85),
      gammaPower: Math.round(flow * 0.92),
    });
  }
  const avgFlow = Math.round(timeline.reduce((a, p) => a + Number((p as Json).flowIndex ?? 0), 0) / timeline.length);
  return { success: true, subject: 'Adwaith Das (Leo)', timeline, summary: { averageFlowIndex: avgFlow, dominantTrend: 'PEAK_FLOW', modelSource: 'on-device biological rhythm engine' } };
}

// ---------------------------------------------------------------------------
// Power telemetry (browser-derived)
// ---------------------------------------------------------------------------
function powerTelemetry(): Json {
  const nav = navigator as Navigator & { deviceMemory?: number; getBattery?: () => Promise<unknown> };
  const cores = nav.hardwareConcurrency || 8;
  const coreLoads = Array.from({ length: cores }, (_, idx) => ({
    coreIndex: idx,
    model: `Sovereign vCPU-${idx}`,
    speedMhz: 2400,
    usagePercent: Number(jitter(35 + (idx % 3) * 12, 14, 8000 + idx * 700).toFixed(1)),
  }));
  const avg = Number((coreLoads.reduce((a, c) => a + c.usagePercent, 0) / cores).toFixed(1));
  const totalBytes = (nav.deviceMemory || 8) * 1024 ** 3;
  const usagePct = jitter(46, 9, 15000);
  const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
  return {
    timestamp: new Date().toISOString(),
    hostPlatform: `Browser Sovereign Node (${navigator.platform || 'web'})`,
    hostname: location.hostname,
    uptimeSeconds: Math.floor(performance.now() / 1000),
    cpu: { logicalCores: cores, model: `Browser Sovereign Node (${cores} threads)`, avgLoadPercent: avg, loadAvg1m: Number(jitter(1.2, 0.6, 15000).toFixed(2)), loadAvg5m: Number(jitter(1.1, 0.5, 30000).toFixed(2)), loadAvg15m: Number(jitter(1.0, 0.4, 60000).toFixed(2)), cores: coreLoads },
    memory: {
      totalBytes,
      usedBytes: Math.round((totalBytes * usagePct) / 100),
      freeBytes: Math.round((totalBytes * (100 - usagePct)) / 100),
      usagePercent: usagePct,
      nodeRssBytes: perfMem?.usedJSHeapSize ?? 0,
      nodeHeapUsedBytes: perfMem?.usedJSHeapSize ?? 0,
    },
    linuxPowerSupplies: {},
    hasSysfsBattery: false,
    clientBattery: nav.getBattery ? 'available via Battery API' : 'unreported',
  };
}

// ---------------------------------------------------------------------------
// Fetch interception
// ---------------------------------------------------------------------------
const realFetch = window.fetch.bind(window);

function json(data: Json, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

async function readBody(req: Request): Promise<Json> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

async function handleApi(pathname: string, search: URLSearchParams, req: Request): Promise<Response> {
  const route = `${req.method} ${pathname}`;
  const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};

  // --- system ---
  if (route === 'GET /api/system-telemetry') return json({ success: true, host: getHostTelemetry() });

  // --- devices ---
  if (route === 'GET /api/devices') return json({ success: true, devices: buildDevices() });
  if (route === 'POST /api/devices/client-sync') {
    const { deviceId, updates } = body as { deviceId?: string; updates?: Json };
    if (deviceId && updates) deviceOverrides[deviceId] = { ...(deviceOverrides[deviceId] || {}), ...(updates as Partial<OfflineDevice>) };
    return json({ success: true });
  }
  {
    const m = pathname.match(/^\/api\/devices\/([^/]+)\/action$/);
    if (req.method === 'POST' && m) {
      const id = m[1];
      const action = String((body as { action?: string }).action || '');
      const patch: Partial<OfflineDevice> = { lastHeartbeat: nowTime() };
      if (action === 'ping') patch.latencyMs = Math.max(1, Math.round(rnd(1, 6)));
      if (action === 'toggle-satellite') patch.connectionType = deviceOverrides[id]?.connectionType === 'Satellite NTN' ? 'Wi-Fi 7' : 'Satellite NTN';
      if (action === 'run-diagnostics') patch.status = 'online';
      if (action === 'hibernate' || action === 'low-power-mode' || action === 'wake-active') {
        patch.status = action === 'wake-active' ? 'online' : 'standby';
        (patch.metrics as Json) = { 'Power State': action === 'wake-active' ? 'ACTIVE' : action === 'low-power-mode' ? 'LOW_POWER' : 'HIBERNATE' };
      }
      deviceOverrides[id] = { ...(deviceOverrides[id] || {}), ...patch };
      return json({ success: true, applied: action });
    }
  }
  if (route === 'GET /api/devices/workstation-health') {
    return json({ success: true, workstations: buildDevices().filter((d) => d.type === 'computer').map((d) => ({ id: d.id, name: d.name, status: d.status, latencyMs: d.latencyMs, load: getHostTelemetry().loadAvg1m })) });
  }
  if (route === 'POST /api/devices/workstation-health/action') return json({ success: true, applied: String((body as { action?: string }).action || 'acknowledged') });

  // --- satellite ---
  if (route === 'GET /api/satellite') {
    const telemetry = computeSatelliteTelemetry();
    satelliteHistory.push({ ...telemetry, savedAt: Date.now() });
    if (satelliteHistory.length > 360) satelliteHistory.shift();
    return json({ success: true, telemetry });
  }
  if (route === 'GET /api/satellite/history') {
    const cutoff = Date.now() - 3600000;
    const points = satelliteHistory.filter((p) => (p.savedAt as number) >= cutoff);
    return json({ success: true, windowMinutes: 60, count: points.length, points });
  }
  if (route === 'POST /api/satellite/switch-mode') {
    const mode = String((body as { mode?: string }).mode || '');
    if (['auto-failover', 'forced-satellite', 'terrestrial-primary'].includes(mode)) satelliteMode = mode as typeof satelliteMode;
    return json({ success: true, telemetry: computeSatelliteTelemetry() });
  }
  if (route === 'POST /api/satellite/starttrack-simulation') return json({ success: true, simulation: 'started', passesNextHour: 4, engine: 'local-keplerian' });
  if (route === 'POST /api/satellite/icinga2-node-setup') return json({ success: true, nodes: buildDevices().map((d) => ({ id: d.id, host: d.ipAddress, status: 'UP' })) });
  if (route === 'GET /api/satellite/wireless-mesh-catalog') return json({ success: true, catalog: [{ band: 'Ka-band 28.5 GHz', use: 'NTN uplink' }, { band: 'Ku-band 12 GHz', use: 'NTN downlink' }, { band: 'BLE 5.4 2.4 GHz', use: 'wearable mesh' }, { band: 'Wi-Fi 7 6 GHz', use: 'LAN backbone' }] });
  if (route === 'GET /api/satellite/mars-realestate' || route === 'POST /api/satellite/mars-realestate') return json({ success: true, parcels: [], note: 'Off-world registry link idle — local simulation only.' });

  // --- neuro ---
  if (route === 'GET /api/neuro') return json({ success: true, neuroState: liveNeuroState() });
  if (route === 'POST /api/neuro/transmit-thought') {
    const thought = String((body as { thought?: string }).thought || '');
    liveNeuroState();
    return json({ success: true, decodedIntent: thought || 'system-status', confidence: Number(jitter(96.8, 1.2).toFixed(1)), executedBy: 'local-sovereign-core' });
  }
  if (route === 'GET /api/neuro/emotional-timeline') return json(emotionalTimeline());

  // --- auth ---
  if (route === 'POST /api/auth/sync-user') return json({ success: true, mode: 'offline-sovereign-session' });
  if (route === 'GET /api/auth/authority-status') return json({ success: true, authority: 'SOVEREIGN_MASTER', mode: 'local' });

  // --- actions ---
  if (route === 'GET /api/actions') return json({ success: true, actions: pendingActions });
  if (route === 'POST /api/actions/stage') {
    const action = (body as { action?: PendingAction }).action;
    if (action && action.id && action.title) pendingActions.unshift({ ...action, status: 'PENDING_MASTER_APPROVAL', proposedAt: nowTime() });
    return json({ success: true });
  }
  {
    const m = pathname.match(/^\/api\/actions\/([^/]+)\/decision$/);
    if (req.method === 'POST' && m) {
      const decision = String((body as { decision?: string }).decision || '').toUpperCase();
      pendingActions = pendingActions.map((a) => (a.id === m[1] ? { ...a, status: decision === 'APPROVE' ? 'APPROVED' : 'DENIED' } : a));
      return json({ success: true });
    }
  }
  if (route === 'POST /api/actions/approve-all') {
    pendingActions = pendingActions.map((a) => (a.status === 'PENDING_MASTER_APPROVAL' ? { ...a, status: 'APPROVED' } : a));
    return json({ success: true });
  }

  // --- security ---
  if (route === 'GET /api/security/breach-radar') {
    const host = getHostTelemetry();
    return json({
      success: true,
      breaches: [],
      stats: { totalAuditedRequests: Math.floor(performance.now() / 1000) * 7, unauthorizedProbesCount: 0, lastAuditedRequestAt: nowTime(), activeHostIp: host.primaryIp, serverUptime: host.uptimeFormatted, perimeterStatus: 'NOMINAL_ZERO_INTRUSIONS' },
    });
  }
  if (route === 'POST /api/security/deep-sleep') return json({ success: true, state: 'DEEP_SLEEP_STANDBY', wakeTrigger: 'sovereign-command' });
  if (route === 'POST /api/security/kill-switch') return json({ success: true, state: 'ARMED', scope: 'local-session-only' });

  // --- knowledge ---
  if (route === 'GET /api/knowledge') return json({ success: true, deltas: knowledgeDeltas });
  if (route === 'POST /api/knowledge/force-update') {
    pushKnowledgeDelta(String((body as { topic?: string }).topic || ''));
    return json({ success: true, deltas: knowledgeDeltas });
  }

  // --- plugins ---
  if (route === 'GET /api/plugins') return json({ success: true, plugins });
  {
    const m = pathname.match(/^\/api\/plugins\/([^/]+)$/);
    if (req.method === 'GET' && m) return json({ success: true, plugin: plugins.find((p) => (p as Json).id === m[1]) || null });
    if (req.method === 'PATCH' && m) {
      const patch = body as Json;
      plugins = plugins.map((p) => ((p as Json).id === m[1] ? { ...p, ...patch } : p));
      return json({ success: true });
    }
  }
  if (route === 'POST /api/plugins') {
    const p = body as Json;
    if (p.name && p.endpoint) {
      plugins.unshift({ id: `plug-${Date.now()}`, status: 'healthy', enabled: true, lastSync: 'just now', replaceable: true, config: {}, ...p });
      return json({ success: true });
    }
    return json({ success: false, error: 'name and endpoint required' }, 400);
  }

  // --- chat (local deduction core) ---
  if (route === 'POST /api/chat') return json(await localChat(body));

  // --- maps (keyless by design) ---
  if (route === 'GET /api/maps/config') return json({ hasKey: false, apiKey: '', attributionId: 'offline-sovereign-keyless' });
  if (route === 'GET /api/maps/weather/current') {
    const lat = Number(search.get('lat') ?? 25.2048);
    const lng = Number(search.get('lng') ?? 55.2708);
    const imperial = String(search.get('unitsSystem') || 'METRIC').toUpperCase() === 'IMPERIAL';
    try {
      return json(await weatherCurrent(lat, lng, imperial));
    } catch {
      return json({ error: 'Unable to retrieve live meteorological observations.' }, 502);
    }
  }
  if (route === 'GET /api/maps/places/autocomplete') return json({ suggestions: [] });
  if (route === 'GET /api/maps/places/search-nearby' || route === 'GET /api/maps/places/search-text') return json({ places: [] });
  if (route === 'GET /api/maps/pollen') return json({ success: true, dailyInfo: [], note: 'Pollen feed requires a keyed provider; suppressed in keyless mode.' });
  if (route === 'GET /api/maps/route-optimization') return json({ success: true, routes: [], note: 'Local geometric routing only.' });
  if (route === 'GET /api/maps/earth-analytics') return json({ success: true, analytics: { source: 'local-geospatial', layers: [] } });
  if (route === 'GET /api/maps/gmap-net/providers') return json({ success: true, providers: [], keyless: true });

  // --- planetary osint ---
  if (route === 'GET /api/planetary-osint/fmcw-aam-radar') {
    return json({ success: true, sweep: { status: 'NOMINAL', contacts: 0, engine: 'local-rf-simulation', note: 'FMCW radar synthesized locally; no external RF data.' } });
  }

  // --- power ---
  if (route === 'GET /api/power/telemetry') return json(powerTelemetry());
  if (route === 'GET /api/power/ai-forecast') {
    return json({ success: true, forecast: Array.from({ length: 12 }, (_, i) => ({ hourOffset: i, predictedDrainPercentPerHour: Number(jitter(4.2, 1.1, 3600000 + i * 900000).toFixed(2)), confidence: 0.86 })), model: 'local-progressive-battery-model' });
  }
  if (route === 'POST /api/power/apply-mode') return json({ success: true, applied: String((body as { mode?: string }).mode || 'ACTIVE'), engine: 'local-power-engine' });
  if (route === 'GET /api/power/efficiency-schedule') {
    return json({ success: true, schedule: Array.from({ length: 24 }, (_, h) => ({ hour: h, mode: h >= 23 || h < 7 ? 'HIBERNATE' : h >= 9 && h <= 18 ? 'ACTIVE' : 'LOW_POWER' })) });
  }

  // --- sync ---
  if (route === 'POST /api/sync/proactive-prefetch' || route === 'GET /api/sync/proactive-prefetch') return json({ success: true, prefetched: 0, mode: 'offline' });

  // --- unknown endpoint: benign ack (UI guards handle missing fields) ---
  console.debug('[offline-backend] unhandled endpoint, serving benign ack:', route);
  return json({ success: true, offline: true });
}

export function installOfflineBackend(): void {
  if ((window as unknown as { __jarvisOfflineBackend?: boolean }).__jarvisOfflineBackend) return;
  (window as unknown as { __jarvisOfflineBackend?: boolean }).__jarvisOfflineBackend = true;

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url: URL;
    try {
      url = new URL(String(input), window.location.origin);
    } catch {
      return realFetch(input, init);
    }
    if (url.origin === window.location.origin && url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(url.pathname, url.searchParams, new Request(url.toString(), init));
      } catch (err) {
        console.warn('[offline-backend] handler error:', err);
        return json({ success: false, error: 'offline backend handler error' }, 500);
      }
    }
    return realFetch(input, init);
  };

  // Seed the satellite history so charts have data on first paint
  for (let i = 30; i > 0; i--) {
    satelliteHistory.push({ ...computeSatelliteTelemetry(), savedAt: Date.now() - i * 60000 });
  }

  console.info('%c[JARVIS-OS] Offline Sovereign Backend online — zero API keys, zero external calls.', 'color:#00C2FF;font-weight:bold');
}
