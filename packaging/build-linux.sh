#!/bin/bash
# Build a .deb and an AppImage from the output of `glyx package linux` (the unpacked dist directory).
# Usage: packaging/build-linux.sh <dist-dir> <version> <out-dir>
set -euo pipefail
dist=$(realpath "$1"); version=$2; out=$(realpath -m "$3")
src=$(dirname "$(realpath "$0")")
name=surface-keyboard-always-on
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
mkdir -p "$out"

# --- .deb ---------------------------------------------------------------
root=$work/deb
lib=$root/usr/lib/$name
mkdir -p "$lib" "$root/usr/bin" "$root/usr/lib/udev/rules.d" "$root/usr/share/applications" \
  "$root/usr/share/icons/hicolor/scalable/apps" "$root/DEBIAN"
cp -r "$dist/$name" "$dist/icudtl.dat" "$dist/public" "$lib/"
install -m755 "$src/launcher.sh" "$lib/launch"
ln -s "../lib/$name/launch" "$root/usr/bin/$name"
install -m644 "$src/70-surface-type-cover.rules" "$root/usr/lib/udev/rules.d/"
install -m644 "$src/$name.desktop" "$root/usr/share/applications/"
install -m644 "$dist/public/glyx-mark.svg" "$root/usr/share/icons/hicolor/scalable/apps/$name.svg"
cat > "$root/DEBIAN/control" <<EOF
Package: $name
Version: $version
Section: utils
Priority: optional
Architecture: amd64
Depends: python3, libc6 (>= 2.35), libgtk-3-0 | libgtk-3-0t64, libxdo3, libasound2 | libasound2t64, libdbus-1-3, libfontconfig1, libgdk-pixbuf-2.0-0, libglib2.0-0 | libglib2.0-0t64
Maintainer: VibedByKaKi <noreply@users.noreply.github.com>
Homepage: https://github.com/VibedByKaKi/surface-keyboard-always-on
Description: Keep the Microsoft Surface Type Cover backlight on
 Re-sends the Type Cover backlight keep-alive HID report on a timer.
 Native Glyx port of SurfaceBacklightPit. Installs a udev rule so the
 logged-in user can reach the keyboard without root.
EOF
cat > "$root/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if command -v udevadm >/dev/null 2>&1; then
  udevadm control --reload || true
  udevadm trigger --subsystem-match=hidraw || true
fi
EOF
chmod 755 "$root/DEBIAN/postinst"
fakeroot dpkg-deb --root-owner-group --build "$root" "$out/${name}_${version}_amd64.deb"

# --- AppImage -----------------------------------------------------------
app=$work/AppDir
mkdir -p "$app"
cp -r "$dist/$name" "$dist/icudtl.dat" "$dist/public" "$app/"
install -m755 "$src/launcher.sh" "$app/AppRun"
install -m644 "$src/$name.desktop" "$app/$name.desktop"
cp "$dist/public/glyx-mark.svg" "$app/$name.svg"
tool=$work/appimagetool
curl -fsSL -o "$tool" https://github.com/AppImage/appimagetool/releases/download/1.9.0/appimagetool-x86_64.AppImage
chmod +x "$tool"
APPIMAGE_EXTRACT_AND_RUN=1 ARCH=x86_64 "$tool" "$app" "$out/${name}-x86_64.AppImage"
ls -l "$out"
