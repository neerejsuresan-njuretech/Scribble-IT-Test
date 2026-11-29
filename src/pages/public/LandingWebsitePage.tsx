import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Heart,
  Laptop,
  Layers,
  Lock,
  Monitor,
  Rocket,
  Scale,
  Server,
  Shield,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Workflow,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  GITHUB_REPOSITORY_URL,
  NJURE_SUPPORT_PAYMENT_URL,
  PROJECT_IDENTITY,
} from '../../config/openSourceConfig';
import { MODULE_DEEP_DIVES, WEBSITE_FAQ, WEBSITE_ROADMAP } from '../../data/publicSiteContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useReleaseMetadata } from '../../hooks/useReleaseMetadata';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';
import { ProductPreviewShowcase } from '../../components/public/ProductPreviewShowcase';
import { ArchitectureDiagram } from '../../components/public/ArchitectureDiagram';
import heroOpsImg from '../../assets/images/hero_scribbleit_ops_1795074484892.jpg';

const PLATFORM_PILLARS = [
  {
    icon: Workflow,
    title: 'ITSM & Delivery',
    summary:
      'Incidents, Service Requests, Multi-Stage Approvals, Problems, Known Errors, and Change Advisory Board (CAB) governance.',
    link: '/features/incidents',
  },
  {
    icon: Server,
    title: 'CMDB & Asset Registry',
    summary:
      'Hardware lifecycle, dependency topology, consumable inventory, software licenses, contracts, and SSL/domain registers.',
    link: '/features/cmdb',
  },
  {
    icon: Shield,
    title: 'Centralized IAM & Trust',
    summary:
      'Four strict portals powered by Argon2id hashing, rotating JWT refresh sessions, RBAC scopes, and enrolled device binding.',
    link: '/features/iam',
  },
  {
    icon: Bot,
    title: 'Advisory AI & Security',
    summary:
      'PostgreSQL 16 Row-Level Security, append-only audit logs, HMAC webhooks, and strictly advisory backend Gemini workflows.',
    link: '/features/ai-advisory',
  },
];

const AUDIENCE_SEGMENTS = [
  {
    icon: Rocket,
    title: 'Startups & Growing Teams',
    detail:
      'Adopt structured incident, request, and asset management on day one without per-seat licensing lock-in.',
  },
  {
    icon: Building2,
    title: 'Enterprises & Multi-Org IT',
    detail:
      'Enforce database-layer PostgreSQL Row-Level Security across subsidiaries with human CAB governance and audit trails.',
  },
  {
    icon: GraduationCap,
    title: 'Educational Institutions',
    detail:
      'Equip campus IT support teams and labs with self-hosted service catalogs, asset inventories, and portal separation.',
  },
  {
    icon: Briefcase,
    title: 'IT Operations & MSPs',
    detail:
      'Manage infrastructure across Windows, macOS, Linux desktop workstations, Android mobile field units, and web consoles.',
  },
];

function getStatusColorClass(status: string): string {
  switch (status) {
    case 'Available':
    case 'Completed':
      return 'text-emerald-400';
    case 'In Development':
    case 'In Progress':
      return 'text-amber-400';
    case 'Coming Soon':
      return 'text-sky-400';
    default:
      return 'text-neutral-400';
  }
}

export const LandingWebsitePage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAsTestAccount } = useITSM();
  const [heroImageBroken, setHeroImageBroken] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const {
    windows: desktopRelease,
    macos: macosRelease,
    linux: linuxRelease,
    android: androidRelease,
  } = useReleaseMetadata();

  useDocumentTitle({
    title: 'SCRIBBLE-IT — Enterprise IT Management. Open to Everyone.',
    description:
      'Free and open-source enterprise ITSM, CMDB, and IAM platform built by Njure Tech (formally Njure Group) for Web, Windows, macOS, Linux, and Android.',
    canonicalHash: '',
  });

  const handleLaunchDemo = (
    portalType: 'super_admin' | 'employee' | 'iam' | 'end_user' = 'super_admin',
    destination = '/watchtower'
  ) => {
    loginAsTestAccount(portalType);
    navigate(destination);
  };

  return (
    <PublicSiteLayout>
      {/* =================================================================== */}
      {/* 1. EXECUTIVE HERO SECTION                                           */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="text-xs sm:text-sm font-medium text-[#22D3EE]">
                {PROJECT_IDENTITY.organizationFull} · Open-Source Enterprise ITSM
              </div>

              <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-neutral-100 leading-[1.08]">
                {PROJECT_IDENTITY.tagline}
              </h1>

              <p className="text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl">
                SCRIBBLE-IT unifies IT Service Management, CMDB dependency mapping, Centralized IAM,
                human-governed CAB workflows, and advisory AI across{' '}
                <strong className="text-neutral-200">
                  Web, Windows, macOS, Linux, and Native Android
                </strong>{' '}
                under AGPL-3.0 open-source transparency.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleLaunchDemo('super_admin', '/watchtower')}
                  className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  <span>Launch Interactive Sandbox</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <Link
                  to="/downloads"
                  className="px-5 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <span>Download SCRIBBLE-IT</span>
                </Link>

                <Link
                  to="/docs"
                  className="px-4 py-3 min-h-[44px] border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-300 hover:text-neutral-100 text-sm font-medium rounded-md transition-colors inline-flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span>Documentation</span>
                </Link>
              </div>

              {/* Verified Direct Platform Quick Links (strictly gated on Verified Releases) */}
              {(desktopRelease.availabilityStatus === 'Available' ||
                macosRelease.availabilityStatus === 'Available' ||
                linuxRelease.availabilityStatus === 'Available' ||
                androidRelease.availabilityStatus === 'Available') && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                  {desktopRelease.availabilityStatus === 'Available' && (
                    <a
                      href={desktopRelease.installerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 border border-[#0A84FF]/40 bg-[#0B1F3B]/40 hover:bg-[#0B1F3B]/70 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>Windows (.exe)</span>
                    </a>
                  )}
                  {macosRelease.availabilityStatus === 'Available' &&
                    (macosRelease.arm64InstallerUrl || macosRelease.x64InstallerUrl) && (
                      <a
                        href={macosRelease.arm64InstallerUrl || macosRelease.x64InstallerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium"
                      >
                        <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Download for macOS (.dmg)</span>
                      </a>
                    )}
                  {linuxRelease.availabilityStatus === 'Available' &&
                    (linuxRelease.debInstallerUrl ||
                      linuxRelease.rpmInstallerUrl ||
                      linuxRelease.appImageInstallerUrl) && (
                      <a
                        href={
                          linuxRelease.debInstallerUrl ||
                          linuxRelease.rpmInstallerUrl ||
                          linuxRelease.appImageInstallerUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium"
                      >
                        <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Download for Linux</span>
                      </a>
                    )}
                  {androidRelease.availabilityStatus === 'Available' && androidRelease.apkUrl && (
                    <a
                      href={androidRelease.apkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>Android (.apk)</span>
                    </a>
                  )}
                </div>
              )}

              {/* Concise Technical Facts */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-400">
                <span>100% Free &amp; AGPL-3.0 Open Source</span>
                <span aria-hidden="true">·</span>
                <span>PostgreSQL 16 RLS Tenant Isolation</span>
                <span aria-hidden="true">·</span>
                <span>Shared TypeScript Core Across Desktop &amp; Mobile</span>
              </div>
            </div>

            {/* Hero Right Column: Operational Preview Frame & Portal Quick Entry */}
            <div className="lg:col-span-5">
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg overflow-hidden shadow-xl">
                <div className="px-4 py-2.5 border-b border-neutral-800 bg-[#0B1F3B]/50 flex items-center justify-between text-xs text-neutral-300">
                  <span className="font-mono">scribbleit.njuregroup.in</span>
                  <span className="text-[#22D3EE] font-semibold">4 Role Portals</span>
                </div>

                <div className="aspect-[16/10] bg-neutral-900 relative overflow-hidden border-b border-neutral-800">
                  {!heroImageBroken ? (
                    <img
                      src={heroOpsImg}
                      alt="SCRIBBLE-IT enterprise IT operations workstation preview"
                      onError={() => setHeroImageBroken(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-neutral-500">
                      SCRIBBLE-IT Enterprise Workspace
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4">
                    <div className="text-xs text-neutral-200 font-semibold">
                      Watchtower Command · Incidents · CMDB · IAM · Android Mobile
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <div className="text-xs font-semibold text-neutral-300">
                    Launch Interactive Sandbox Portal
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { portal: 'super_admin' as const, label: 'Super Admin', route: '/watchtower' },
                      { portal: 'employee' as const, label: 'Operations Staff', route: '/incidents' },
                      { portal: 'iam' as const, label: 'IAM Officer', route: '/iam' },
                      { portal: 'end_user' as const, label: 'End-User Portal', route: '/portal' },
                    ].map(entry => (
                      <button
                        key={entry.portal}
                        type="button"
                        onClick={() => handleLaunchDemo(entry.portal, entry.route)}
                        className="px-3 py-2 min-h-[40px] border border-neutral-800 bg-neutral-900/70 hover:bg-neutral-800 hover:border-[#0A84FF]/60 text-left text-xs font-medium text-neutral-200 rounded-md transition-colors flex items-center justify-between"
                      >
                        <span>{entry.label}</span>
                        <ArrowRight className="w-3 h-3 text-[#22D3EE]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. FOUR CORE PLATFORM PILLARS                                       */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Unified Enterprise Architecture
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                Built for Real IT Operations Without Licensing Barriers
              </h2>
            </div>
            <Link
              to="/features"
              className="text-sm font-semibold text-[#0A84FF] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Explore all {MODULE_DEEP_DIVES.length} feature deep-dives</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLATFORM_PILLARS.map(pillar => {
              const Icon = pillar.icon;
              return (
                <Link
                  key={pillar.title}
                  to={pillar.link}
                  className="border border-neutral-800 bg-neutral-950 hover:border-[#0A84FF]/60 rounded-lg p-5 space-y-3 transition-colors block"
                >
                  <Icon className="w-5 h-5 text-[#0A84FF]" />
                  <h3 className="text-base font-display font-bold text-neutral-100">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {pillar.summary}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. INTERACTIVE PRODUCT SHOWCASE                                     */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#22D3EE]">Interactive Product Tour</div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
              Inspect Live Workspace Modules Before You Deploy
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Every module enforces backend-verified permissions and multi-tenant data isolation
              across web, desktop, and Android mobile apps.
            </p>
          </div>

          <ProductPreviewShowcase onLaunchModule={handleLaunchDemo} />
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. CROSS-PLATFORM CLIENTS & UNIFIED DOWNLOADS MATRIX                */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Cross-Platform Distribution
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                Desktop, Mobile &amp; Self-Hosted Releases
              </h2>
              <p className="text-sm text-neutral-400">
                Download SHA-256 verified native packages from GitHub Releases or visit the full
                Download Center for checksum guides.
              </p>
            </div>
            <Link
              to="/downloads"
              className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs sm:text-sm font-semibold rounded-md inline-flex items-center gap-2 shrink-0"
            >
              <span>Open Download Center</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Web Card */}
            <div className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-200">
                    <Globe className="w-4 h-4 text-emerald-400" />
                    Web Application
                  </span>
                  <span className="text-emerald-400 font-semibold">Available</span>
                </div>
                <p className="text-xs text-neutral-400">
                  React 19 SPA with static GitHub Pages support and Docker Compose self-hosting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchDemo('super_admin', '/watchtower')}
                className="text-xs font-semibold text-[#0A84FF] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Web Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Windows Card */}
            <div
              id="windows-desktop"
              className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-200">
                    <Monitor className="w-4 h-4 text-[#0A84FF]" />
                    Windows (.exe / .msi)
                  </span>
                  <span className={getStatusColorClass(desktopRelease.availabilityStatus)}>
                    {desktopRelease.availabilityStatus}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Windows 10/11 x64 native Tauri 2 build with Windows Credential Manager storage.
                </p>
              </div>
              {desktopRelease.availabilityStatus === 'Available' ? (
                <a
                  href={desktopRelease.installerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download for Windows (.exe)</span>
                </a>
              ) : (
                <Link to="/downloads" className="text-xs font-semibold text-neutral-300 hover:underline">
                  View Windows release details
                </Link>
              )}
            </div>

            {/* macOS Card */}
            <div
              id="macos-desktop"
              className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-200">
                    <Laptop className="w-4 h-4 text-[#0A84FF]" />
                    macOS (.dmg)
                  </span>
                  <span className={getStatusColorClass(macosRelease.availabilityStatus)}>
                    {macosRelease.availabilityStatus}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Native Apple Silicon &amp; Intel .dmg builds secured via Apple Keychain.
                </p>
              </div>
              {macosRelease.availabilityStatus === 'Available' ? (
                <div className="flex flex-col gap-1.5 text-xs font-semibold">
                  {macosRelease.arm64InstallerUrl && (
                    <a
                      href={macosRelease.arm64InstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download for Mac — Apple Silicon (.dmg)</span>
                    </a>
                  )}
                  {macosRelease.x64InstallerUrl && (
                    <a
                      href={macosRelease.x64InstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-neutral-200 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download for Mac — Intel x86_64 (.dmg)</span>
                    </a>
                  )}
                </div>
              ) : (
                <Link to="/downloads" className="text-xs font-semibold text-neutral-300 hover:underline">
                  View macOS release status
                </Link>
              )}
            </div>

            {/* Linux Card */}
            <div
              id="linux-desktop"
              className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-200">
                    <Server className="w-4 h-4 text-[#0A84FF]" />
                    Linux (.deb / .rpm / .AppImage)
                  </span>
                  <span className={getStatusColorClass(linuxRelease.availabilityStatus)}>
                    {linuxRelease.availabilityStatus}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Ubuntu, Debian, Fedora, RHEL &amp; AppImage builds using GNOME/KDE Secret Service.
                </p>
              </div>
              {linuxRelease.availabilityStatus === 'Available' ? (
                <div className="flex flex-col gap-1 text-xs font-semibold">
                  {linuxRelease.debInstallerUrl && (
                    <a
                      href={linuxRelease.debInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Debian / Ubuntu (.deb)</span>
                    </a>
                  )}
                  {linuxRelease.rpmInstallerUrl && (
                    <a
                      href={linuxRelease.rpmInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-neutral-200 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Fedora / RHEL (.rpm)</span>
                    </a>
                  )}
                  {linuxRelease.appImageInstallerUrl && (
                    <a
                      href={linuxRelease.appImageInstallerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-neutral-200 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Universal Linux (.AppImage)</span>
                    </a>
                  )}
                </div>
              ) : (
                <Link to="/downloads" className="text-xs font-semibold text-neutral-300 hover:underline">
                  View Linux packages
                </Link>
              )}
            </div>

            {/* Android Card */}
            <div
              id="android-mobile"
              className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-200">
                    <Smartphone className="w-4 h-4 text-[#22D3EE]" />
                    Android Mobile (.apk)
                  </span>
                  <span className={getStatusColorClass(androidRelease.availabilityStatus)}>
                    {androidRelease.availabilityStatus}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Native React Native + Expo app ({androidRelease.applicationId}) with SecureStore
                  encryption.
                </p>
              </div>
              {androidRelease.availabilityStatus === 'Available' ? (
                <a
                  href={androidRelease.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Android APK</span>
                </a>
              ) : (
                <Link to="/downloads" className="text-xs font-semibold text-[#22D3EE] hover:underline">
                  Inspect Android CI &amp; build guide
                </Link>
              )}
            </div>

            {/* iOS Card */}
            <div className="border border-neutral-800/80 bg-neutral-950/70 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-300">
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    iOS Client
                  </span>
                  <span className="text-sky-400 font-semibold">Coming Soon</span>
                </div>
                <p className="text-xs text-neutral-400">
                  Native iOS companion queued after verified Android APK &amp; Google Play Store
                  readiness.
                </p>
              </div>
              <Link to="/docs/android" className="text-xs font-medium text-neutral-400 hover:underline">
                View mobile roadmap
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. SYSTEM ARCHITECTURE & ENTERPRISE TRUST                           */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#22D3EE]">
              Security &amp; Multi-Tenant Design
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
              PostgreSQL RLS Isolation &amp; Advisory-Only AI Boundaries
            </h2>
          </div>

          <ArchitectureDiagram />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
            {AUDIENCE_SEGMENTS.map(seg => {
              const Icon = seg.icon;
              return (
                <div
                  key={seg.title}
                  className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 space-y-2.5"
                >
                  <Icon className="w-4 h-4 text-[#22D3EE]" />
                  <h3 className="text-sm font-bold text-neutral-100">{seg.title}</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">{seg.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. ROADMAP SNAPSHOT & OPEN-SOURCE SUSTAINABILITY                    */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-semibold text-[#22D3EE]">Engineering Roadmap</div>
              <h2 className="text-2xl font-display font-bold text-neutral-100">
                Platform Delivery Milestones
              </h2>
              <div className="divide-y divide-neutral-800 border border-neutral-800 bg-neutral-950 rounded-lg">
                {WEBSITE_ROADMAP.map(item => (
                  <div
                    key={item.phase}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-neutral-200">
                        <span className="font-mono text-neutral-500 mr-2">{item.phase}</span>
                        {item.title}
                      </div>
                      <p className="text-xs text-neutral-400">{item.summary}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${getStatusColorClass(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#22D3EE] text-xs font-semibold">
                  <Scale className="w-4 h-4" />
                  <span>AGPL-3.0 + Section 7 Exception</span>
                </div>
                <h3 className="text-lg font-display font-bold text-neutral-100">
                  Open-Source Freedom &amp; Voluntary Support
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  SCRIBBLE-IT is developed by {PROJECT_IDENTITY.founderName} at{' '}
                  {PROJECT_IDENTITY.organizationFull}. All enterprise features ship completely free
                  under AGPL-3.0-only with zero proprietary lock-ins.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to="/open-source"
                    className="px-4 py-2.5 min-h-[40px] bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Governance &amp; License</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href={NJURE_SUPPORT_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Support Njure Tech</span>
                  </a>
                  <a
                    href={GITHUB_REPOSITORY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 min-h-[40px] border border-neutral-800 text-neutral-300 hover:text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* FAQ Accordion */}
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg divide-y divide-neutral-800">
                <div className="px-5 py-3.5 text-sm font-display font-bold text-neutral-100">
                  Frequently Asked Questions
                </div>
                {WEBSITE_FAQ.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.question}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-neutral-200 hover:bg-neutral-900/50 transition-colors"
                      >
                        <span>{faq.question}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-xs text-neutral-400 leading-relaxed">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. CLOSING STATEMENT                                                */}
      {/* =================================================================== */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-base font-display font-bold text-neutral-100">
              {PROJECT_IDENTITY.finalBrandStatement}
            </div>
            <div className="text-xs text-neutral-400">
              {PROJECT_IDENTITY.organizationFull} · {PROJECT_IDENTITY.founderAttribution}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="px-4 py-2.5 min-h-[40px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs font-semibold rounded-md"
            >
              Portal Sign In
            </Link>
            <Link
              to="/downloads"
              className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md"
            >
              Get Installers
            </Link>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
