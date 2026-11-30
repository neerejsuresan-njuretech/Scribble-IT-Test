import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  GITHUB_REPOSITORY_URL,
  type AndroidMobileReleaseConfig,
  type LinuxDesktopReleaseConfig,
  type MacosDesktopReleaseConfig,
  type WindowsDesktopReleaseConfig,
} from '../../config/openSourceConfig';
import { BRAND_ASSETS } from '../../assets/brandAssets';

export type PlatformTabId = 'all' | 'windows' | 'macos' | 'linux' | 'android' | 'web' | 'ios';

interface ReleaseDownloadCenterProps {
  windows: WindowsDesktopReleaseConfig;
  macos: MacosDesktopReleaseConfig;
  linux: LinuxDesktopReleaseConfig;
  android: AndroidMobileReleaseConfig;
  compact?: boolean;
  initialTab?: PlatformTabId;
  onLaunchWebSandbox?: () => void;
}

const PLATFORM_TABS: Array<{ id: PlatformTabId; label: string }> = [
  { id: 'all', label: 'All Platforms' },
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'linux', label: 'Linux' },
  { id: 'android', label: 'Android' },
  { id: 'web', label: 'Web & Self-Host' },
  { id: 'ios', label: 'iOS' },
];

export const ReleaseDownloadCenter: React.FC<ReleaseDownloadCenterProps> = ({
  windows,
  macos,
  linux,
  android,
  compact = false,
  initialTab = 'all',
  onLaunchWebSandbox,
}) => {
  const [selectedTab, setSelectedTab] = useState<PlatformTabId>(initialTab);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyChecksum = async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const showSection = (id: Exclude<PlatformTabId, 'all'>) =>
    selectedTab === 'all' || selectedTab === id;

  return (
    <div className="space-y-8">
      {/* Interactive Platform Selector */}
      <div
        role="tablist"
        aria-label="Platform Downloads Filter"
        className="flex items-center gap-1.5 p-1 border border-neutral-800 bg-neutral-900 rounded-lg overflow-x-auto no-scrollbar"
      >
        {PLATFORM_TABS.map(tab => {
          const active = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedTab(tab.id)}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0A84FF] text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800/70'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Platform Release Panels */}
      <div className="space-y-6">
        {/* ----------------------------------------------------------------- */}
        {/* 1. WINDOWS DESKTOP (Tauri 2 · NSIS .exe + WiX .msi)               */}
        {/* ----------------------------------------------------------------- */}
        {showSection('windows') && (
          <article
            id="windows-desktop"
            className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 text-xs text-neutral-400">
                  <img
                    src={BRAND_ASSETS.platformIcons.windows}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 rounded shrink-0"
                  />
                  <span className="font-semibold text-[#22D3EE]">Windows Desktop</span>
                  <span aria-hidden="true">·</span>
                  <span>Tauri 2 + Windows Credential Manager</span>
                </div>
                <h3 className="text-xl font-display font-bold text-neutral-100">
                  SCRIBBLE-IT for Windows ({windows.architecture})
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400">
                  {windows.minimumOs} · {windows.runtimeRequirement}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                <span
                  className={
                    windows.availabilityStatus === 'Available'
                      ? 'text-emerald-400 inline-flex items-center gap-1.5'
                      : 'text-amber-400 inline-flex items-center gap-1.5'
                  }
                >
                  {windows.availabilityStatus === 'Available' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span>
                    {windows.availabilityStatus === 'Available'
                      ? `Published · v${windows.version}`
                      : 'In Development'}
                  </span>
                </span>
              </div>
            </div>

            {windows.availabilityStatus === 'Available' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={windows.installerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Download for Windows (.exe)</span>
                      {windows.installerSizeLabel && (
                        <span className="font-mono text-xs opacity-90">
                          · {windows.installerSizeLabel}
                        </span>
                      )}
                    </a>

                    {windows.msiInstallerUrl && (
                      <a
                        href={windows.msiInstallerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                        <span>Enterprise MSI (.msi)</span>
                        {windows.msiSizeLabel && (
                          <span className="font-mono text-xs text-neutral-400">
                            · {windows.msiSizeLabel}
                          </span>
                        )}
                      </a>
                    )}
                  </div>

                  {windows.installerSha256 && (
                    <div className="p-3.5 border border-neutral-800 bg-neutral-900/50 rounded-md space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                        <span className="font-semibold text-neutral-200">
                          SHA-256 Checksum ({windows.installerName})
                        </span>
                        <button
                          type="button"
                          onClick={() => copyChecksum('win-exe', windows.installerSha256)}
                          className="inline-flex items-center gap-1 text-neutral-300 hover:text-white transition-colors"
                        >
                          {copiedKey === 'win-exe' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <code className="block text-[11px] font-mono text-neutral-300 break-all">
                        {windows.installerSha256}
                      </code>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 border border-neutral-800 bg-neutral-900/30 rounded-md p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-neutral-200">Verification &amp; Docs</div>
                  <p className="text-neutral-400">{windows.codeSigningStatus}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={windows.installGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Install Guide</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={windows.securityGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Security Spec</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {windows.releasePageUrl && (
                      <a
                        href={windows.releasePageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-neutral-300 hover:underline inline-flex items-center gap-1"
                      >
                        <span>GitHub Release</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 border border-neutral-800 bg-neutral-900/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-400">
                <span>
                  Windows installer link activates automatically when a verified non-draft GitHub
                  Release with SHA-256 digest is published.
                </span>
                <a
                  href={`${GITHUB_REPOSITORY_URL}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-200 hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Check Releases</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </article>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* 2. MACOS DESKTOP (Apple Silicon arm64 + Intel x64 .dmg)           */}
        {/* ----------------------------------------------------------------- */}
        {showSection('macos') && (
          <article
            id="macos-desktop"
            className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 text-xs text-neutral-400">
                  <img
                    src={BRAND_ASSETS.platformIcons.macos}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 rounded shrink-0"
                  />
                  <span className="font-semibold text-[#22D3EE]">macOS Desktop</span>
                  <span aria-hidden="true">·</span>
                  <span>Tauri 2 + Apple Keychain</span>
                </div>
                <h3 className="text-xl font-display font-bold text-neutral-100">
                  SCRIBBLE-IT for macOS ({macos.supportedArchitectures})
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400">
                  {macos.minimumOs} · {macos.runtimeRequirement}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                <span
                  className={
                    macos.availabilityStatus === 'Available'
                      ? 'text-emerald-400 inline-flex items-center gap-1.5'
                      : 'text-amber-400 inline-flex items-center gap-1.5'
                  }
                >
                  {macos.availabilityStatus === 'Available' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span>
                    {macos.availabilityStatus === 'Available'
                      ? `Published · v${macos.version}`
                      : 'In Development'}
                  </span>
                </span>
              </div>
            </div>

            {macos.availabilityStatus === 'Available' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {macos.arm64InstallerUrl && (
                      <a
                        href={macos.arm64InstallerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download for Mac — Apple Silicon (.dmg)</span>
                        {macos.arm64SizeLabel && (
                          <span className="font-mono text-xs opacity-90">
                            · {macos.arm64SizeLabel}
                          </span>
                        )}
                      </a>
                    )}

                    {macos.x64InstallerUrl && (
                      <a
                        href={macos.x64InstallerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                        <span>Download for Mac — Intel x86_64 (.dmg)</span>
                        {macos.x64SizeLabel && (
                          <span className="font-mono text-xs text-neutral-400">
                            · {macos.x64SizeLabel}
                          </span>
                        )}
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {macos.arm64Sha256 && (
                      <div className="p-3 border border-neutral-800 bg-neutral-900/50 rounded-md space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-neutral-400">
                          <span className="font-semibold text-neutral-200">arm64 SHA-256</span>
                          <button
                            type="button"
                            onClick={() => copyChecksum('mac-arm64', macos.arm64Sha256)}
                            className="inline-flex items-center gap-1 hover:text-white"
                          >
                            {copiedKey === 'mac-arm64' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <code className="block text-[11px] font-mono text-neutral-300 break-all">
                          {macos.arm64Sha256}
                        </code>
                      </div>
                    )}
                    {macos.x64Sha256 && (
                      <div className="p-3 border border-neutral-800 bg-neutral-900/50 rounded-md space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-neutral-400">
                          <span className="font-semibold text-neutral-200">x86_64 SHA-256</span>
                          <button
                            type="button"
                            onClick={() => copyChecksum('mac-x64', macos.x64Sha256)}
                            className="inline-flex items-center gap-1 hover:text-white"
                          >
                            {copiedKey === 'mac-x64' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <code className="block text-[11px] font-mono text-neutral-300 break-all">
                          {macos.x64Sha256}
                        </code>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 border border-neutral-800 bg-neutral-900/30 rounded-md p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-neutral-200">Signing &amp; Documentation</div>
                  <p className="text-neutral-400">{macos.codeSigningStatus}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={macos.installGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Install Guide</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={macos.securityGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Security Spec</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 border border-neutral-800 bg-neutral-900/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-400">
                <span>
                  macOS Apple Silicon and Intel DMG downloads activate once verified DMG artifacts
                  with SHA-256 digests are published to GitHub Releases.
                </span>
                <a
                  href={macos.buildGuideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-200 hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Build Guide</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </article>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* 3. LINUX DESKTOP (.deb, .rpm, .AppImage)                          */}
        {/* ----------------------------------------------------------------- */}
        {showSection('linux') && (
          <article
            id="linux-desktop"
            className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 text-xs text-neutral-400">
                  <img
                    src={BRAND_ASSETS.platformIcons.linux}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 rounded shrink-0"
                  />
                  <span className="font-semibold text-[#22D3EE]">Linux Desktop</span>
                  <span aria-hidden="true">·</span>
                  <span>Tauri 2 + GNOME/KDE Secret Service</span>
                </div>
                <h3 className="text-xl font-display font-bold text-neutral-100">
                  SCRIBBLE-IT for Linux ({linux.supportedArchitectures})
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400">
                  {linux.supportedDistributions} · {linux.runtimeRequirement}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                <span
                  className={
                    linux.availabilityStatus === 'Available'
                      ? 'text-emerald-400 inline-flex items-center gap-1.5'
                      : 'text-amber-400 inline-flex items-center gap-1.5'
                  }
                >
                  {linux.availabilityStatus === 'Available' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span>
                    {linux.availabilityStatus === 'Available'
                      ? `Published · v${linux.version}`
                      : 'In Development'}
                  </span>
                </span>
              </div>
            </div>

            {linux.availabilityStatus === 'Available' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  {linux.debInstallerUrl && (
                    <a
                      href={linux.debInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Download for Linux — Debian / Ubuntu (.deb)</span>
                      {linux.debSizeLabel && (
                        <span className="font-mono text-xs opacity-90">
                          · {linux.debSizeLabel}
                        </span>
                      )}
                    </a>
                  )}
                  {linux.rpmInstallerUrl && (
                    <a
                      href={linux.rpmInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>Fedora / RHEL (.rpm)</span>
                      {linux.rpmSizeLabel && (
                        <span className="font-mono text-xs text-neutral-400">
                          · {linux.rpmSizeLabel}
                        </span>
                      )}
                    </a>
                  )}
                  {linux.appImageInstallerUrl && (
                    <a
                      href={linux.appImageInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>Universal Linux (.AppImage)</span>
                      {linux.appImageSizeLabel && (
                        <span className="font-mono text-xs text-neutral-400">
                          · {linux.appImageSizeLabel}
                        </span>
                      )}
                    </a>
                  )}
                </div>

                {!compact && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { key: 'deb', label: 'DEB SHA-256', sha: linux.debSha256 },
                      { key: 'rpm', label: 'RPM SHA-256', sha: linux.rpmSha256 },
                      { key: 'appimage', label: 'AppImage SHA-256', sha: linux.appImageSha256 },
                    ]
                      .filter(entry => Boolean(entry.sha))
                      .map(entry => (
                        <div
                          key={entry.key}
                          className="p-3 border border-neutral-800 bg-neutral-900/50 rounded-md space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs text-neutral-400">
                            <span className="font-semibold text-neutral-200">{entry.label}</span>
                            <button
                              type="button"
                              onClick={() => copyChecksum(`linux-${entry.key}`, entry.sha)}
                              className="inline-flex items-center gap-1 hover:text-white"
                            >
                              {copiedKey === `linux-${entry.key}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <code className="block text-[11px] font-mono text-neutral-300 break-all">
                            {entry.sha}
                          </code>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 border border-neutral-800 bg-neutral-900/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-400">
                <span>
                  Linux packages (.deb, .rpm, .AppImage) activate once verified non-draft GitHub
                  Release checksums are published.
                </span>
                <a
                  href={linux.installGuideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-200 hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Linux Install Guide</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </article>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* 4. ANDROID NATIVE MOBILE (.apk + .aab · in.njuretech.scribbleit)  */}
        {/* ----------------------------------------------------------------- */}
        {showSection('android') && (
          <article
            id="android-mobile"
            className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 text-xs text-neutral-400">
                  <img
                    src={BRAND_ASSETS.platformIcons.android}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 rounded shrink-0"
                  />
                  <span className="font-semibold text-[#22D3EE]">Android Native Application</span>
                  <span aria-hidden="true">·</span>
                  <span>React Native + Expo + Encrypted SecureStore</span>
                </div>
                <h3 className="text-xl font-display font-bold text-neutral-100">
                  SCRIBBLE-IT for Android ({android.applicationId})
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400">
                  {android.minimumOs} · ABIs: {android.supportedAbis}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                <span
                  className={
                    android.availabilityStatus === 'Available'
                      ? 'text-emerald-400 inline-flex items-center gap-1.5'
                      : 'text-amber-400 inline-flex items-center gap-1.5'
                  }
                >
                  {android.availabilityStatus === 'Available' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span>
                    {android.availabilityStatus === 'Available'
                      ? `Published · v${android.version}`
                      : 'In Development · CI Build Ready'}
                  </span>
                </span>
              </div>
            </div>

            {android.availabilityStatus === 'Available' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={android.apkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Download for Android (.apk)</span>
                      {android.apkSizeLabel && (
                        <span className="font-mono text-xs opacity-90">
                          · {android.apkSizeLabel}
                        </span>
                      )}
                    </a>
                    {android.aabUrl && (
                      <a
                        href={android.aabUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                        <span>Play App Bundle (.aab)</span>
                        {android.aabSizeLabel && (
                          <span className="font-mono text-xs text-neutral-400">
                            · {android.aabSizeLabel}
                          </span>
                        )}
                      </a>
                    )}
                  </div>

                  {android.apkSha256 ? (
                    <div className="p-3.5 border border-neutral-800 bg-neutral-900/50 rounded-md space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span className="font-semibold text-neutral-200">
                          APK SHA-256 ({android.apkName})
                        </span>
                        <button
                          type="button"
                          onClick={() => copyChecksum('android-apk', android.apkSha256)}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          {copiedKey === 'android-apk' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <code className="block text-[11px] font-mono text-neutral-300 break-all">
                        {android.apkSha256}
                      </code>
                    </div>
                  ) : (
                    android.sha256SumsUrl && (
                      <div className="p-3.5 border border-neutral-800 bg-neutral-900/50 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-neutral-300 font-medium">
                          Verify APK checksum in published release manifest
                        </span>
                        <a
                          href={android.sha256SumsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#22D3EE] hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <span>SHA256SUMS-android.txt</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )
                  )}
                </div>

                <div className="lg:col-span-5 border border-neutral-800 bg-neutral-900/30 rounded-md p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-neutral-200">Mobile Security &amp; Guides</div>
                  <p className="text-neutral-400">{android.codeSigningStatus}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={android.installGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Android Install Guide</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={android.securityGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Android Security</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {android.sha256SumsUrl && (
                      <a
                        href={android.sha256SumsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-neutral-300 hover:underline inline-flex items-center gap-1"
                      >
                        <span>SHA-256 Sums</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {android.releasePageUrl && (
                      <a
                        href={android.releasePageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-neutral-300 hover:underline inline-flex items-center gap-1"
                      >
                        <span>GitHub Release</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 border border-neutral-800 bg-neutral-900/40 rounded-md text-xs text-neutral-400">
                <div className="lg:col-span-8 space-y-1.5">
                  <div className="font-semibold text-neutral-200">
                    Native Android Source Implemented at <code className="text-[#22D3EE]">/mobile/android</code>
                  </div>
                  <p>
                    Built with Expo, React Native, native bottom-tab navigation, hardware-backed
                    SecureStore token encryption, and shared <code>@scribble-it/*</code> API &amp;
                    RBAC packages. Direct <code>.apk</code> downloads activate once GitHub Actions
                    publishes a verified non-draft Android release with SHA-256 digest.
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-3">
                  <Link
                    to="/docs/android"
                    className="text-[#22D3EE] hover:underline font-semibold"
                  >
                    Read Mobile Build Guide
                  </Link>
                  <a
                    href={`${GITHUB_REPOSITORY_URL}/releases`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-200 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>Check Releases</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={`${GITHUB_REPOSITORY_URL}/tree/main/mobile/android`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-300 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </article>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* 5. WEB APP & SELF-HOSTED DOCKER STACK                             */}
        {/* ----------------------------------------------------------------- */}
        {showSection('web') && (
          <article className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2.5 text-xs text-neutral-400">
                <img
                  src={BRAND_ASSETS.platformIcons.web}
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 rounded shrink-0"
                />
                <span className="font-semibold text-emerald-400">Web &amp; Self-Hosted Stack</span>
                <span aria-hidden="true">·</span>
                <span>React 19 + FastAPI + PostgreSQL 16 + Redis 7</span>
              </div>
              <h3 className="text-lg font-display font-bold text-neutral-100">
                Run Immediately in Browser or Deploy via Docker Compose
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400">
                Access all 4 portals immediately online or self-host the complete API, workers, and
                PostgreSQL RLS database with full AGPL-3.0 transparency.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {onLaunchWebSandbox && (
                <button
                  type="button"
                  onClick={onLaunchWebSandbox}
                  className="px-4 py-2.5 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors"
                >
                  Open Live Web Workspace
                </button>
              )}
              <Link
                to="/docs/deployment"
                className="px-4 py-2.5 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs sm:text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4 text-[#22D3EE]" />
                <span>Self-Hosting Guide</span>
              </Link>
            </div>
          </article>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* 6. iOS (HONEST COMING SOON)                                       */}
        {/* ----------------------------------------------------------------- */}
        {showSection('ios') && (
          <article className="border border-neutral-800/80 bg-neutral-950/70 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-sky-400 font-semibold">
                <Smartphone className="w-4 h-4" />
                <span>SCRIBBLE-IT for iOS · Coming Soon</span>
              </div>
              <p className="text-xs text-neutral-400 max-w-2xl">
                iOS native client development will follow verified Android release completion and
                Apple Distribution configuration under our Section 7 App Store Exception.
              </p>
            </div>
            <span className="text-xs font-mono text-sky-400 shrink-0">Planned Roadmap</span>
          </article>
        )}
      </div>
    </div>
  );
};
