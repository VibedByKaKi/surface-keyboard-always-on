// Pure scheduling logic, ported from SurfaceBacklightPit's ProfileSelection.cs, Settings.cs and MainWindow.TickAsync.

export type ProfileKind = 'ac' | 'battery' | 'lowBattery' | 'energySaver';

export interface Settings {
  enabled: boolean;
  ac: number;
  battery: number;
  saver: number;
  energyEnabled: boolean;
  energyDuration: number;
  lowEnabled: boolean;
  lowThreshold: number;
  theme: 'system' | 'light' | 'dark';
  language: string;
}

/** 0 = system default, -1 = always on, otherwise seconds. */
export const MODES = [0, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 300, 600, -1];
export const THRESHOLDS = Array.from({ length: 19 }, (_, i) => (i + 1) * 5);
export const PULSE_INTERVAL_MS = 15000;
/** The hardware keeps the light on for ~20 s after a refresh. */
export const HARDWARE_GRACE_S = 20;

export const defaultSettings = (language = 'en'): Settings => ({
  enabled: false, ac: 60, battery: 30, saver: 0, energyEnabled: false, energyDuration: 0,
  lowEnabled: true, lowThreshold: 30, theme: 'system', language,
});

const validMode = (v: unknown): v is number => typeof v === 'number' && MODES.includes(v);

export function sanitize(raw: any, languages: string[]): Settings {
  const d = defaultSettings();
  const s = { ...d, ...(raw && typeof raw === 'object' ? raw : {}) };
  for (const k of ['ac', 'battery', 'saver', 'energyDuration'] as const) if (!validMode(s[k])) s[k] = 0;
  if (!THRESHOLDS.includes(s.lowThreshold)) s.lowThreshold = 30;
  if (!languages.includes(s.language)) s.language = 'en';
  if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = 'system';
  for (const k of ['enabled', 'energyEnabled', 'lowEnabled'] as const) s[k] = s[k] === true;
  return s;
}

export function selectProfile(p: {
  ac: boolean; onBattery: boolean; percent: number; lowEnabled: boolean; threshold: number;
  energyEnabled: boolean; saver: boolean | null;
}): ProfileKind {
  if (p.energyEnabled && p.saver === true) return 'energySaver';
  if (p.ac) return 'ac';
  if (p.onBattery && p.lowEnabled && p.percent >= 0 && p.percent <= p.threshold) return 'lowBattery';
  return 'battery';
}

export function durationFor(s: Settings, kind: ProfileKind): number {
  switch (kind) {
    case 'energySaver': return s.energyDuration;
    case 'lowBattery': return s.saver;
    case 'ac': return s.ac;
    default: return s.battery;
  }
}

export interface Scheduler {
  previousMode: number;
  previousIdle: number;
  finalPulse: boolean;
  nextPulse: number;
}
export const newScheduler = (): Scheduler => ({ previousMode: Number.MIN_SAFE_INTEGER, previousIdle: -1, finalPulse: false, nextPulse: 0 });

/** Decide whether to send a refresh now. Mutates `st`; returns true when a pulse should be sent. */
export function tick(st: Scheduler, o: { mode: number; idleMs: number; now: number; enabled: boolean }): boolean {
  const { mode, idleMs: idle, now } = o;
  if (mode !== st.previousMode) { st.previousMode = mode; st.finalPulse = false; st.previousIdle = -1; st.nextPulse = 0; }
  if (!o.enabled || mode === 0) return false;
  if (idle < 0 && mode !== -1) return false;
  if (st.previousIdle >= 0 && idle + 300 < st.previousIdle) st.finalPulse = false;
  const oldIdle = st.previousIdle; st.previousIdle = idle;
  // Stop refreshing before the deadline; issue one final refresh near the boundary.
  const cutoff = (mode - HARDWARE_GRACE_S) * 1000;
  const regular = mode === -1 || idle < cutoff;
  const final = mode > 0 && !st.finalPulse && oldIdle >= 0 && oldIdle < cutoff && idle >= cutoff && idle < cutoff + 2500;
  if (final) {
    st.finalPulse = true;
    if (now + 500 < st.nextPulse - 12000) return false;
    st.nextPulse = now + PULSE_INTERVAL_MS;
    return true;
  }
  if (regular && now >= st.nextPulse) { st.nextPulse = now + PULSE_INTERVAL_MS; return true; }
  return false;
}
