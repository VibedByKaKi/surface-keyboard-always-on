import { test, expect } from 'bun:test';
import { selectProfile, tick, newScheduler, sanitize } from '../logic';

test('profile priority', () => {
  const base = { ac: false, onBattery: true, percent: 80, lowEnabled: true, threshold: 30, energyEnabled: false, saver: null };
  expect(selectProfile(base)).toBe('battery');
  expect(selectProfile({ ...base, percent: 20 })).toBe('lowBattery');
  expect(selectProfile({ ...base, ac: true, onBattery: false })).toBe('ac');
  expect(selectProfile({ ...base, ac: true, onBattery: false, energyEnabled: true, saver: true })).toBe('energySaver');
});

test('always-on pulses every 15 s, even with unknown idle', () => {
  const st = newScheduler();
  expect(tick(st, { mode: -1, idleMs: -1, now: 0, enabled: true })).toBe(true);
  expect(tick(st, { mode: -1, idleMs: -1, now: 14000, enabled: true })).toBe(false);
  expect(tick(st, { mode: -1, idleMs: -1, now: 15000, enabled: true })).toBe(true);
});

test('timed mode stops refreshing near the deadline', () => {
  const st = newScheduler();
  expect(tick(st, { mode: 60, idleMs: 0, now: 0, enabled: true })).toBe(true);
  expect(tick(st, { mode: 60, idleMs: 20000, now: 20000, enabled: true })).toBe(true);
  // one final refresh at the cutoff (mode - 20 s), then nothing so the light times out
  expect(tick(st, { mode: 60, idleMs: 40000, now: 40000, enabled: true })).toBe(true);
  expect(tick(st, { mode: 60, idleMs: 55000, now: 55000, enabled: true })).toBe(false);
  expect(tick(st, { mode: 60, idleMs: 60000, now: 60000, enabled: true })).toBe(false);
});

test('disabled and system-default never pulse', () => {
  expect(tick(newScheduler(), { mode: -1, idleMs: 0, now: 0, enabled: false })).toBe(false);
  expect(tick(newScheduler(), { mode: 0, idleMs: 0, now: 0, enabled: true })).toBe(false);
});

test('sanitize repairs bad input', () => {
  const s = sanitize({ ac: 77, lowThreshold: 33, language: 'xx', theme: 'x' }, ['en', 'de']);
  expect([s.ac, s.lowThreshold, s.language, s.theme]).toEqual([0, 30, 'en', 'system']);
});
