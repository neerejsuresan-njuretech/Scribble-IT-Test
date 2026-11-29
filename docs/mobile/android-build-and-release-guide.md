# SCRIBBLE-IT for Android — Build & Release Guide

**Location:** `/mobile/android`  
**Stack:** React Native 0.76 · Expo SDK 52 · Expo Router · TypeScript · Shared `@scribble-it/*` packages

---

## Prerequisites

- **Node.js:** `>= 24.12.0`
- **Java Development Kit:** JDK 17 (Temurin / OpenJDK 17)
- **Android SDK:** Command-line tools, Android SDK Platform 35, Build-Tools 35.x, and Android Emulator (for local ADB testing)

---

## 1. Local Setup & Verification

```bash
npm ci
npm --prefix mobile/android ci
npm --prefix mobile/android run typecheck
npm --prefix mobile/android test
```

Running against a local FastAPI backend on port `8000`:

1. Start FastAPI (`uvicorn app.main:app --host 0.0.0.0 --port 8000`).
2. Start Expo dev server: `npm --prefix mobile/android run android`
3. In the Android login screen, enter `http://10.0.2.2:8000` (Android emulator host loopback alias).

---

## 2. Production APK / AAB Release Build

Run the verified release builder script:

```bash
bash scripts/build-android-release.sh
```

This script:
1. Executes TypeScript compilation and Node unit/HTTP tests in `/mobile/android`.
2. Verifies official Android icon/adaptive resources copied from `assets/brand/icons/android/`.
3. Generates the native Gradle project via `npx expo prebuild --platform android --clean --no-install`.
4. Builds `assembleDebug`, `assembleRelease`, and `bundleRelease`.
5. Stages `SCRIBBLE-IT_<version>_android.apk`, `SCRIBBLE-IT_<version>_android.aab`, and `SHA256SUMS-android.txt` under `release/android/`.

### Release Keystore Signing Secrets (GitHub Actions)

Configure the following repository secrets to sign production APKs automatically inside `.github/workflows/android-mobile-ci.yml`:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
