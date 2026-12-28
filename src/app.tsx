import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Select, Switch, render, useWindowSize, fs, tray, system, autostart, glyxWindow } from '@glyx-dev/react';
import { MODES, THRESHOLDS, PULSE_INTERVAL_MS, defaultSettings, sanitize, selectProfile, durationFor, newScheduler, tick, type Settings, type ProfileKind } from './logic';
import { LANGUAGES, LANGUAGE_CODES, t } from './i18n';
import { runHelper, supported, platform } from './platform';

const SETTINGS_PATH = './settings.json'; // a bare filename has an empty parent, which Glyx cannot canonicalize for writes
const TEST_MS = 60000;

const PALETTE = {
  light: { bg: '#F5F8FB', fg: '#1B2635', muted: '#4C5B6D', card: '#E2EEF8', accent: '#2063A4', border: '#B8C4D2' },
  dark: { bg: '#1E2023', fg: '#F2F4F7', muted: '#B7C0CC', card: '#283A4C', accent: '#4A90D9', border: '#60676F' },
};

function systemLanguage(): string {
  const l = String((globalThis as any).navigator?.language ?? 'en').slice(0, 2);
  return LANGUAGE_CODES.includes(l) ? l : 'en';
}

function App() {
  const { width, height } = useWindowSize();
  const [s, setS] = useState<Settings>(defaultSettings(systemLanguage()));
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [power, setPower] = useState<{ ac: boolean; hasBattery: boolean; percent: number }>({ ac: true, hasBattery: false, percent: -1 });
  const [saver, setSaver] = useState<boolean | null>(null);
  const [testUntil, setTestUntil] = useState(0);
  const [startup, setStartup] = useState(false);
  const [osDark, setOsDark] = useState(system.getDarkMode() === 'dark');

  const T = (en: string) => t(s.language, en);
  const sched = useRef(newScheduler());
  const busy = useRef(false);
  const idle = useRef({ ms: -1, at: 0, busy: false });
  const live = useRef({ s, power, saver, testUntil });
  live.current = { s, power, saver, testUntil };
  const lastTick = useRef(Date.now());
  const startupReadyAt = useRef(Date.now() + 5000);

  // load settings
  useEffect(() => {
    (async () => {
      try { setS(sanitize(await fs.readJSON(SETTINGS_PATH), LANGUAGE_CODES)); } catch { /* first run */ }
      try { setStartup(!!autostart.isEnabled()); } catch { /* capability missing */ }
      setStatus(supported() ? 'Ready · find device manually' : 'Unsupported platform');
      setReady(true);
      if (autostart.wasOpenedAtLogin?.()) glyxWindow.setMinimized();
    })();
  }, []);

  const update = (patch: Partial<Settings>) => {
    const next = { ...live.current.s, ...patch };
    setS(next);
    sched.current.nextPulse = 0; sched.current.previousMode = Number.MIN_SAFE_INTEGER;
    (async () => { try { await fs.writeJSON(SETTINGS_PATH, next); } catch (e: any) { setStatus(String(e?.message ?? e)); } })();
  };

  // system watchers
  useEffect(() => {
    const b = system.watch('battery', v => {
      setPower(v ? { ac: v.charging || v.level >= 0.99, hasBattery: true, percent: Math.round(v.level * 100) } : { ac: true, hasBattery: false, percent: -1 });
    });
    const sv = system.watch('batterySaver', v => setSaver(v));
    const dm = system.watch('darkMode', v => setOsDark(v === 'dark'));
    return () => { system.unwatch(b); system.unwatch(sv); system.unwatch(dm); };
  }, []);

  const profile = (): { kind: ProfileKind; mode: number } => {
    const { s: cs, power: p, saver: sv } = live.current;
    const kind = selectProfile({
      ac: p.ac, onBattery: !p.ac, percent: p.ac ? -1 : p.percent, lowEnabled: cs.lowEnabled,
      threshold: cs.lowThreshold, energyEnabled: cs.energyEnabled, saver: sv,
    });
    return { kind, mode: durationFor(cs, kind) };
  };

  const pulse = async (send: boolean): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    if (send) sched.current.nextPulse = Date.now() + PULSE_INTERVAL_MS;
    try {
      const r = await runHelper(send ? 'pulse' : 'probe');
      if (r.ok) setStatus(send ? 'Type Cover detected · light command OK' : 'Compatible Type Cover detected (045E:09C0)');
      else { setStatus('No light command: ' + r.detail); sched.current.nextPulse = Date.now() + 30000; }
      return r.ok;
    } finally { busy.current = false; }
  };

  const stopTest = () => { setTestUntil(0); setStatus('Light test ended · normal operation'); };
  const toggleTest = async () => {
    if (live.current.testUntil > 0) return stopTest();
    while (busy.current) await new Promise(r => setTimeout(r, 100));
    const until = Date.now() + TEST_MS;
    setTestUntil(until);
    live.current.testUntil = until;
    if (!(await pulse(true))) setTestUntil(0);
  };

  // engine: 1 s tick
  useEffect(() => {
    if (!ready || !supported()) return;
    const id = setInterval(async () => {
      const now = Date.now();
      if (now - lastTick.current > 5000) { sched.current.nextPulse = 0; idle.current = { ms: -1, at: 0, busy: idle.current.busy }; } // resumed from sleep
      lastTick.current = now;
      const { s: cs, testUntil: tu } = live.current;
      const sampleEvery = platform() === 'windows' ? 5000 : 1000;
      if (!idle.current.busy && now - idle.current.at >= sampleEvery) {
        idle.current.busy = true;
        const at = Date.now(); // the idle time is read at the start of the helper, not when it returns
        runHelper('idle').then(r => { idle.current = { ms: r.ok ? (r.idleMs ?? -1) : -1, at, busy: false }; });
      }
      if (tu > 0 && now >= tu) stopTest();
      if (busy.current || now < startupReadyAt.current) return;
      if (tu > 0) { if (now >= sched.current.nextPulse && !(await pulse(true))) setTestUntil(0); return; }
      const { mode } = profile();
      const idleMs = idle.current.ms < 0 ? -1 : idle.current.ms + (now - idle.current.at);
      if (tick(sched.current, { mode, idleMs, now, enabled: cs.enabled })) await pulse(true);
    }, 1000);
    return () => clearInterval(id);
  }, [ready]);

  // tray
  const trayId = useRef(0);
  const trayMenu = () => [
    { id: 'open', label: T('Open') },
    { id: 'toggle', label: s.enabled ? T('Pause') : T('Enable') },
    { id: 'sep', label: '', separator: true },
    { id: 'exit', label: T('Exit') },
  ];
  // Glyx 0.2.3 panics creating the tray menu on Linux ("GTK has not been initialized"), so the tray is skipped there.
  const trayOk = platform() !== 'linux';
  useEffect(() => {
    if (!ready || !trayOk) return;
    try { trayId.current = tray.create(null, 0, 0, 'SurfaceBacklightPit', trayMenu()); } catch { /* tray unavailable */ }
    const off = tray.onEvent((ev: any) => {
      if (ev.Click || ev.DoubleClick) glyxWindow.setMaximized(false);
      const id = ev.MenuItemClick?.item_id;
      if (id === 'open') glyxWindow.setMaximized(false);
      if (id === 'toggle') update({ enabled: !live.current.s.enabled });
      if (id === 'exit') glyxWindow.quit();
    });
    return () => { off(); if (trayId.current) tray.destroy(trayId.current); };
  }, [ready]);
  useEffect(() => {
    if (!trayId.current) return;
    tray.updateMenu(trayId.current, trayMenu());
    tray.setTooltip(trayId.current, status ? `SurfaceBacklightPit · ${T(status).slice(0, 40)}` : 'SurfaceBacklightPit');
  }, [s.enabled, s.language, status]);

  const dark = s.theme === 'system' ? osDark : s.theme === 'dark';
  const c = dark ? PALETTE.dark : PALETTE.light;
  const durationText = (v: number) => v === 0 ? T('System default (timeout)') : v === -1 ? T('Always on') : v >= 300 ? `${v / 60} min` : `${v} s`;
  const modeOptions = MODES.map(v => ({ label: durationText(v), value: v }));
  const { kind, mode } = profile();
  const kindName: Record<ProfileKind, string> = {
    energySaver: T('System energy saver'), lowBattery: T('Low battery'), ac: T('Plugged in'), battery: T('On battery'),
  };

  const Row = ({ label, children, disabled }: { label: string; children: React.ReactNode; disabled?: boolean }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: disabled ? 0.5 : 1 }}>
      <Text style={{ color: c.fg, fontSize: 14, width: 230 }}>{label}</Text>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
  const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Switch value={value} onValueChange={onChange} />
      <Text style={{ color: c.fg, fontSize: 14 }}>{label}</Text>
    </View>
  );
  const Btn = ({ label, onPress, primary, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) => (
    <Pressable onPress={disabled ? undefined : onPress}
      style={{ backgroundColor: primary ? c.accent : 'transparent', borderWidth: 1, borderColor: primary ? c.accent : c.border,
        paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6, opacity: disabled ? 0.5 : 1 }}>
      <Text style={{ color: primary ? '#FFFFFF' : c.fg, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );

  const powerText = !power.hasBattery ? T('Power: unknown (battery profile)') : power.ac ? T('Power: plugged in') : T('Power: battery');
  const saverText = !s.energyEnabled ? T('not used') : saver === true ? T('active') : saver === false ? T('inactive') : T('status unknown · battery threshold still applies');

  return (
    <View width={width} height={height} style={{ backgroundColor: c.bg }}>
      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 22, gap: 12 }}>
          <Text style={{ color: c.fg, fontSize: 24, fontWeight: '700' }}>SurfaceBacklightPit</Text>
          <View style={{ backgroundColor: c.card, padding: 10, borderRadius: 6 }}>
            <Text style={{ color: c.fg, fontSize: 14 }}>{T(status)}</Text>
          </View>
          <Text style={{ color: c.muted, fontSize: 13 }}>{powerText}{power.percent >= 0 && !power.ac ? ` · ${power.percent} %` : ''}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>
            {(s.enabled ? T('Active profile: ') : T('Control off · profile when enabled: ')) + kindName[kind] + ' · ' + durationText(mode)}
          </Text>
          <Toggle label={T('Enable backlight control')} value={s.enabled} onChange={v => { update({ enabled: v }); if (!v && testUntil > 0) stopTest(); }} />
          <Row label={T('Plugged in')}><Select value={s.ac} options={modeOptions} onValueChange={v => update({ ac: v })} /></Row>
          <Row label={T('On battery')}><Select value={s.battery} options={modeOptions} onValueChange={v => update({ battery: v })} /></Row>
          <Toggle label={T('Low battery profile')} value={s.lowEnabled} onChange={v => update({ lowEnabled: v })} />
          <Row label={T('Battery at or below')} disabled={!s.lowEnabled}>
            <Select value={s.lowThreshold} options={THRESHOLDS.map(v => ({ label: `${v} %`, value: v }))} onValueChange={v => update({ lowThreshold: v })} />
          </Row>
          <Row label={T('Low battery duration')} disabled={!s.lowEnabled}>
            <Select value={s.saver} options={modeOptions} onValueChange={v => update({ saver: v })} />
          </Row>
          <Toggle label={T('Use system energy saver')} value={s.energyEnabled} onChange={v => update({ energyEnabled: v })} />
          <Text style={{ color: c.muted, fontSize: 13 }}>{T('System energy saver: ') + saverText}</Text>
          <Row label={T('Energy saver duration')} disabled={!s.energyEnabled}>
            <Select value={s.energyDuration} options={modeOptions} onValueChange={v => update({ energyDuration: v })} />
          </Row>
          <Toggle label={T('Start at login (tray)')} value={startup} onChange={v => { setStartup(autostart.setEnabled(v) ? v : !v); }} />
          <Row label={T('Language')}>
            <Select value={s.language} options={LANGUAGES.map(l => ({ label: l.name, value: l.code }))} onValueChange={v => update({ language: v })} />
          </Row>
          <Row label={T('Appearance')}>
            <Select value={s.theme} onValueChange={v => update({ theme: v })}
              options={[{ label: T('System default'), value: 'system' }, { label: T('Light'), value: 'light' }, { label: T('Dark'), value: 'dark' }]} />
          </Row>
          <Text style={{ color: c.muted, fontSize: 13 }}>
            {T('Times are approximate. Low battery profile applies only on battery. The light test ends after 60 s or via the button.')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Btn primary label={testUntil > 0 ? T('Stop light test') : T('Start light test')} onPress={toggleTest} disabled={!supported()} />
            <Btn label={T('Find device')} onPress={() => { pulse(false); }} disabled={!supported()} />
            <Btn label={T('Hide')} onPress={() => glyxWindow.setMinimized()} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

render(<App />);
