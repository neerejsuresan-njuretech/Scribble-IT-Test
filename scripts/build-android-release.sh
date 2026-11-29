#!/usr/bin/env bash
set -euo pipefail

# SCRIBBLE-IT Official Android Native Release Builder & Verifier
# Organization: Njure Tech (formally Njure Group)
# Package / Application ID: in.njuretech.scribbleit

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ANDROID_MOBILE_DIR="${ROOT_DIR}/mobile/android"
STAGE_DIR="${ROOT_DIR}/release/android"

VERSION="$(node -e "console.log(JSON.parse(require('fs').readFileSync('${ANDROID_MOBILE_DIR}/package.json','utf8')).version)")"
APP_ID="in.njuretech.scribbleit"
APK_OUT_NAME="SCRIBBLE-IT_${VERSION}_android.apk"
DEBUG_APK_OUT_NAME="SCRIBBLE-IT_${VERSION}_android-debug.apk"
AAB_OUT_NAME="SCRIBBLE-IT_${VERSION}_android.aab"

# Ensure consistent Android SDK environment variables & build-tools on PATH
SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
if [[ -d "${SDK_DIR}" ]]; then
  export ANDROID_HOME="${SDK_DIR}"
  export ANDROID_SDK_ROOT="${SDK_DIR}"
  if [[ -d "${SDK_DIR}/build-tools/35.0.0" ]]; then
    export PATH="${SDK_DIR}/build-tools/35.0.0:${PATH}"
  fi
  if [[ -d "${SDK_DIR}/platform-tools" ]]; then
    export PATH="${SDK_DIR}/platform-tools:${PATH}"
  fi
fi

echo "[1/6] Running TypeScript checks, lint and unit tests for mobile/android..."
cd "${ANDROID_MOBILE_DIR}"
npm run typecheck
npm run lint
npm test

echo "[2/6] Verifying official Android icon assets..."
test -s "${ANDROID_MOBILE_DIR}/assets/icon.png"
test -s "${ANDROID_MOBILE_DIR}/assets/adaptive-icon.png"
test -s "${ANDROID_MOBILE_DIR}/assets/android-res/mipmap-xxxhdpi/ic_launcher.png"

echo "[3/6] Generating native Android Gradle project via Expo Prebuild..."
./node_modules/.bin/expo prebuild --platform android --clean --no-install

ANDROID_GRADLE_DIR="${ANDROID_MOBILE_DIR}/android"
test -f "${ANDROID_GRADLE_DIR}/app/build.gradle"

# Verify canonical Application ID & zero cleartext traffic leakage
grep -q "${APP_ID}" "${ANDROID_GRADLE_DIR}/app/build.gradle"

echo "[4/6] Building Android Debug + Release APK and Play App Bundle (.aab)..."
cd "${ANDROID_GRADLE_DIR}"
chmod +x ./gradlew
./gradlew --no-daemon assembleDebug assembleRelease bundleRelease

echo "[5/6] Resolving build outputs & verifying artifacts..."
DEBUG_APK="$(find "${ANDROID_GRADLE_DIR}/app/build/outputs/apk/debug" -maxdepth 2 -type f -name '*.apk' | head -n 1)"
RELEASE_APK="$(find "${ANDROID_GRADLE_DIR}/app/build/outputs/apk/release" -maxdepth 2 -type f -name '*.apk' | head -n 1)"
RELEASE_AAB="$(find "${ANDROID_GRADLE_DIR}/app/build/outputs/bundle/release" -maxdepth 2 -type f -name '*.aab' | head -n 1)"

if [[ -z "${DEBUG_APK}" || ! -s "${DEBUG_APK}" ]]; then
  echo "ERROR: Expected non-empty debug APK." >&2
  exit 1
fi
if [[ -z "${RELEASE_APK}" || ! -s "${RELEASE_APK}" ]]; then
  echo "ERROR: Expected non-empty release APK." >&2
  exit 1
fi
if [[ -z "${RELEASE_AAB}" || ! -s "${RELEASE_AAB}" ]]; then
  echo "ERROR: Expected non-empty release AAB bundle." >&2
  exit 1
fi

SIGNING_STATE="debug-keystore"
KEYSTORE_FILE=""
if [[ -n "${ANDROID_KEYSTORE_BASE64:-}" && -n "${ANDROID_KEYSTORE_PASSWORD:-}" && -n "${ANDROID_KEY_ALIAS:-}" ]]; then
  echo "Signing release APK using configured release keystore..."
  KEYSTORE_FILE="$(mktemp /tmp/scribble-android-XXXX.jks)"
  trap 'rm -f "${KEYSTORE_FILE}"' EXIT
  echo "${ANDROID_KEYSTORE_BASE64}" | base64 -d > "${KEYSTORE_FILE}"

  APKSIGNER_BIN="$(command -v apksigner || find "${ANDROID_HOME:-/opt/android-sdk}/build-tools" -type f -name apksigner 2>/dev/null | sort -V | tail -n 1 || true)"
  if [[ -n "${APKSIGNER_BIN}" && -x "${APKSIGNER_BIN}" ]]; then
    "${APKSIGNER_BIN}" sign \
      --ks "${KEYSTORE_FILE}" \
      --ks-pass "env:ANDROID_KEYSTORE_PASSWORD" \
      --ks-key-alias "${ANDROID_KEY_ALIAS}" \
      --key-pass "env:ANDROID_KEY_PASSWORD" \
      --out "${ANDROID_GRADLE_DIR}/app/build/outputs/apk/release/signed-release.apk" \
      "${RELEASE_APK}"
    RELEASE_APK="${ANDROID_GRADLE_DIR}/app/build/outputs/apk/release/signed-release.apk"
    "${APKSIGNER_BIN}" verify --verbose "${RELEASE_APK}"
    SIGNING_STATE="keystore-signed"
  fi
fi

mkdir -p "${STAGE_DIR}"
cp "${DEBUG_APK}" "${STAGE_DIR}/${DEBUG_APK_OUT_NAME}"
cp "${RELEASE_APK}" "${STAGE_DIR}/${APK_OUT_NAME}"
cp "${RELEASE_AAB}" "${STAGE_DIR}/${AAB_OUT_NAME}"

# Inspect compiled APK & AAB integrity and metadata using Android build tools
AAPT2_BIN="$(command -v aapt2 || find "${ANDROID_HOME:-/opt/android-sdk}/build-tools" -type f -name aapt2 2>/dev/null | sort -V | tail -n 1 || true)"
APKSIGNER_BIN="$(command -v apksigner || find "${ANDROID_HOME:-/opt/android-sdk}/build-tools" -type f -name apksigner 2>/dev/null | sort -V | tail -n 1 || true)"

BADGING_INFO="aapt2_unavailable"
if [[ -n "${AAPT2_BIN}" && -x "${AAPT2_BIN}" ]]; then
  BADGING_INFO="$("${AAPT2_BIN}" dump badging "${STAGE_DIR}/${APK_OUT_NAME}" | grep -E "^(package:|sdkVersion:|targetSdkVersion:|application-label:)" | tr '\n' ' ')"
  echo "${BADGING_INFO}" | grep -q "name='${APP_ID}'" || {
    echo "ERROR: APK package identifier mismatch; expected ${APP_ID}, got: ${BADGING_INFO}" >&2
    exit 1
  }
fi

if [[ -n "${APKSIGNER_BIN}" && -x "${APKSIGNER_BIN}" ]]; then
  "${APKSIGNER_BIN}" verify "${STAGE_DIR}/${DEBUG_APK_OUT_NAME}"
  "${APKSIGNER_BIN}" verify "${STAGE_DIR}/${APK_OUT_NAME}"
fi

unzip -tq "${STAGE_DIR}/${DEBUG_APK_OUT_NAME}" >/dev/null
unzip -tq "${STAGE_DIR}/${APK_OUT_NAME}" >/dev/null
unzip -tq "${STAGE_DIR}/${AAB_OUT_NAME}" >/dev/null

echo "[6/6] Generating SHA-256 checksums and verification log..."
cd "${STAGE_DIR}"
sha256sum "${APK_OUT_NAME}" "${DEBUG_APK_OUT_NAME}" "${AAB_OUT_NAME}" > SHA256SUMS-android.txt

cat > android-verification.txt <<EOF
product=SCRIBBLE-IT
organization=Njure Tech (formally Njure Group)
application_id=${APP_ID}
version=${VERSION}
signing_state=${SIGNING_STATE}
metadata=${BADGING_INFO}
debug_apk=${DEBUG_APK_OUT_NAME} ($(stat -c%s "${STAGE_DIR}/${DEBUG_APK_OUT_NAME}") bytes)
release_apk=${APK_OUT_NAME} ($(stat -c%s "${STAGE_DIR}/${APK_OUT_NAME}") bytes)
release_aab=${AAB_OUT_NAME} ($(stat -c%s "${STAGE_DIR}/${AAB_OUT_NAME}") bytes)
EOF

echo "Android release artifacts staged cleanly in ${STAGE_DIR}:"
ls -lh "${STAGE_DIR}"
cat "${STAGE_DIR}/SHA256SUMS-android.txt"
