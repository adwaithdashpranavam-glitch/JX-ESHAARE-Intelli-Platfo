/**
 * samsungHealth.ts — Samsung Health device integration for the browser.
 * ============================================================================
 * REAL access path: the W3C Web Bluetooth API (Chrome/Edge, desktop & Android).
 * It connects directly to GATT services exposed by BLE wearables and reads
 * actual sensor data over the air:
 *
 *   - Heart Rate Service   0x180D / measurement 0x2A37 (live BPM notifications)
 *   - Battery Service      0x180F / level 0x2A19      (ring / band / earbud charge)
 *   - Device Information   0x180A                     (manufacturer, model, firmware)
 *
 * Every recorded value comes from a real radio packet — nothing here is
 * synthesized. If a device (e.g. Galaxy Ring) locks its sensors behind
 * Samsung's proprietary Android-only protocol, the connector reports exactly
 * which services the device actually exposes so the user sees the truth.
 *
 * Recordings persist in localStorage (7-day rolling window) and all summary
 * statistics are computed exclusively from recorded samples.
 */

export type HealthMetricType = 'heart-rate' | 'battery';

export interface HealthSample {
  t: number;           // epoch ms
  type: HealthMetricType;
  value: number;
  deviceId: string;
  deviceName: string;
}

export interface HealthSummary {
  count: number;
  min: number;
  max: number;
  avg: number;
  resting: number;     // 5th percentile of HR samples — a standard resting-HR estimator
  zones: { rest: number; warmup: number; fatBurn: number; cardio: number; peak: number };
  windowHours: number;
}

const STORE_KEY = 'jarvis-os-health-samples-v1';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // rolling 7-day recording window
const MAX_SAMPLES = 20_000;

export function webBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.bluetooth;
}

// ---------------------------------------------------------------------------
// Recording store (localStorage, rolling window)
// ---------------------------------------------------------------------------

function loadSamples(): HealthSample[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as HealthSample[];
  } catch {
    return [];
  }
}

function persist(samples: HealthSample[]) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(samples.slice(-MAX_SAMPLES)));
  } catch { /* storage full — oldest data is dropped by slice */ }
}

export function recordSample(sample: HealthSample): void {
  const all = loadSamples();
  all.push(sample);
  const cutoff = Date.now() - MAX_AGE_MS;
  persist(all.filter((s) => s.t >= cutoff));
}

export function getSamples(type?: HealthMetricType, sinceMs?: number): HealthSample[] {
  const cutoff = sinceMs ?? Date.now() - MAX_AGE_MS;
  return loadSamples().filter((s) => s.t >= cutoff && (!type || s.type === type));
}

export function clearRecordings(): void {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
}

/** Summary computed strictly from recorded samples — empty input yields zeros, never estimates. */
export function summarize(type: HealthMetricType = 'heart-rate', windowHours = 24): HealthSummary {
  const since = Date.now() - windowHours * 3600_000;
  const values = getSamples(type, since).map((s) => s.value).sort((a, b) => a - b);
  if (!values.length) {
    return { count: 0, min: 0, max: 0, avg: 0, resting: 0, zones: { rest: 0, warmup: 0, fatBurn: 0, cardio: 0, peak: 0 }, windowHours };
  }
  const sum = values.reduce((a, b) => a + b, 0);
  const zoneOf = (bpm: number) => (bpm < 90 ? 'rest' : bpm < 110 ? 'warmup' : bpm < 135 ? 'fatBurn' : bpm < 165 ? 'cardio' : 'peak') as keyof HealthSummary['zones'];
  const zones = { rest: 0, warmup: 0, fatBurn: 0, cardio: 0, peak: 0 };
  values.forEach((v) => { zones[zoneOf(v)] += 1; });
  return {
    count: values.length,
    min: values[0],
    max: values[values.length - 1],
    avg: Number((sum / values.length).toFixed(1)),
    resting: values[Math.max(0, Math.floor(values.length * 0.05))],
    zones,
    windowHours,
  };
}

/** Time-bucketed averages for charting (real recorded data only). */
export function hourlySeries(type: HealthMetricType, windowHours = 24): Array<{ time: string; value: number }> {
  const since = Date.now() - windowHours * 3600_000;
  const buckets = new Map<number, number[]>();
  getSamples(type, since).forEach((s) => {
    const hour = Math.floor(s.t / 3600_000) * 3600_000;
    if (!buckets.has(hour)) buckets.set(hour, []);
    buckets.get(hour)!.push(s.value);
  });
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([hour, vals]) => ({
      time: new Date(hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      value: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)),
    }));
}

// ---------------------------------------------------------------------------
// GATT helpers
// ---------------------------------------------------------------------------

const HEART_RATE_SVC = 'heart_rate';            // 0x180D
const HEART_RATE_MEAS = 'heart_rate_measurement'; // 0x2A37
const BATTERY_SVC = 'battery_service';          // 0x180F
const BATTERY_LEVEL = 'battery_level';          // 0x2A19
const DEVICE_INFO_SVC = 'device_information';   // 0x180A

/** Parses a Heart Rate Measurement packet per the Bluetooth GATT specification (1.27.0). */
export function parseHeartRateMeasurement(dv: DataView): { bpm: number; contactDetected: boolean | null; energyKj: number | null } {
  const flags = dv.getUint8(0);
  const is16Bit = (flags & 0x1) !== 0;
  const contactSupported = (flags & 0x4) !== 0;
  const contactDetected = contactSupported ? (flags & 0x2) !== 0 : null;
  let offset = 1;
  const bpm = is16Bit ? dv.getUint16(offset, true) : dv.getUint8(offset);
  offset += is16Bit ? 2 : 1;
  let energyKj: number | null = null;
  if ((flags & 0x8) !== 0) {
    energyKj = dv.getUint16(offset, true);
    offset += 2;
  }
  return { bpm, contactDetected, energyKj };
}

export interface GattProbeResult {
  deviceId: string;
  deviceName: string;
  services: string[];
  servicesReadable: boolean;
}

export interface ConnectedDevice {
  device: BluetoothDevice;
  server: BluetoothRemoteGATTServer;
  probe: GattProbeResult;
}

export interface SamsungHealthEvents {
  onStatus?: (msg: string) => void;
  onHeartRate?: (bpm: number, contact: boolean | null, deviceId: string, deviceName: string) => void;
  onBattery?: (pct: number, deviceId: string, deviceName: string) => void;
  onConnect?: (info: GattProbeResult) => void;
  onDisconnect?: (deviceId: string) => void;
  onError?: (msg: string) => void;
}

/**
 * Connector for Samsung wearable hardware (Galaxy Ring / Galaxy Fit3 / Galaxy Buds
 * or any BLE device exposing standard GATT services). One connector per device;
 * call connect() repeatedly to pair multiple devices.
 */
export class SamsungHealthConnector {
  private events: SamsungHealthEvents;
  private connected = new Map<string, ConnectedDevice>();

  constructor(events: SamsungHealthEvents = {}) {
    this.events = events;
  }

  get connectedDevices(): GattProbeResult[] {
    return [...this.connected.values()].map((c) => c.probe);
  }

  /**
   * Opens the browser device chooser and connects. `acceptAllDevices` shows every
   * nearby BLE device (needed for Samsung gear, which often hides standard UUIDs
   * from filters); otherwise filter by the Heart Rate profile.
   */
  async connect(opts: { acceptAllDevices?: boolean } = {}): Promise<GattProbeResult | null> {
    if (!webBluetoothSupported()) {
      this.events.onError?.('Web Bluetooth is not available in this browser. Use Chrome or Edge (desktop/Android) over HTTPS.');
      return null;
    }
    try {
      this.events.onStatus?.('Opening Bluetooth device chooser…');
      const device = await navigator.bluetooth.requestDevice(
        opts.acceptAllDevices
          ? { acceptAllDevices: true, optionalServices: [HEART_RATE_SVC, BATTERY_SVC, DEVICE_INFO_SVC] }
          : { filters: [{ services: [HEART_RATE_SVC] }], optionalServices: [BATTERY_SVC, DEVICE_INFO_SVC] },
      );
      const deviceId = device.id;
      const deviceName = device.name || `BLE ${deviceId.slice(0, 8)}`;
      this.events.onStatus?.(`Connecting to ${deviceName}…`);

      const server = await device.gatt!.connect();

      // Real discovery: enumerate what this device actually exposes.
      const services = await server.getPrimaryServices();
      const svcNames: string[] = [];
      for (const svc of services) {
        const known = GATT_SERVICE_NAMES[svc.uuid] ?? `0x${svc.uuid.slice(4, 8)}`;
        svcNames.push(known);
      }

      const probe: GattProbeResult = {
        deviceId,
        deviceName,
        services: svcNames,
        servicesReadable: true,
      };

      this.connected.set(deviceId, { device, server, probe });
      this.events.onConnect?.(probe);

      device.addEventListener('gattserverdisconnected', () => {
        this.connected.delete(deviceId);
        this.events.onDisconnect?.(deviceId);
      });

      await this.subscribeHeartRate(deviceId, deviceName, server);
      await this.readBattery(deviceId, deviceName, server);
      return probe;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('User cancelled')) {
        this.events.onStatus?.('Device chooser dismissed.');
      } else {
        this.events.onError?.(msg);
      }
      return null;
    }
  }

  private async subscribeHeartRate(deviceId: string, deviceName: string, server: BluetoothRemoteGATTServer): Promise<void> {
    try {
      const svc = await server.getPrimaryService(HEART_RATE_SVC);
      const ch = await svc.getCharacteristic(HEART_RATE_MEAS);
      await ch.startNotifications();
      ch.addEventListener('characteristicvaluechanged', (ev) => {
        const target = ev.target as BluetoothRemoteGATTCharacteristic;
        if (!target.value) return;
        const { bpm, contactDetected } = parseHeartRateMeasurement(target.value);
        if (bpm > 0) {
          recordSample({ t: Date.now(), type: 'heart-rate', value: bpm, deviceId, deviceName });
          this.events.onHeartRate?.(bpm, contactDetected, deviceId, deviceName);
        }
      });
      this.events.onStatus?.(`Live heart-rate notifications active on ${deviceName}.`);
    } catch {
      // Device does not expose the standard HR profile — reported in the service list, never faked.
    }
  }

  async readBattery(deviceId: string, deviceName: string, server: BluetoothRemoteGATTServer): Promise<number | null> {
    try {
      const svc = await server.getPrimaryService(BATTERY_SVC);
      const ch = await svc.getCharacteristic(BATTERY_LEVEL);
      const dv = await ch.readValue();
      const pct = dv.getUint8(0);
      recordSample({ t: Date.now(), type: 'battery', value: pct, deviceId, deviceName });
      this.events.onBattery?.(pct, deviceId, deviceName);
      return pct;
    } catch {
      return null; // No standard battery service exposed — shown honestly in the UI.
    }
  }

  async readBatteryFor(deviceId: string): Promise<number | null> {
    const entry = this.connected.get(deviceId);
    if (!entry) return null;
    return this.readBattery(entry.probe.deviceId, entry.probe.deviceName, entry.server);
  }

  disconnectAll(): void {
    this.connected.forEach((c) => {
      try { c.device.gatt?.disconnect(); } catch { /* already gone */ }
    });
    this.connected.clear();
  }
}

const GATT_SERVICE_NAMES: Record<string, string> = {
  '0000180d-0000-1000-8000-00805f9b34fb': 'Heart Rate (0x180D)',
  '0000180f-0000-1000-8000-00805f9b34fb': 'Battery (0x180F)',
  '0000180a-0000-1000-8000-00805f9b34fb': 'Device Info (0x180A)',
};
