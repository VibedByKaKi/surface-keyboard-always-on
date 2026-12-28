[![github.com](https://shields.kaki87.net/badge/github.com-main-blue?style=flat&logo=github)](https://github.com/VibedByKaKi/surface-keyboard-always-on)
[![stars](https://shields.kaki87.net/github/stars/VibedByKaKi/surface-keyboard-always-on)](https://github.com/VibedByKaKi/surface-keyboard-always-on)

[![git.kaki87.net](https://shields.kaki87.net/badge/git.kaki87.net-mirror-green?style=flat&logo=forgejo)](https://git.kaki87.net/VibedByKaKi/surface-keyboard-always-on)
[![stars](https://shields.kaki87.net/gitea/stars/VibedByKaKi/surface-keyboard-always-on?gitea_url=https%3A%2F%2Fgit.kaki87.net&logo=forgejo)](https://git.kaki87.net/VibedByKaKi/surface-keyboard-always-on)

# VibedByKaKi/surface-keyboard-always-on

Native cross-platform app that keeps the Microsoft Surface Type Cover backlight on, ported from [Tim-Gurke/SurfaceBacklightPit](https://github.com/Tim-Gurke/SurfaceBacklightPit) to [Glyx](https://github.com/glyx-dev/glyx).

[![Get it on GitHub](https://raw.githubusercontent.com/Kunzisoft/Github-badge/main/get-it-on-github.png)](https://github.com/VibedByKaKi/surface-keyboard-always-on/releases)

![Screenshot on Linux](.github/assets/screenshot-linux.png)

## What this app does

- **Keeps the keyboard light on.** The Type Cover (USB `045e:09c0`) turns its light off after a short timeout, so the app re-sends HID feature report `0x24` (payload `FF 00 FF 01`, 61 bytes) every 15 s, as described in [linux-surface discussion #2080](https://github.com/linux-surface/linux-surface/discussions/2080#discussioncomment-20769474) and [linux-surface/kernel#69](https://github.com/linux-surface/kernel/pull/69).
- **Adapts to the power state.** Separate durations (30 s to 10 min, or always on) for plugged in, on battery, low battery (with a threshold) and the system energy saver.
- **Includes the original's tools.** A 60 s light test, a find-device probe, start at login, five languages (de, en, fr, es, hi) and a light, dark or system theme.
- **Runs on Linux and Windows.** Glyx's HID API only sends output reports, so the feature report goes through an inline helper run with Glyx's `shellExec` capability: `python3` on Linux, PowerShell on Windows. macOS starts the app but reports an unsupported platform.

## Platform support

| | Keep-alive | Idle detection (timed modes) | State |
|---|---|---|---|
| Linux | `python3` + `/dev/hidraw*` | GNOME (Mutter) or X11 (`xprintidle`); elsewhere only *Always on* works, e.g. KDE/Wayland | UI and helpers run-tested on a Surface Pro 5 (KDE Wayland, Glyx 0.2.3) |
| Windows | inline PowerShell using `hid.dll` | `GetLastInputInfo` | Built by CI, untested (translated from the original C#) |
| macOS | no | no | Unsupported |

## Differences from the original

- **No activity switches.** The "mouse and touch also activate the light" option and the pause on lock or display-off are missing, because they need raw OS hooks Glyx doesn't expose. Idle time is system-wide and sleep/resume is detected by a tick gap.
- **No hide-to-tray.** "Hide" minimizes the window and closing it quits; the tray icon uses the app icon. On Linux the tray is disabled because Glyx 0.2.3 panics creating the tray menu there (`GTK has not been initialized`).
- **Local settings.** They live in `settings.json`, relative to the working directory (`~/.local/share/surface-keyboard-always-on/` for the DEB and AppImage).
- **Simpler AC detection.** A battery that is charging or at least 99% full counts as plugged in; no battery also counts as plugged in.

## Linux setup

```sh
sudo cp packaging/70-surface-type-cover.rules /etc/udev/rules.d/
sudo udevadm control --reload && sudo udevadm trigger   # then re-plug / re-login
```

## Develop

```sh
bun install
bun test        # scheduler and profile tests
glyx check
glyx dev        # needs Glyx >= 0.2.3 (the 0.2.2 prebuilt Linux runner required glibc 2.43)
glyx build
```

CI builds the app for Linux and Windows on every push and pull request. Every push to `main` also replaces the `latest` prerelease, tagged `latest`, with the fresh binaries.

## License

MIT. Original work © Tim-Gurke; port © VibedByKaKi.
