# surface-keyboard-always-on

Keeps the Microsoft Surface Type Cover backlight on. A native, cross-platform port of
[Tim-Gurke/SurfaceBacklightPit](https://github.com/Tim-Gurke/SurfaceBacklightPit) (MIT) built with
[Glyx](https://github.com/glyx-dev/glyx) (React + Rust, no WebView).

The Type Cover (USB `045e:09c0`) switches its light off after a short timeout. This app re-sends HID feature report
`0x24` (payload `FF 00 FF 01`, 61 bytes) every 15 s, as described in
[linux-surface discussion #2080](https://github.com/linux-surface/linux-surface/discussions/2080#discussioncomment-20769474)
and [linux-surface/kernel#69](https://github.com/linux-surface/kernel/pull/69).

## What is ported

Profiles for plugged in / on battery / low battery / system energy saver, durations from 30 s to 10 min or always on,
low-battery threshold, light test (60 s), find-device probe, tray menu, start at login, five languages
(de, en, fr, es, hi) and light/dark/system theme. Scheduling logic (`src/logic.ts`) is a direct port and is unit tested.

## Platform support

| | Pulse (keep-alive) | Idle detection (timed modes) |
|---|---|---|
| Linux | yes, `python3` + `/dev/hidraw*` (**UI and helpers run-tested on a Surface Pro 5 / KDE Wayland, Glyx 0.2.3**) | GNOME (Mutter) or X11 (`xprintidle`); elsewhere only *Always on* works (e.g. KDE/Wayland) |
| Windows | yes, inline PowerShell using `hid.dll` (**untested**, translated from the original C#) | `GetLastInputInfo` (untested) |
| macOS | no, the app starts but reports "Unsupported platform" | no |

Glyx's HID API can only send *output* reports, but this device needs a *feature* report, so the pulse runs through
small inline helpers via Glyx's `shellExec` capability (`src/platform.ts`).

## Differences from the original

- No "mouse and touch also activate the light" / keyboard-only switch, and no pause on lock/display-off (needs raw OS hooks Glyx doesn't expose). Idle time is system-wide and sleep/resume is detected by a tick gap.
- "Hide" minimizes the window and the tray icon uses the app icon (Glyx has no hide-to-tray or live icon swap yet). Closing the window quits. On Linux the tray is disabled: Glyx 0.2.3 panics creating the tray menu there ("GTK has not been initialized").
- Settings are stored in `data/settings.json` relative to the working directory.
- AC detection uses the battery's *charging* flag (no battery = plugged in).

## Linux setup

```sh
sudo cp packaging/70-surface-type-cover.rules /etc/udev/rules.d/
sudo udevadm control --reload && sudo udevadm trigger   # then re-plug / re-login
```

## Develop

```sh
bun install
bun test        # scheduler/profile tests
glyx check
glyx dev        # needs Glyx >= 0.2.3 (the 0.2.2 prebuilt Linux runner required glibc 2.43)
glyx build
```

## License

MIT. Original work © Tim-Gurke; port © VibedByKaKi.
