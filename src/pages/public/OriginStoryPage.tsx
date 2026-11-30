import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  ExternalLink,
  Github,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { GITHUB_REPOSITORY_URL, PROJECT_IDENTITY } from '../../config/openSourceConfig';
import { useITSM } from '../../context/ITSMContext';
import {
  ORIGIN_HOW_TIMELINE,
  ORIGIN_WHY_PILLARS,
  PORTAL_PAGE_DIRECTORY,
} from '../../data/publicSiteContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';

const PALETTE_SWATCHES = [
  { name: 'Deep Navy Ground', hex: '#0B1F3B', usage: 'Brand base & desktop/mobile splash' },
  { name: 'Electric Blue Accent', hex: '#0A84FF', usage: 'Primary CTAs & active states' },
  { name: 'Telemetry Cyan', hex: '#22D3EE', usage: 'Editorial kickers & technical labels' },
  { name: 'Crisp Surface', hex: '#F5F8FF', usage: 'Brand light surface & contrast ground' },
];

export const OriginStoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAsTestAccount, theme } = useITSM();

  useDocumentTitle({
    title: 'Our Story — Why & How SCRIBBLE-IT Started · Njure Tech',
    description:
      'Discover why NEEREJ S SURESAN founded SCRIBBLE-IT under Njure Tech (formally Njure Group), how the 5-platform ITSM architecture evolved, and explore our official brand system.',
    canonicalHash: '/story',
  });

  const handleOpenSandbox = () => {
    loginAsTestAccount('super_admin');
    navigate('/watchtower');
  };

  return (
    <PublicSiteLayout>
      {/* =================================================================== */}
      {/* 1. EDITORIAL ORIGIN PROPOSITION                                     */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#22D3EE]">
                <span>Our Story</span>
                <span aria-hidden="true">·</span>
                <span>{PROJECT_IDENTITY.organizationFull}</span>
                <span aria-hidden="true">·</span>
                <span>Founded by {PROJECT_IDENTITY.founderName}</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-neutral-100 leading-[1.08]"
                style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              >
                Why We Built Open Enterprise IT Without Seat Locks
              </h1>

              <p className="text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl">
                SCRIBBLE-IT began at <strong className="text-neutral-200">Njure Group</strong>—now{' '}
                <strong className="text-neutral-200">Njure Tech</strong>—from a direct engineering
                frustration: structured IT service delivery, security isolation, and clean asset
                governance were routinely gated behind costly proprietary subscriptions.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleOpenSandbox}
                  className="px-5 py-3 min-h-[44px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>Explore Live Platform</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <Link
                  to="/docs/why-scribble-it"
                  className="px-4 py-3 min-h-[44px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <span>Read Technical Origin Notes</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-800">
                  <img
                    src={
                      theme === 'dark'
                        ? BRAND_ASSETS.logoHorizontalLightTextSvg
                        : BRAND_ASSETS.logoHorizontalDarkTextSvg
                    }
                    alt="SCRIBBLE-IT official horizontal brand logo"
                    className="h-9 w-auto max-w-[200px] object-contain"
                  />
                  <img
                    src={BRAND_ASSETS.appIconSvg}
                    alt="SCRIBBLE-IT official app emblem"
                    className="w-10 h-10 rounded-lg shrink-0"
                  />
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center bg-white px-2 py-1 rounded border border-neutral-200 shrink-0">
                      <img
                        src={BRAND_ASSETS.njureTechLogoPng}
                        alt="Njure Tech emblem"
                        width={456}
                        height={174}
                        className="h-6 w-auto object-contain"
                      />
                    </span>
                    <div>
                      <div className="font-semibold text-neutral-100">
                        {PROJECT_IDENTITY.founderName}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {PROJECT_IDENTITY.founderAttributionSubline}
                      </div>
                    </div>
                  </div>
                  <p>
                    Built across <strong className="text-neutral-200">Web, Windows, macOS, Linux, and Native Android</strong>{' '}
                    using one shared TypeScript contract and a hardened FastAPI + PostgreSQL 16 RLS core.
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
                  <span className="font-mono">{PROJECT_IDENTITY.licenseSpdx}</span>
                  <Link
                    to="/open-source"
                    className="text-[#22D3EE] hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>Governance</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. WHY WE STARTED SCRIBBLE-IT                                       */}
      {/* =================================================================== */}
      <section id="why-we-started" className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#22D3EE]">
              Founding Thesis · Why We Started
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
              Four Structural Flaws in Legacy IT Service Management
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Every architectural boundary inside SCRIBBLE-IT traces directly back to solving one of
              four persistent failures we witnessed across modern IT teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ORIGIN_WHY_PILLARS.map(pillar => (
              <article
                key={pillar.number}
                className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums font-bold text-[#22D3EE]">
                    {pillar.number}.
                  </span>
                  <ShieldCheck className="w-4 h-4 text-[#0A84FF] shrink-0" />
                </div>
                <h3 className="text-lg font-display font-bold text-neutral-100">{pillar.title}</h3>
                <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                  <p className="text-neutral-400">
                    <strong className="text-neutral-200">What we saw:</strong> {pillar.problem}
                  </p>
                  <p className="text-neutral-400">
                    <strong className="text-neutral-200">How SCRIBBLE-IT answers:</strong>{' '}
                    {pillar.resolution}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. HOW WE STARTED & BUILT THE PLATFORM                              */}
      {/* =================================================================== */}
      <section id="how-we-started" className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Engineering Journey · How We Started
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                From Internal Operations Blueprint to Five Native Platforms
              </h2>
            </div>
            <Link
              to="/docs/how-it-started"
              className="text-xs sm:text-sm font-semibold text-[#0A84FF] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Inspect Architecture Docs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ORIGIN_HOW_TIMELINE.map(item => (
              <article
                key={item.chapter}
                className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums text-[#22D3EE] font-semibold">
                      {item.chapter}
                    </span>
                    <span className="text-neutral-400">{item.phase}</span>
                  </div>
                  <h3 className="text-base font-display font-bold text-neutral-100">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-neutral-800 text-[11px] font-mono text-neutral-400">
                  {item.artifact}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. OFFICIAL SCRIBBLE-IT BRAND SYSTEM & VISUAL ASSETS                */}
      {/* =================================================================== */}
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-semibold text-[#22D3EE]">
                Brand Architecture &amp; Asset Discipline
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                Built With Unified Visual Identity Across Every OS
              </h2>
              <p className="text-sm text-neutral-400 leading-relaxed">
                SCRIBBLE-IT ships verified master SVGs, transparent dark/light wordmarks, Manrope &amp;
                Inter typography, and platform-native icons across Windows, macOS, Linux, Android,
                and Web.
              </p>

              <div className="space-y-2.5">
                {PALETTE_SWATCHES.map(swatch => (
                  <div
                    key={swatch.hex}
                    className="flex items-center justify-between gap-3 p-3 border border-neutral-800 bg-neutral-950 rounded-md text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-5 h-5 rounded border border-neutral-700 shrink-0"
                        style={{ backgroundColor: swatch.hex }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold text-neutral-100">{swatch.name}</div>
                        <div className="text-neutral-400">{swatch.usage}</div>
                      </div>
                    </div>
                    <code className="font-mono text-neutral-300 shrink-0">{swatch.hex}</code>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="border border-neutral-800 bg-neutral-950 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
                  <span className="font-semibold text-neutral-200">
                    Official SCRIBBLE-IT Identity Board
                  </span>
                  <span className="font-mono">assets/brand/previews</span>
                </div>
                <div className="bg-[#0B1F3B] p-4 sm:p-6">
                  <img
                    src={BRAND_ASSETS.brandIdentityBoardSvg}
                    alt="Official SCRIBBLE-IT brand identity board showing logos, icon variants, and color tokens"
                    className="w-full h-auto rounded-md border border-neutral-800/80"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. COMPLETE WEBSITE DIRECTORY                                       */}
      {/* =================================================================== */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                <Compass className="w-4 h-4" />
                <span>Multi-Page Portal Map</span>
              </div>
              <h2 className="text-2xl font-display font-bold text-neutral-100">
                Continue Exploring SCRIBBLE-IT
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/downloads"
                className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Installers</span>
              </Link>
              <a
                href={GITHUB_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 min-h-[40px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
              >
                <Github className="w-3.5 h-3.5" />
                <span>GitHub Repository</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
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
        </div>
      </section>
    </PublicSiteLayout>
  );
};
