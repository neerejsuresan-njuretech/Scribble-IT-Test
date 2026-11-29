import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Terminal } from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useReleaseMetadata } from '../../hooks/useReleaseMetadata';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';
import { ReleaseDownloadCenter } from '../../components/public/ReleaseDownloadCenter';

export const DownloadsPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAsTestAccount } = useITSM();
  const { windows, macos, linux, android } = useReleaseMetadata();

  useDocumentTitle({
    title: 'Download SCRIBBLE-IT — Windows, macOS, Linux, Android & Self-Hosted',
    description:
      'Download SHA-256 verified SCRIBBLE-IT releases for Windows (.exe/.msi), macOS (Apple Silicon & Intel .dmg), Linux (.deb/.rpm/.AppImage), and Android (.apk).',
    canonicalHash: '/downloads',
  });

  const handleLaunchWeb = () => {
    loginAsTestAccount('super_admin');
    navigate('/watchtower');
  };

  return (
    <PublicSiteLayout>
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-semibold text-[#22D3EE]">Unified Release Center</div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-neutral-100">
              Download SCRIBBLE-IT Across Desktop, Mobile &amp; Cloud
            </h1>
            <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
              Every installer link activates strictly after non-draft GitHub Release verification
              and SHA-256 checksum matching. No wrapper scripts or broken links.
            </p>
          </div>

          <ReleaseDownloadCenter
            windows={windows}
            macos={macos}
            linux={linux}
            android={android}
            onLaunchWebSandbox={handleLaunchWeb}
          />
        </div>
      </section>

      {/* OS Compatibility & Checksum Verification Instructions */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                <Terminal className="w-4 h-4" />
                <span>Integrity &amp; Checksum Verification</span>
              </div>
              <h2 className="text-xl font-display font-bold text-neutral-100">
                Verify Binary SHA-256 Before Installation
              </h2>
              <div className="space-y-3 text-xs font-mono text-neutral-300">
                <div className="p-3 border border-neutral-800 bg-neutral-900/60 rounded">
                  <div className="text-neutral-400 mb-1"># Windows (PowerShell)</div>
                  <code>Get-FileHash .\SCRIBBLE-IT_*_x64-setup.exe -Algorithm SHA256</code>
                </div>
                <div className="p-3 border border-neutral-800 bg-neutral-900/60 rounded">
                  <div className="text-neutral-400 mb-1"># macOS (Terminal)</div>
                  <code>shasum -a 256 ~/Downloads/SCRIBBLE-IT_*.dmg</code>
                </div>
                <div className="p-3 border border-neutral-800 bg-neutral-900/60 rounded">
                  <div className="text-neutral-400 mb-1"># Linux (DEB / RPM / AppImage)</div>
                  <code>sha256sum ~/Downloads/SCRIBBLE-IT*</code>
                </div>
                <div className="p-3 border border-neutral-800 bg-neutral-900/60 rounded">
                  <div className="text-neutral-400 mb-1"># Android APK</div>
                  <code>sha256sum SCRIBBLE-IT_*.apk</code>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Platform Matrix &amp; Signing Transparency</span>
              </div>
              <div className="space-y-3 text-xs text-neutral-400 leading-relaxed">
                <p>
                  <strong className="text-neutral-200">Native Vault Storage:</strong> Windows uses
                  Windows Credential Manager, macOS uses Apple Keychain, Linux uses Freedesktop
                  Secret Service, and Android uses hardware-backed{' '}
                  <code>expo-secure-store</code>.
                </p>
                <p>
                  <strong className="text-neutral-200">Code Signing Disclosure:</strong> Desktop
                  artifacts report exact unsigned/self-signed status transparently alongside raw
                  SHA-256 digests so IT security teams can inspect hashes prior to enterprise rollout.
                </p>
                <p>
                  <strong className="text-neutral-200">Application Identifier:</strong> All
                  SCRIBBLE-IT desktop &amp; mobile clients share the canonical application ID{' '}
                  <code>in.njuretech.scribbleit</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
