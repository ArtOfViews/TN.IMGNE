#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_NAME="Tn.Imgne Admin"
APP_BUNDLE="$ROOT_DIR/mac-app/${APP_NAME}.app"
CONTENTS="$APP_BUNDLE/Contents"
MACOS_DIR="$CONTENTS/MacOS"
RES_DIR="$CONTENTS/Resources"
TMP_ICONS="$ROOT_DIR/mac-app/tmp_icons"
SRC_ICON="$ROOT_DIR/images/admin-icon-512.png"

rm -rf "$APP_BUNDLE" "$TMP_ICONS" "$ROOT_DIR/mac-app/AppIcon.iconset"
mkdir -p "$MACOS_DIR" "$RES_DIR" "$TMP_ICONS"

sips -z 16 16 "$SRC_ICON" --out "$TMP_ICONS/16.png" >/dev/null
sips -z 32 32 "$SRC_ICON" --out "$TMP_ICONS/32.png" >/dev/null
sips -z 64 64 "$SRC_ICON" --out "$TMP_ICONS/64.png" >/dev/null
sips -z 128 128 "$SRC_ICON" --out "$TMP_ICONS/128.png" >/dev/null
sips -z 256 256 "$SRC_ICON" --out "$TMP_ICONS/256.png" >/dev/null
cp "$SRC_ICON" "$TMP_ICONS/512.png"
sips -z 1024 1024 "$SRC_ICON" --out "$TMP_ICONS/1024.png" >/dev/null

python3 - "$TMP_ICONS" "$RES_DIR/AppIcon.icns" <<'PYEOF'
import os, struct, sys

tmp_dir, out_icns = sys.argv[1], sys.argv[2]
entries = [
    (b"icp4", "16.png"),
    (b"icp5", "32.png"),
    (b"icp6", "64.png"),
    (b"ic07", "128.png"),
    (b"ic08", "256.png"),
    (b"ic09", "512.png"),
    (b"ic10", "1024.png"),
]
chunks = bytearray()
for ostype, fname in entries:
    data = open(os.path.join(tmp_dir, fname), "rb").read()
    chunks.extend(ostype + struct.pack(">I", 8 + len(data)) + data)

with open(out_icns, "wb") as f:
    f.write(b"icns" + struct.pack(">I", 8 + len(chunks)) + chunks)
PYEOF
rm -rf "$TMP_ICONS"

cat > "$CONTENTS/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>en</string>
  <key>CFBundleExecutable</key>
  <string>TnImgneAdmin</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.tnimgne.admin</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Tn.Imgne Admin</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

clang -O2 -fobjc-arc \
  -framework Cocoa \
  -framework WebKit \
  "$ROOT_DIR/mac-app/main.m" \
  -o "$MACOS_DIR/TnImgneAdmin"

codesign --force --sign - "$APP_BUNDLE" >/dev/null 2>&1 || true

echo "Built: $APP_BUNDLE"
