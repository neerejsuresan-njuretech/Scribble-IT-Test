# SCRIBBLE-IT for Android — Installation Guide

**Product:** SCRIBBLE-IT  
**Organization:** Njure Tech (formally Njure Group)  
**Application ID:** `in.njuretech.scribbleit`  
**Minimum Supported OS:** Android 8.0 (Oreo, API Level 26) or newer  
**Supported ABIs:** `arm64-v8a`, `armeabi-v7a`, `x86_64`

---

## 1. Download Verified APK

Download `SCRIBBLE-IT_<version>_android.apk` strictly from the **GitHub Releases** page linked on `https://scribbleit.njuregroup.in/#/downloads`.

### Verify Integrity (SHA-256)

Before installing, verify the downloaded APK against the published `SHA256SUMS-android.txt`:

```bash
sha256sum SCRIBBLE-IT_*.apk
```

Confirm the printed hash matches the release notes exactly.

---

## 2. Install on Android Device

1. Open the downloaded `.apk` file from Android Files / Notifications.
2. When prompted by Android OS for installing from your browser or file manager, enable **Allow from this source**.
3. Tap **Install**, then launch **SCRIBBLE-IT**.

> **Note:** Google Play Store listing and Play App Bundle (`.aab`) rollout are tracked via the AGPL-3.0 Section 7 distribution exception.

---

## 3. Connect to Your SCRIBBLE-IT Server & Sign In

1. On the **FastAPI Backend Endpoint** panel, enter your server base URL:
   - Production: `https://api.your-domain.com` (HTTPS is strictly enforced for remote hosts).
   - Android Studio Emulator local development: `http://10.0.2.2:8000`.
2. Tap **Test & Save Server URL** to query `/api/v1/client/config` and confirm connectivity.
3. Choose your portal clearance (**Employee Ops**, **Super Admin**, **IAM Officer**, or **End User**) and sign in with your corporate credentials (plus MFA TOTP if enforced).
