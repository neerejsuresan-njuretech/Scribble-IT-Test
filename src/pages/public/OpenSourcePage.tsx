import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bug,
  Code2,
  ExternalLink,
  Github,
  Heart,
  Languages,
  Lock,
  Palette,
  Scale,
  Server,
  Shield,
  Users,
} from 'lucide-react';
import {
  BUY_ME_A_COFFEE_URL,
  GITHUB_REPOSITORY_URL,
  GITHUB_SPONSORS_URL,
  ISSUES_URL,
  NJURE_SUPPORT_PAYMENT_URL,
  PROJECT_IDENTITY,
  isConfiguredUrl,
} from '../../config/openSourceConfig';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';

const CONTRIBUTION_PATHS = [
  {
    icon: Code2,
    title: 'Backend, Frontend & Mobile Code',
    detail: 'Contribute PRs across FastAPI (/api/v1), React 19 UI, Tauri 2 Rust bindings, or Expo Android screens.',
  },
  {
    icon: Bug,
    title: 'Bug Reports & Triage',
    detail: 'File reproducible issue reports with OS version, API envelope details, and minimal reproduction steps.',
  },
  {
    icon: BookOpen,
    title: 'Documentation & Runbooks',
    detail: 'Expand deployment checklists, reverse proxy examples, and client onboarding guides.',
  },
  {
    icon: Shield,
    title: 'QA & RBAC Verification',
    detail: 'Add pytest tenant isolation specs, permission checks, and Android integration coverage.',
  },
  {
    icon: Palette,
    title: 'Accessibility & Design',
    detail: 'Improve WCAG contrast, keyboard shortcuts, and screen-reader semantics across light & dark themes.',
  },
  {
    icon: Languages,
    title: 'Localization Readiness',
    detail: 'Prepare structured operational copy and terminology translations.',
  },
  {
    icon: Users,
    title: 'Community Support',
    detail: 'Help fellow self-hosters tune Docker Compose, PostgreSQL RLS, and Redis queues.',
  },
  {
    icon: Lock,
    title: 'Responsible Security Disclosure',
    detail: 'Follow security_spec.md when reporting auth, token storage, or isolation concerns.',
  },
];

export const OpenSourcePage: React.FC = () => {
  useDocumentTitle({
    title: 'Open-Source Governance & Licensing — SCRIBBLE-IT',
    description:
      'AGPL-3.0-only + Section 7 App Store Exception, engineering stack architecture, contribution workflows, and voluntary support for SCRIBBLE-IT by Njure Tech.',
    canonicalHash: '/open-source',
  });

  return (
    <PublicSiteLayout>
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-semibold text-[#22D3EE]">
                {PROJECT_IDENTITY.organizationFull} · Open-Source Governance
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-bold text-neutral-100">
                Transparent Engineering Under AGPL-3.0
              </h1>
              <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
                SCRIBBLE-IT is 100% open-source software led by {PROJECT_IDENTITY.founderName}. Every
                security control, RBAC scope, PostgreSQL RLS migration, desktop keyring integration,
                and Android native client lives in the public repository.
              </p>
            </div>

            <div className="flex items-center gap-3 p-4 border border-neutral-800 bg-neutral-950 rounded-lg shrink-0">
              <img
                src={BRAND_ASSETS.appIconSvg}
                alt="SCRIBBLE-IT brand emblem"
                className="w-11 h-11 rounded-lg shrink-0"
              />
              <span className="inline-flex items-center bg-white px-2.5 py-1.5 rounded-lg border border-neutral-200 shrink-0">
                <img
                  src={BRAND_ASSETS.njureTechLogoPng}
                  alt="Njure Tech emblem"
                  width={456}
                  height={174}
                  className="h-7 w-auto object-contain"
                />
              </span>
              <Link
                to="/story"
                className="text-xs font-semibold text-[#22D3EE] hover:underline inline-flex items-center gap-1 ml-1"
              >
                <span>Our Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* License & App Store Exception */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                <Scale className="w-4 h-4" />
                <span>{PROJECT_IDENTITY.licenseSpdx}</span>
              </div>
              <h2 className="text-xl font-display font-bold text-neutral-100">
                License &amp; Section 7 Distribution Terms
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Licensed under GNU Affero General Public License v3.0 (<code>AGPL-3.0-only</code>)
                paired with our explicit Section 7 Additional Permission for official app store
                distribution channels (Microsoft Store, Apple App Store, Google Play Store).
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                <a
                  href={`${GITHUB_REPOSITORY_URL}/blob/main/LICENSE`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Read LICENSE</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`${GITHUB_REPOSITORY_URL}/blob/main/LICENSE-EXCEPTION.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Read Section 7 Exception</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`${GITHUB_REPOSITORY_URL}/blob/main/CONTRIBUTING.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 rounded-md font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Contributing Guide</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <Heart className="w-4 h-4" />
                <span>Voluntary Project Support</span>
              </div>
              <h2 className="text-xl font-display font-bold text-neutral-100">
                Sustain Open Development
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Contributions remain completely optional and never gate enterprise functionality.
              </p>
              <div className="flex flex-col gap-2.5 text-xs">
                <a
                  href={NJURE_SUPPORT_PAYMENT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white font-semibold rounded-md inline-flex items-center justify-center gap-2"
                >
                  <Heart className="w-4 h-4" />
                  <span>Direct Contribution — Njure Tech</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 min-h-[40px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 font-semibold rounded-md inline-flex items-center justify-center gap-2"
                >
                  <Github className="w-4 h-4" />
                  <span>Report Issue or Propose Feature</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {isConfiguredUrl(GITHUB_SPONSORS_URL) && (
                  <a
                    href={GITHUB_SPONSORS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 border border-neutral-700 text-neutral-200 rounded-md inline-flex items-center justify-center gap-2"
                  >
                    <span>GitHub Sponsors</span>
                  </a>
                )}
                {isConfiguredUrl(BUY_ME_A_COFFEE_URL) && (
                  <a
                    href={BUY_ME_A_COFFEE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 border border-neutral-700 text-neutral-200 rounded-md inline-flex items-center justify-center gap-2"
                  >
                    <span>Buy Me a Coffee</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contribution Matrix */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
              <Server className="w-4 h-4" />
              <span>Community Engineering</span>
            </div>
            <h2 className="text-2xl font-display font-bold text-neutral-100">
              Ways to Contribute
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CONTRIBUTION_PATHS.map(item => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 space-y-2.5"
                >
                  <Icon className="w-4 h-4 text-[#0A84FF]" />
                  <h3 className="text-sm font-bold text-neutral-100">{item.title}</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
