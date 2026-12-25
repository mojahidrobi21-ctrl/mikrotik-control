#!/usr/bin/env bash
# Builds MikroTikControl.apk without Gradle: aapt2 + javac + d8 + zipalign + apksigner.
# Same proven approach as the Telegram Drive app. JDK 17 + SDK platform 34.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
JAVA_HOME="${JAVA_HOME:-$HOME/workspace/android-tools/jdk-17.0.21.1+2}"
ANDROID_HOME="${ANDROID_HOME:-$HOME/workspace/android-tools/sdk}"
BT="$ANDROID_HOME/build-tools/34.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
export PATH="$JAVA_HOME/bin:$PATH"
OUT="${1:-$HOME/workspace/your_files/mikrotik-control/MikroTikControl.apk}"
mkdir -p "$(dirname "$OUT")"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$WORK/assets"
cp "$ROOT/assets/index.html" "$ROOT"/assets/*.jpg "$WORK/assets/"

"$BT/aapt2" compile --dir res -o "$WORK/res.zip"
"$BT/aapt2" link -o "$WORK/app-unsigned.apk" -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml -A "$WORK/assets" \
  --java "$WORK/gen" "$WORK/res.zip"

mkdir -p "$WORK/classes"
find src "$WORK/gen" -name '*.java' > "$WORK/sources.txt"
javac -encoding UTF-8 --release 8 -cp "$ANDROID_JAR" -d "$WORK/classes" @"$WORK/sources.txt"

"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$WORK" \
  $(find "$WORK/classes" -name '*.class')
(cd "$WORK" && zip -q app-unsigned.apk classes.dex)

"$BT/zipalign" -f 4 "$WORK/app-unsigned.apk" "$WORK/app-aligned.apk"

KEYSTORE="$(pwd)/debug.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=MikroTik Control,O=Mujahid,C=BD" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" "$WORK/app-aligned.apk"
"$BT/apksigner" verify --verbose "$OUT" | head -3
echo "APK: $OUT ($(du -h "$OUT" | cut -f1))"
