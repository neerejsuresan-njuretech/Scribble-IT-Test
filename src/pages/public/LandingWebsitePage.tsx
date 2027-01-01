import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Heart,
  Rocket,
  Scale,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { useITSM } from '../../context/ITSMContext';
import {
  GITHUB_REPOSITORY_URL,
  NJURE_SUPPORT_PAYMENT_URL,
  PROJECT_IDENTITY,
} from '../../config/openSourceConfig';
import {
  MODULE_DEEP_DIVES,
  ORIGIN_HOW_TIMELINE,
  ORIGIN_WHY_PILLARS,
  PORTAL_PAGE_DIRECTORY,
  WEBSITE_FAQ,
  WEBSITE_ROADMAP,
} from '../../data/publicSiteContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useReleaseMetadata } from '../../hooks/useReleaseMetadata';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';
import { ProductPreviewShowcase } from '../../components/public/ProductPreviewShowcase';
import { ArchitectureDiagram } from '../../components/public/ArchitectureDiagram';

const CAPABILITY_BENTO = [
  {
    index: '01.',
    spanClass: 'lg:col-span-2',
    title: 'ITSM Delivery & Change Advisory Governance',
    summary:
      'Incidents, Service Requests with multi-stage approvals, Problems & Known Errors, live P1–P4 SLA countdowns, and human-voted Change Advisory Boards.',
    meta: '31 Integrated Modules · Server-Verified Transitions',
    to: '/features/incidents',
  },
  {
    index: '02.',
    spanClass: 'lg:col-span-1',
    title: 'CMDB & Hardware Lifecycle',
    summary:
      'Configuration item dependency maps, software seat tracking, low-stock consumables, contracts, and SSL registers.',
    meta: 'Assets · Licenses · Topology',
    to: '/features/cmdb',
  },
  {
    index: '03.',
    spanClass: 'lg:col-span-1',
    title: 'Centralized IAM & Device Trust',
    summary:
      'Four separated portals backed by Argon2id hashing, rotating JWT refresh sessions, RBAC scopes, and single-use device binding.',
    meta: 'Super Admin · IAM · Ops · End User',
    to: '/features/iam',
  },
  {
    index: '04.',
    spanClass: 'lg:col-span-2',
    title: 'PostgreSQL 16 Row-Level Security & Advisory AI',
    summary:
      'Non-superuser SQL tenant isolation pairs with append-only audit logs and backend-proxied Gemini triage—strictly advisory with mandatory human approval.',
    meta: 'PostgreSQL RLS · Immutable Ledger · Zero Autonomous Votes',
    to: '/features/ai-advisory',
  },
  {
    index: '05.',
    spanClass: 'lg:col-span-1',
    title: 'Native Windows, macOS & Linux Apps',
    summary:
      'Tauri 2 installers wired cleanly to Windows Credential Manager, Apple Keychain, Freedesktop Secret Service, and deep links.',
    meta: 'x64 · arm64 · .exe / .dmg / .deb / .rpm',
    to: '/downloads',
  },
  {
    index: '06.',
    spanClass: 'lg:col-span-2',
    title: 'Native Android Field Console (Expo + SecureStore)',
    summary:
      'True React Native components for live incident triage, catalog intake, offline sync queues, and Android Keystore encrypted sessions.',
    meta: 'Package in.njuretech.scribbleit · APK & Play App Bundle Ready',
    to: '/docs/android',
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
      'Operate across Windows, macOS, Linux desktop workstations, Android mobile field units, and browser consoles.',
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
  const { loginAsTestAccount, theme } = useITSM();
  const [heroImageBroken, setHeroImageBroken] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const {
    windows: desktopRelease,
    macos: macosRelease,
    linux: linuxRelease,
    android: androidRelease,
  } = useReleaseMetadata();

  useDocumentTitle({
    title: 'SCRIBBLE-IT — Free Open-Source ITSM & Service Desk Software',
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
      {/* 1. EXECUTIVE HERO WITH OFFICIAL SCRIBBLE-IT BRAND ASSETS            */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <img
                    src={
                      theme === 'dark'
                        ? BRAND_ASSETS.logoHorizontalLightTextSvg
                        : BRAND_ASSETS.logoHorizontalDarkTextSvg
                    }
                    alt="SCRIBBLE-IT official wordmark"
                    className="h-8 w-auto object-contain"
                  />
                  <span aria-hidden="true" className="text-neutral-600">
                    ·
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-[#22D3EE]">
                    {PROJECT_IDENTITY.organizationFull}
                  </span>
                </div>

                <h1
                  className="font-display font-bold tracking-tight text-neutral-100 leading-[1.06]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  {PROJECT_IDENTITY.tagline}
                </h1>

                <p className="text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl">
                  SCRIBBLE-IT unifies IT Service Management, CMDB dependency mapping, Centralized
                  IAM, human-governed CAB workflows, and advisory AI across{' '}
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
                    className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
                  >
                    <span>Launch Interactive Sandbox</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>

                  <Link
                    to="/story"
                    className="px-5 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <span>Why &amp; How We Started</span>
                    <ArrowRight className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  </Link>

                  <Link
                    to="/downloads"
                    className="px-4 py-3 min-h-[44px] border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-300 hover:text-neutral-100 text-sm font-medium rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                    <span>Installers</span>
                  </Link>

                  <Link
                    to="/docs"
                    className="px-4 py-3 min-h-[44px] border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-300 hover:text-neutral-100 text-sm font-medium rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-4 h-4 text-neutral-400 shrink-0" />
                    <span>Docs</span>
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
                        className="px-3 py-1.5 border border-[#0A84FF]/40 bg-neutral-900 dark:bg-[#0B1F3B]/40 hover:bg-neutral-800 dark:hover:bg-[#0B1F3B]/70 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Download for Windows (.exe)</span>
                      </a>
                    )}
                    {macosRelease.availabilityStatus === 'Available' &&
                      (macosRelease.arm64InstallerUrl || macosRelease.x64InstallerUrl) && (
                        <a
                          href={macosRelease.arm64InstallerUrl || macosRelease.x64InstallerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0"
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
                          className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0"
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
                        className="px-3 py-1.5 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Android (.apk)</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Clean Unboxed Technical Metadata Strip */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-400">
                <span>100% Free &amp; AGPL-3.0 Open Source</span>
                <span aria-hidden="true">·</span>
                <span>PostgreSQL 16 RLS Tenant Isolation</span>
                <span aria-hidden="true">·</span>
                <span>5 Native &amp; Web Platforms</span>
              </div>
            </div>

            {/* Hero Right Column: Visual Workstation Frame & Portal Quick Entry */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg overflow-hidden shadow-xl flex-1 flex flex-col justify-between">
                <div>
                  <div className="px-4 py-2.5 border-b border-neutral-800 bg-neutral-900/70 flex items-center justify-between text-xs text-neutral-300">
                    <div className="flex items-center gap-2">
                      <img
                        src={BRAND_ASSETS.appIconSvg}
                        alt=""
                        aria-hidden="true"
                        className="w-4 h-4 rounded-sm shrink-0"
                      />
                      <span className="font-mono">scribbleit.njuregroup.in</span>
                    </div>
                    <span className="text-[#22D3EE] font-semibold">4 Role Portals</span>
                  </div>

                  <div className="aspect-[16/10] bg-neutral-900 relative overflow-hidden border-b border-neutral-800">
                    {!heroImageBroken ? (
                      <img
                        src={BRAND_ASSETS.photos.heroOpsImg}
                        alt="SCRIBBLE-IT enterprise IT operations workstation preview"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImageBroken(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-slate-200 bg-[#0B1F3B]">
                        <img
                          src={BRAND_ASSETS.appIconSvg}
                          alt="SCRIBBLE-IT"
                          className="w-10 h-10 rounded-lg"
                        />
                        <span>SCRIBBLE-IT Enterprise Workspace</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4">
                      <div className="text-xs text-slate-100 font-semibold">
                        Watchtower Command · Incidents · CMDB · IAM · Android Mobile
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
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
                        <span className="truncate">{entry.label}</span>
                        <ArrowRight className="w-3 h-3 text-[#22D3EE] shrink-0" />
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
      {/* 2. ORIGIN & EVOLUTION (WHY WE STARTED & HOW WE STARTED)             */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Why We Started &amp; How We Built It
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                Built From Real Operational Frustration Inside Njure Group
              </h2>
              <p className="text-sm text-neutral-400 leading-relaxed">
                Developed by {PROJECT_IDENTITY.founderName} at {PROJECT_IDENTITY.organizationFull},
                SCRIBBLE-IT replaces fragmented service desks and per-seat licensing barriers with
                transparent full-stack engineering.
              </p>
            </div>
            <Link
              to="/story"
              className="text-sm font-semibold text-[#0A84FF] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Read the full Our Story chronicle</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Why We Started Highlights */}
            <div className="lg:col-span-6 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-neutral-800">
                <div>
                  <h3 className="text-lg font-display font-bold text-neutral-100">
                    Why We Started SCRIBBLE-IT
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Four industry problems we set out to eliminate permanently
                  </p>
                </div>
                <Link
                  to="/docs/why-scribble-it"
                  className="text-xs font-semibold text-[#22D3EE] hover:underline shrink-0"
                >
                  Why Docs
                </Link>
              </div>
              <div className="space-y-4">
                {ORIGIN_WHY_PILLARS.map(pillar => (
                  <div
                    key={pillar.number}
                    className="pb-4 border-b border-neutral-800/70 last:border-b-0 last:pb-0 space-y-1"
                  >
                    <div className="flex items-baseline gap-2.5 text-sm font-bold text-neutral-100">
                      <span className="font-mono tabular-nums text-xs text-[#22D3EE]">
                        {pillar.number}.
                      </span>
                      <span>{pillar.title}</span>
                    </div>
                    <p className="text-xs text-neutral-400 leading-relaxed pl-6">
                      {pillar.resolution}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* How We Started Timeline */}
            <div className="lg:col-span-6 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-neutral-800">
                <div>
                  <h3 className="text-lg font-display font-bold text-neutral-100">
                    How We Started &amp; Scaled
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Six engineering milestones from Njure Group spec to 5 platforms
                  </p>
                </div>
                <Link
                  to="/docs/how-it-started"
                  className="text-xs font-semibold text-[#22D3EE] hover:underline shrink-0"
                >
                  Origin Timeline
                </Link>
              </div>
              <div className="space-y-3">
                {ORIGIN_HOW_TIMELINE.map(stage => (
                  <div
                    key={stage.chapter}
                    className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-800/70 last:border-b-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-neutral-100">
                        <span className="font-mono tabular-nums text-[#22D3EE] mr-2">
                          {stage.chapter}
                        </span>
                        {stage.title}
                      </div>
                      <p className="text-xs text-neutral-400 leading-relaxed">{stage.summary}</p>
                    </div>
                    <span className="text-[11px] font-mono text-neutral-500 shrink-0 hidden sm:inline">
                      {stage.phase}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. ASYMMETRIC BENTO CAPABILITIES OVERVIEW                           */}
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITY_BENTO.map(card => (
              <Link
                key={card.index}
                to={card.to}
                className={`${card.spanClass} border border-neutral-800 bg-neutral-950 hover:border-[#0A84FF]/60 rounded-lg p-6 flex flex-col justify-between gap-4 transition-colors`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums font-bold text-[#22D3EE]">
                      {card.index}
                    </span>
                    <ArrowRight className="w-4 h-4 text-neutral-400" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-neutral-100">{card.title}</h3>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {card.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-neutral-800/80 text-[11px] font-mono text-neutral-400">
                  {card.meta}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. INTERACTIVE PRODUCT SHOWCASE                                     */}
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
      {/* 5. CROSS-PLATFORM CLIENTS WITH OFFICIAL OS BRAND ICONS              */}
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
              className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs sm:text-sm font-semibold rounded-md inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <span>Open Download Center</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Web Card */}
            <div className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-200">
                    <img
                      src={BRAND_ASSETS.platformIcons.web}
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded shrink-0"
                    />
                    <span>Web Application</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-200">
                    <img
                      src={BRAND_ASSETS.platformIcons.windows}
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded shrink-0"
                    />
                    <span>Windows (.exe / .msi)</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-200">
                    <img
                      src={BRAND_ASSETS.platformIcons.macos}
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded shrink-0"
                    />
                    <span>macOS (.dmg)</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-200">
                    <img
                      src={BRAND_ASSETS.platformIcons.linux}
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded shrink-0"
                    />
                    <span>Linux (.deb / .rpm / .AppImage)</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-200">
                    <img
                      src={BRAND_ASSETS.platformIcons.android}
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded shrink-0"
                    />
                    <span>Android Mobile (.apk)</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-neutral-300">
                    <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>iOS Client</span>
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
      {/* 6. MULTI-PAGE DOCUMENTATION DIRECTORY & SYSTEM ARCHITECTURE         */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#22D3EE]">
              Multi-Page Documentation &amp; Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
              Navigate Every Part of the SCRIBBLE-IT Portal
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PORTAL_PAGE_DIRECTORY.map(page => (
              <Link
                key={page.path}
                to={page.path}
                className="border border-neutral-800 bg-neutral-950 hover:border-[#0A84FF]/60 rounded-lg p-5 space-y-2 transition-colors block"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#22D3EE]">{page.audience}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                </div>
                <div className="text-base font-display font-bold text-neutral-100">{page.name}</div>
                <p className="text-xs text-neutral-400 leading-relaxed">{page.summary}</p>
              </Link>
            ))}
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
      {/* 7. ROADMAP, BRAND IDENTITY BOARD, GOVERNANCE & FAQ                  */}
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
                        <span className="font-mono tabular-nums text-neutral-500 mr-2">
                          {item.phase}
                        </span>
                        {item.title}
                      </div>
                      <p className="text-xs text-neutral-400">{item.summary}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 inline-flex items-center gap-1 ${getStatusColorClass(item.status)}`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.status}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Brand Board Showcase */}
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-neutral-800 flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-200">
                    Official SCRIBBLE-IT Identity
                  </span>
                  <Link to="/story" className="text-[#22D3EE] hover:underline font-semibold">
                    Brand System
                  </Link>
                </div>
                <div className="bg-[#0B1F3B] p-4">
                  <img
                    src={BRAND_ASSETS.brandIdentityBoardSvg}
                    alt="Official SCRIBBLE-IT brand system and mark preview"
                    className="w-full h-auto rounded border border-neutral-800/80"
                  />
                </div>
              </div>

              {/* AGPL-3.0 Governance */}
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#22D3EE] text-xs font-semibold">
                  <Scale className="w-4 h-4" />
                  <span>AGPL-3.0 + Section 7 Exception</span>
                </div>
                <h3 className="text-lg font-display font-bold text-neutral-100">
                  Open-Core Freedom: Self-Hosted or Managed Cloud
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  SCRIBBLE-IT is developed by {PROJECT_IDENTITY.founderName} at{' '}
                  {PROJECT_IDENTITY.organizationFull}. Self-host free forever under AGPL-3.0-only,
                  or launch a managed Cloud SaaS workspace with Razorpay INR/USD billing and SLA guarantees.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to="/pricing"
                    className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Cloud Pricing</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/signup"
                    className="px-4 py-2.5 min-h-[40px] bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Start 14-Day Trial</span>
                  </Link>
                  <Link
                    to="/open-source"
                    className="px-4 py-2.5 min-h-[40px] bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Governance &amp; License</span>
                  </Link>
                  <a
                    href={NJURE_SUPPORT_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 min-h-[40px] border border-neutral-800 text-neutral-300 hover:text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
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
      {/* 8. CLOSING STATEMENT                                                */}
      {/* =================================================================== */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_ASSETS.appIconSvg}
              alt="SCRIBBLE-IT"
              className="w-10 h-10 rounded-lg shrink-0"
            />
            <div className="space-y-1">
              <div className="text-base font-display font-bold text-neutral-100">
                {PROJECT_IDENTITY.finalBrandStatement}
              </div>
              <div className="text-xs text-neutral-400">
                {PROJECT_IDENTITY.organizationFull} · {PROJECT_IDENTITY.founderAttribution}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/story"
              className="px-4 py-2.5 min-h-[40px] border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-200 text-xs font-semibold rounded-md whitespace-nowrap"
            >
              Our Story
            </Link>
            <Link
              to="/login"
              className="px-4 py-2.5 min-h-[40px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs font-semibold rounded-md whitespace-nowrap"
            >
              Portal Sign In
            </Link>
            <Link
              to="/downloads"
              className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md whitespace-nowrap"
            >
              Get Installers
            </Link>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
