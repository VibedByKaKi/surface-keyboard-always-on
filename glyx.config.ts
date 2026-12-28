import { defineConfig } from '@glyx-dev/config';

export default defineConfig({
  name:    'surface-keyboard-always-on',
  version: '1.0.0',
  app: {
    publisher:   'VibedByKaKi',
    description: 'Keeps the Microsoft Surface Type Cover backlight on. Port of SurfaceBacklightPit to Glyx.',
    website:     'https://github.com/VibedByKaKi/surface-keyboard-always-on',
    license:     'LICENSE',
  },
  window: {
    title:       'Surface Keyboard Always On',
    width:       620,
    height:      840,
    startupMode: 'windowed',
    units:       'logical', // scale with the display (HiDPI)
  },
  capabilities: {
    fs:        { read: ['data', 'data/**'], write: ['data', 'data/**'] },
    // python3 on Linux, powershell on Windows: inline helpers send the HID feature report (see src/platform.ts)
    shellExec: { allow: ['python3', 'powershell'] },
    tray:      true,
    autostart: true,
    system:    true,
    battery:   true,
  },
  dev: {
    entry:  'src/app.tsx',
    output: 'dist/app.js',
    watch:  ['src'],
  },
});
