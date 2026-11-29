import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Terminal } from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  MODULE_DEEP_DIVES,
  ROLE_MATRIX,
  type ModuleDomainId,
} from '../../data/publicSiteContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';

const DOMAIN_TABS: Array<{ id: 'all' | ModuleDomainId; label: string }> = [
  { id: 'all', label: 'All Capabilities' },
  { id: 'itsm', label: 'ITSM & Delivery' },
  { id: 'cmdb', label: 'CMDB & Assets' },
  { id: 'iam', label: 'Identity & Access' },
  { id: 'governance', label: 'Governance & Audit' },
  { id: 'automation_ai', label: 'Automation & AI' },
  { id: 'integrations', label: 'Integrations' },
];

export const FeaturesPage: React.FC = () => {
  const { moduleId } = useParams<{ moduleId?: string }>();
  const navigate = useNavigate();
  const { loginAsTestAccount } = useITSM();
  const [selectedDomain, setSelectedDomain] = useState<'all' | ModuleDomainId>('all');

  const focusedModule = useMemo(
    () => (moduleId ? MODULE_DEEP_DIVES.find(m => m.id === moduleId) || null : null),
    [moduleId]
  );

  useDocumentTitle({
    title: focusedModule
      ? `${focusedModule.name} — SCRIBBLE-IT Capabilities`
      : 'Platform Capabilities — SCRIBBLE-IT Enterprise ITSM',
    description: focusedModule
      ? focusedModule.summary
      : 'Explore all SCRIBBLE-IT ITSM, CMDB, Centralized IAM, Multi-Tenant Governance, Advisory AI, and Integration modules.',
    canonicalHash: focusedModule ? `/features/${focusedModule.id}` : '/features',
  });

  const visibleModules = useMemo(() => {
    if (selectedDomain === 'all') return MODULE_DEEP_DIVES;
    return MODULE_DEEP_DIVES.filter(m => m.domain === selectedDomain);
  }, [selectedDomain]);

  const handleLaunch = (
    portal: 'super_admin' | 'employee' | 'iam' | 'end_user',
    route: string
  ) => {
    loginAsTestAccount(portal);
    navigate(route);
  };

  return (
    <PublicSiteLayout>
      <section className="border-b border-neutral-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-semibold text-[#22D3EE]">
              Capabilities &amp; RBAC Specifications
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-neutral-100">
              {focusedModule ? focusedModule.name : 'Complete Enterprise ITSM & Governance Suite'}
            </h1>
            <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
              {focusedModule
                ? focusedModule.summary
                : 'Inspect every SCRIBBLE-IT module, its workflow stages, backend-enforced RBAC scopes, and FastAPI /api/v1 endpoints.'}
            </p>
          </div>

          {focusedModule && (
            <div className="border border-[#0A84FF]/40 bg-neutral-900/70 dark:bg-[#0B1F3B]/35 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-800">
                <div className="space-y-1">
                  <div className="text-xs text-[#22D3EE] font-semibold">
                    {focusedModule.domainLabel} · {focusedModule.status}
                  </div>
                  <div className="text-sm text-neutral-300">
                    Clearance: {focusedModule.portalAccess}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleLaunch(focusedModule.sandboxPortal, focusedModule.sandboxRoute)
                    }
                    className="px-4 py-2 min-h-[40px] bg-[#0A84FF] hover:bg-[#0066CC] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Launch Interactive View</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    to="/features"
                    className="px-4 py-2 min-h-[40px] border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold rounded-md inline-flex items-center"
                  >
                    All Modules
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-neutral-200">Workflow Lifecycle</div>
                  <ul className="space-y-2 text-neutral-300">
                    {focusedModule.workflowSteps.map(step => (
                      <li key={step} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="font-semibold text-neutral-200 mb-1.5">
                      Required RBAC Permission Scopes
                    </div>
                    <div className="font-mono text-[#22D3EE]">
                      {focusedModule.permissions.join(' · ')}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-neutral-200 mb-1.5">
                      Verified FastAPI Endpoints
                    </div>
                    <div className="space-y-1 font-mono text-neutral-300 bg-neutral-950 border border-neutral-800 rounded p-3">
                      {focusedModule.endpoints.map(ep => (
                        <div key={ep}>{ep}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Filter Strip */}
          <div
            role="tablist"
            aria-label="Filter Capabilities by Domain"
            className="flex items-center gap-1.5 p-1 border border-neutral-800 bg-neutral-900 rounded-lg overflow-x-auto no-scrollbar"
          >
            {DOMAIN_TABS.map(tab => {
              const active = selectedDomain === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDomain(tab.id)}
                  className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0A84FF] text-white'
                      : 'text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Module Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleModules.map(mod => (
              <article
                key={mod.id}
                className="border border-neutral-800 bg-neutral-950 rounded-lg p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#22D3EE] font-semibold inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      {mod.domainLabel}
                    </span>
                    <span
                      className={
                        mod.status === 'Available'
                          ? 'text-emerald-400 font-semibold'
                          : 'text-amber-400 font-semibold'
                      }
                    >
                      {mod.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-display font-bold text-neutral-100">{mod.name}</h2>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">{mod.summary}</p>

                  <div className="pt-2 space-y-1.5 text-xs text-neutral-400">
                    <div className="text-neutral-200 font-semibold">
                      RBAC Scopes:{' '}
                      <span className="font-mono font-normal text-[#22D3EE]">
                        {mod.permissions.join(', ')}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-neutral-400 flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <span className="truncate">{mod.endpoints.slice(0, 2).join(' · ')}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <Link
                      to={`/features/${mod.id}`}
                      className="text-neutral-200 hover:underline font-semibold"
                    >
                      Inspect Spec
                    </Link>
                    <Link
                      to={`/docs/${mod.docsTopicId}`}
                      className="text-neutral-400 hover:text-neutral-200"
                    >
                      Docs
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunch(mod.sandboxPortal, mod.sandboxRoute)}
                    className="px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-100 font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Try in Sandbox</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Portal Role Matrix */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
              <ShieldCheck className="w-4 h-4" />
              <span>Multi-Portal Security Boundaries</span>
            </div>
            <h2 className="text-2xl font-display font-bold text-neutral-100">
              Four Dedicated Authentication Portals
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLE_MATRIX.map(row => (
              <div
                key={row.portal}
                className="border border-neutral-800 bg-neutral-950 rounded-lg p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-neutral-100">{row.portal}</h3>
                  <code className="text-[11px] font-mono text-[#22D3EE]">{row.scope}</code>
                </div>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  {row.capabilities}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
