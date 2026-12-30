import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  Github,
  Menu,
  Moon,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  COMMUNITY_URL,
  DOCUMENTATION_URL,
  GITHUB_REPOSITORY_URL,
  NJURE_SUPPORT_PAYMENT_URL,
  PROJECT_IDENTITY,
  isConfiguredUrl,
} from '../../config/openSourceConfig';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { AdSpace } from './AdSpace';

interface PublicSiteLayoutProps {
  children: React.ReactNode;
}

const PRIMARY_NAV_ITEMS = [
  { label: 'Overview', to: '/' },
  { label: 'Our Story', to: '/story' },
  { label: 'Capabilities', to: '/features' },
  { label: 'Downloads', to: '/downloads' },
  { label: 'Docs', to: '/docs' },
];

export const PublicSiteLayout: React.FC<PublicSiteLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginAsTestAccount, theme, toggleTheme } = useITSM();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const currentYear = new Date().getFullYear();

  const isNavActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/home' || location.pathname === '/welcome';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleExplorePlatform = () => {
    setMobileMenuOpen(false);
    loginAsTestAccount('super_admin');
    navigate('/watchtower');
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 dot-matrix-bg font-sans selection:bg-[#0A84FF] selection:text-white flex flex-col overflow-x-clip">
      {/* =================================================================== */}
      {/* TOP NAVIGATION — STRICT 3-ZONE ENTERPRISE CONTRACT                  */}
      {/* =================================================================== */}
      <header className="sticky top-0 z-40 h-16 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Zone 1: Official SCRIBBLE-IT Brand Lockup (strictly single logo element) */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={PROJECT_IDENTITY.productName}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-display font-bold tracking-tight text-neutral-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] rounded-sm"
          >
            <img
              src={BRAND_ASSETS.appIconSvg}
              alt=""
              aria-hidden="true"
              className="w-7 h-7 sm:hidden rounded-md shrink-0"
            />
            <span className="sm:hidden">{PROJECT_IDENTITY.productName}</span>
            <img
              src={
                theme === 'dark'
                  ? BRAND_ASSETS.logoHorizontalLightTextSvg
                  : BRAND_ASSETS.logoHorizontalDarkTextSvg
              }
              alt={PROJECT_IDENTITY.productName}
              className="hidden sm:block h-7 w-auto shrink-0"
            />
          </Link>

          {/* Zone 2: Primary Single-Line Route Navigation (5 links) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {PRIMARY_NAV_ITEMS.map(item => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    active
                      ? 'text-neutral-100 font-semibold border-[#0A84FF]'
                      : 'text-neutral-400 hover:text-neutral-100 border-transparent'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Theme Switch, Sign In, Primary Action & Mobile Drawer */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="hidden sm:inline-flex min-h-[40px] min-w-[40px] px-2.5 border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-neutral-100 text-xs font-medium rounded-md items-center justify-center transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/login"
              className="hidden md:inline-flex px-3.5 py-2 min-h-[40px] border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs sm:text-sm font-medium rounded-md transition-colors items-center whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>

            <button
              type="button"
              onClick={handleExplorePlatform}
              className="px-4 py-2 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>Explore Platform</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-h-[40px] min-w-[40px] border border-neutral-800 bg-neutral-900 text-neutral-200 rounded-md flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-neutral-800 bg-neutral-950 px-4 py-4 space-y-1 shadow-xl">
            {PRIMARY_NAV_ITEMS.map(item => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium rounded-md flex items-center justify-between ${
                    active
                      ? 'bg-[#0A84FF]/15 text-neutral-100 border border-[#0A84FF]/40 font-semibold'
                      : 'text-neutral-300 hover:bg-neutral-900'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                </Link>
              );
            })}
            <Link
              to="/open-source"
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium rounded-md flex items-center justify-between ${
                isNavActive('/open-source')
                  ? 'bg-[#0A84FF]/15 text-neutral-100 border border-[#0A84FF]/40 font-semibold'
                  : 'text-neutral-300 hover:bg-neutral-900'
              }`}
            >
              <span>Open Source &amp; Governance</span>
              <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium text-neutral-200 hover:bg-neutral-900 rounded-md flex items-center justify-between"
            >
              <span>Portal Gateway (Sign In)</span>
              <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
            </Link>

            <div className="pt-3 mt-2 border-t border-neutral-800 flex items-center justify-between gap-3">
              <a
                href={GITHUB_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-neutral-300"
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
              </a>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-800 bg-neutral-900 text-neutral-200 text-xs font-medium rounded-md"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>
      <AdSpace kind={location.pathname.startsWith('/docs') ? 'article' : 'page'} />
      {location.pathname !== '/' && <AdSpace kind="grid" />}

      {/* =================================================================== */}
      {/* ENTERPRISE FOOTER                                                   */}
      {/* =================================================================== */}
      <footer className="border-t border-neutral-800 bg-neutral-950 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1200px] mx-auto space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Attribution */}
            <div className="md:col-span-5 space-y-3">
              <img
                src={
                  theme === 'dark'
                    ? BRAND_ASSETS.logoHorizontalLightTextSvg
                    : BRAND_ASSETS.logoHorizontalDarkTextSvg
                }
                alt={PROJECT_IDENTITY.productName}
                className="h-7 w-auto"
              />
              <p className="text-xs text-neutral-400 leading-relaxed max-w-sm">
                {PROJECT_IDENTITY.tagline}
              </p>
              <div className="flex items-start gap-2.5 pt-1">
                <span className="inline-flex items-center bg-white px-2 py-1 rounded border border-neutral-200 shrink-0">
                  <img
                    src={BRAND_ASSETS.njureTechLogoPng}
                    alt="Njure Tech"
                    width={456}
                    height={174}
                    className="h-6 w-auto object-contain"
                  />
                </span>
                <div className="text-xs text-neutral-400 space-y-0.5">
                  <div className="font-semibold text-neutral-200">
                    {PROJECT_IDENTITY.productAttribution}
                  </div>
                  <div>{PROJECT_IDENTITY.founderAttribution}</div>
                  <div className="text-neutral-500">
                    {PROJECT_IDENTITY.founderAttributionSubline}
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Navigation */}
            <div className="md:col-span-2 space-y-2.5 text-xs">
              <div className="font-semibold text-neutral-200 uppercase tracking-wider">Platform</div>
              <ul className="space-y-2 text-neutral-400">
                <li>
                  <Link to="/" className="hover:text-neutral-100 transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link to="/story" className="hover:text-neutral-100 transition-colors">
                    Why &amp; How We Started
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-neutral-100 transition-colors">
                    Capabilities
                  </Link>
                </li>
                <li>
                  <Link to="/downloads" className="hover:text-neutral-100 transition-colors">
                    Downloads
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-neutral-100 transition-colors">
                    Portal Gateway
                  </Link>
                </li>
              </ul>
            </div>

            {/* Open Source & Docs */}
            <div className="md:col-span-3 space-y-2.5 text-xs">
              <div className="font-semibold text-neutral-200 uppercase tracking-wider">
                Open Source &amp; Docs
              </div>
              <ul className="space-y-2 text-neutral-400">
                <li>
                  <Link to="/docs" className="hover:text-neutral-100 transition-colors">
                    Documentation Center
                  </Link>
                </li>
                <li>
                  <Link to="/open-source" className="hover:text-neutral-100 transition-colors">
                    Open-Source &amp; Governance
                  </Link>
                </li>
                <li>
                  <a
                    href={GITHUB_REPOSITORY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-100 transition-colors"
                  >
                    GitHub Repository
                  </a>
                </li>
                <li>
                  <a
                    href={DOCUMENTATION_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-100 transition-colors"
                  >
                    README &amp; Quickstart
                  </a>
                </li>
                {isConfiguredUrl(COMMUNITY_URL) && (
                  <li>
                    <a
                      href={COMMUNITY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-neutral-100 transition-colors"
                    >
                      Community
                    </a>
                  </li>
                )}
                <li>
                  <a
                    href={NJURE_SUPPORT_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-100 transition-colors"
                  >
                    Support Development
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="md:col-span-2 space-y-2.5 text-xs">
              <div className="font-semibold text-neutral-200 uppercase tracking-wider">Legal</div>
              <ul className="space-y-2 text-neutral-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-neutral-100 transition-colors"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-neutral-100 transition-colors"
                  >
                    Terms &amp; Licensing
                  </button>
                </li>
                <li>
                  <a
                    href={`${GITHUB_REPOSITORY_URL}/blob/main/LICENSE`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-100 transition-colors"
                  >
                    AGPL-3.0 License
                  </a>
                </li>
                <li>
                  <a
                    href={`${GITHUB_REPOSITORY_URL}/blob/main/LICENSE-EXCEPTION.md`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-100 transition-colors"
                  >
                    Section 7 Exception
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
            <div>
              © {currentYear} {PROJECT_IDENTITY.organizationFull}. Licensed under{' '}
              {PROJECT_IDENTITY.licenseSpdx}.
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={PROJECT_IDENTITY.njureTechWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-200 transition-colors"
              >
                tech.njuregroup.in
              </a>
              <a
                href={PROJECT_IDENTITY.njureGroupWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-200 transition-colors"
              >
                njuregroup.in
              </a>
              <a
                href={PROJECT_IDENTITY.officialWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-200 transition-colors"
              >
                scribbleit.njuregroup.in
              </a>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-neutral-100 transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* LEGAL NOTICE MODAL (PRIVACY POLICY & TERMS)                         */}
      {/* =================================================================== */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use & Licensing'}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-xl border border-neutral-800 bg-neutral-950 rounded-lg p-6 space-y-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2 text-sm font-bold text-neutral-100">
                <FileText className="w-4 h-4 text-[#0A84FF]" />
                <span>
                  {legalModal === 'privacy'
                    ? 'SCRIBBLE-IT — Privacy Policy'
                    : 'SCRIBBLE-IT — Terms & Open-Source License'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close legal notice"
                className="p-1.5 text-neutral-400 hover:text-neutral-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === 'privacy' ? (
              <div className="space-y-3 text-xs sm:text-sm text-neutral-400 leading-relaxed">
                <p>
                  <strong className="text-neutral-200">Self-Hosted Sovereignty:</strong> When you
                  deploy SCRIBBLE-IT on your own infrastructure, all operational, identity, and
                  audit data remains strictly within your PostgreSQL and Redis instances. Njure Tech
                  does not collect telemetry from self-hosted deployments.
                </p>
                <p>
                  <strong className="text-neutral-200">Native Desktop &amp; Mobile Clients:</strong>{' '}
                  Windows Credential Manager, macOS Apple Keychain, Linux Secret Service, and Android
                  Encrypted Keystore (SecureStore) store access tokens strictly on-device.
                </p>
                <p>
                  <strong className="text-neutral-200">AI &amp; External Integrations:</strong>{' '}
                  Optional Gemini AI features and external connectors (Google Workspace, Twilio,
                  Webhooks) execute strictly through your configured backend credentials and audit
                  logs.
                </p>
                <p>
                  <strong className="text-neutral-200">Ads on this website:</strong> The public
                  pages of scribbleit.njuregroup.in can show Google ads. Google and its partners may
                  use cookies to show and measure them. You can manage this in{' '}
                  <a
                    href="https://adssettings.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-200 underline"
                  >
                    Google Ads Settings
                  </a>
                  . The desktop apps, portals and self-hosted copies show no ads.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-neutral-400 leading-relaxed">
                <p>
                  <strong className="text-neutral-200">Software License:</strong> SCRIBBLE-IT is
                  provided free of charge under the GNU Affero General Public License v3.0
                  (AGPL-3.0-only) with the Section 7 App Store Distribution Exception published in{' '}
                  <code className="text-neutral-200">LICENSE</code> and{' '}
                  <code className="text-neutral-200">LICENSE-EXCEPTION.md</code>.
                </p>
                <p>
                  <strong className="text-neutral-200">No Warranty:</strong> In accordance with
                  AGPL-3.0 Sections 15–16, the software is provided &ldquo;AS IS&rdquo; without
                  warranty of any kind. Operators are responsible for configuring TLS, backups,
                  secrets, and compliance controls for production deployments.
                </p>
                <p>
                  <strong className="text-neutral-200">Trademarks:</strong> Neither the license nor
                  the Section 7 exception grants rights to Njure Tech, Njure Group, or Scribble-IT
                  trademarks or logos.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-neutral-800 flex items-center justify-between gap-3 text-xs">
              <div className="text-neutral-500">
                <Terminal className="w-3.5 h-3.5 inline mr-1" />
                {PROJECT_IDENTITY.organizationFull}
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-[#0A84FF] hover:bg-[#0066CC] text-white font-semibold rounded-md transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
