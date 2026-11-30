import { useEffect, useState } from 'react';
import {
  ANDROID_MOBILE_CONFIG,
  type AndroidMobileReleaseConfig,
  GITHUB_REPOSITORY_URL,
  LINUX_DESKTOP_CONFIG,
  type LinuxDesktopReleaseConfig,
  MACOS_DESKTOP_CONFIG,
  type MacosDesktopReleaseConfig,
  WINDOWS_DESKTOP_CONFIG,
  type WindowsDesktopReleaseConfig,
  parseGitHubAndroidRelease,
  parseGitHubLinuxRelease,
  parseGitHubMacosRelease,
  parseGitHubWindowsRelease,
} from '../config/openSourceConfig';

export interface PlatformReleasesState {
  windows: WindowsDesktopReleaseConfig;
  macos: MacosDesktopReleaseConfig;
  linux: LinuxDesktopReleaseConfig;
  android: AndroidMobileReleaseConfig;
}

export function useReleaseMetadata(): PlatformReleasesState {
  const [windows, setWindows] = useState<WindowsDesktopReleaseConfig>(WINDOWS_DESKTOP_CONFIG);
  const [macos, setMacos] = useState<MacosDesktopReleaseConfig>(MACOS_DESKTOP_CONFIG);
  const [linux, setLinux] = useState<LinuxDesktopReleaseConfig>(LINUX_DESKTOP_CONFIG);
  const [android, setAndroid] = useState<AndroidMobileReleaseConfig>(ANDROID_MOBILE_CONFIG);

  useEffect(() => {
    const needWindows = WINDOWS_DESKTOP_CONFIG.availabilityStatus !== 'Available';
    const needMacos = MACOS_DESKTOP_CONFIG.availabilityStatus !== 'Available';
    const needLinux = LINUX_DESKTOP_CONFIG.availabilityStatus !== 'Available';
    const needAndroid = ANDROID_MOBILE_CONFIG.availabilityStatus !== 'Available';

    if (!needWindows && !needMacos && !needLinux && !needAndroid) return;

    const match = /github\.com\/([^/]+\/[^/]+?)(?:\.git|\/)?$/i.exec(GITHUB_REPOSITORY_URL);
    if (!match) return;
    const controller = new AbortController();

    const resolveDigestFromSums = async (
      sumsUrl: string,
      assetName: string
    ): Promise<string> => {
      if (!sumsUrl || !assetName) return '';
      try {
        const sumRes = await fetch(sumsUrl, { signal: controller.signal });
        if (!sumRes.ok) return '';
        const text = await sumRes.text();
        for (const line of text.split(/\r?\n/)) {
          if (line.includes(assetName)) {
            const hm = /\b([a-f0-9]{64})\b/i.exec(line);
            if (hm) return hm[1].toLowerCase();
          }
        }
      } catch {
        // Ignore network/abort errors cleanly
      }
      return '';
    };

    fetch(`https://api.github.com/repos/${match[1]}/releases?per_page=20`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    })
      .then(res => (res.ok ? res.json() : null))
      .then(async payload => {
        if (needWindows) {
          const parsedWin = parseGitHubWindowsRelease(payload, GITHUB_REPOSITORY_URL);
          if (parsedWin) {
            if (parsedWin.availabilityStatus === 'Available' && parsedWin.installerSha256) {
              setWindows(parsedWin);
            } else if (parsedWin.sha256SumsUrl && parsedWin.installerName) {
              const sha = await resolveDigestFromSums(
                parsedWin.sha256SumsUrl,
                parsedWin.installerName
              );
              if (sha) {
                setWindows({
                  ...parsedWin,
                  availabilityStatus: 'Available',
                  installerSha256: sha,
                });
              }
            }
          }
        }

        if (needMacos) {
          const parsedMac = parseGitHubMacosRelease(payload, GITHUB_REPOSITORY_URL);
          if (parsedMac) {
            let nextArmSha = parsedMac.arm64Sha256;
            let nextX64Sha = parsedMac.x64Sha256;
            if (!nextArmSha && parsedMac.arm64InstallerName && parsedMac.sha256SumsUrl) {
              nextArmSha = await resolveDigestFromSums(
                parsedMac.sha256SumsUrl,
                parsedMac.arm64InstallerName
              );
            }
            if (!nextX64Sha && parsedMac.x64InstallerName && parsedMac.sha256SumsUrl) {
              nextX64Sha = await resolveDigestFromSums(
                parsedMac.sha256SumsUrl,
                parsedMac.x64InstallerName
              );
            }
            if (nextArmSha || nextX64Sha) {
              setMacos({
                ...parsedMac,
                availabilityStatus: 'Available',
                arm64Sha256: nextArmSha,
                arm64InstallerUrl: nextArmSha ? parsedMac.arm64InstallerUrl : '',
                x64Sha256: nextX64Sha,
                x64InstallerUrl: nextX64Sha ? parsedMac.x64InstallerUrl : '',
              });
            }
          }
        }

        if (needLinux) {
          const parsedLinux = parseGitHubLinuxRelease(payload, GITHUB_REPOSITORY_URL);
          if (parsedLinux) {
            let nextDebSha = parsedLinux.debSha256;
            let nextRpmSha = parsedLinux.rpmSha256;
            let nextAppImageSha = parsedLinux.appImageSha256;
            if (!nextDebSha && parsedLinux.debInstallerName && parsedLinux.sha256SumsUrl) {
              nextDebSha = await resolveDigestFromSums(
                parsedLinux.sha256SumsUrl,
                parsedLinux.debInstallerName
              );
            }
            if (!nextRpmSha && parsedLinux.rpmInstallerName && parsedLinux.sha256SumsUrl) {
              nextRpmSha = await resolveDigestFromSums(
                parsedLinux.sha256SumsUrl,
                parsedLinux.rpmInstallerName
              );
            }
            if (
              !nextAppImageSha &&
              parsedLinux.appImageInstallerName &&
              parsedLinux.sha256SumsUrl
            ) {
              nextAppImageSha = await resolveDigestFromSums(
                parsedLinux.sha256SumsUrl,
                parsedLinux.appImageInstallerName
              );
            }
            if (nextDebSha || nextRpmSha || nextAppImageSha) {
              setLinux({
                ...parsedLinux,
                availabilityStatus: 'Available',
                debSha256: nextDebSha,
                debInstallerUrl: nextDebSha ? parsedLinux.debInstallerUrl : '',
                rpmSha256: nextRpmSha,
                rpmInstallerUrl: nextRpmSha ? parsedLinux.rpmInstallerUrl : '',
                appImageSha256: nextAppImageSha,
                appImageInstallerUrl: nextAppImageSha ? parsedLinux.appImageInstallerUrl : '',
              });
            }
          }
        }

        if (needAndroid) {
          const parsedAndroid = parseGitHubAndroidRelease(payload, GITHUB_REPOSITORY_URL);
          if (parsedAndroid) {
            let nextApkSha = parsedAndroid.apkSha256;
            if (!nextApkSha && parsedAndroid.apkName && parsedAndroid.sha256SumsUrl) {
              nextApkSha = await resolveDigestFromSums(
                parsedAndroid.sha256SumsUrl,
                parsedAndroid.apkName
              );
            }
            if (parsedAndroid.apkUrl) {
              setAndroid({
                ...parsedAndroid,
                availabilityStatus: 'Available',
                apkSha256: nextApkSha,
              });
            }
          }
        }
      })
      .catch(() => {
        // Ignore transient network errors and retain honest In Development state
      });

    return () => controller.abort();
  }, []);

  return { windows, macos, linux, android };
}
