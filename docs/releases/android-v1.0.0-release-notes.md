# SCRIBBLE-IT for Android v1.0.0 — Release Notes

**Organization:** Njure Tech (formally Njure Group)  
**Author:** NEEREJ S SURESAN (Founder & CEO)  
**Application ID:** `in.njuretech.scribbleit`  
**License:** `AGPL-3.0-only WITH Appstore-exception`

---

## Highlights

- **Native Android Experience:** Built with React Native, Expo SDK 52, and Expo Router native stack & tab navigation (no web wrapper).
- **Hardware-Encrypted Token Storage:** Uses Android Keystore via `expo-secure-store` with automatic cloud backup exclusion (`configureAndroidBackup: false`).
- **Four-Portal Authentication & MFA:** Supports Super Admin, IAM Officer, Employee Operations, and End-User portals, active session listing & revocation, and multi-tenant organization switching.
- **Full Operational Workflows:** Create and resolve incidents with advisory AI triage recommendations, manage service requests & approvals, inspect Problems and Changes with manual CAB voting, browse CMDB assets, and run RBAC-scoped Global Search.
- **Shared Engineering Core:** Shares `@scribble-it/types`, `@scribble-it/rbac`, `@scribble-it/api-client`, and `@scribble-it/design-tokens` directly with Web, Windows, macOS, and Linux clients.

## Known Distribution Notes

- Direct APK and AAB packages are generated and SHA-256 verified through `.github/workflows/android-mobile-ci.yml`.
- Official SCRIBBLE-IT for Android `.apk` download buttons on `https://scribbleit.njuregroup.in` activate automatically once a verified non-draft GitHub Release with SHA-256 digest is published.
- iOS native client remains **Coming Soon** on the product roadmap.
