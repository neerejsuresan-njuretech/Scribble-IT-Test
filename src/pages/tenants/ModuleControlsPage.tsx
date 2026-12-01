import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useITSM } from '../../context/ITSMContext';
import { ALL_FREEITSM_MODULES } from '../../data/freeitsmSeedData';
import { Sliders, Check, X, ExternalLink, Lock, Search } from 'lucide-react';
import { FadeInView } from '../../components/common/MotionPrimitives';

export const ModuleControlsPage: React.FC = () => {
  const { activeTenant, toggleTenantModule, isSuperAdmin } = useITSM();
  const [searchQuery, setSearchQuery] = useState('');
  const groups = ['Command', 'ITSM', 'CMDB & Assets', 'Knowledge & Automation', 'Platform & Workspace'] as const;

  if (!isSuperAdmin) {
    return (
      <div className="enterprise-card border-rose-900/70 p-8 font-sans text-xs space-y-4 max-w-xl mx-auto mt-10">
        <div className="flex items-center gap-2 text-[11px] text-rose-400 uppercase font-semibold tracking-wider">
          <Lock className="w-3.5 h-3.5" />
          <span>Super Admin Portal Exclusive</span>
        </div>
        <h2 className="text-base font-bold text-neutral-100">Module Governance Restricted</h2>
        <p className="text-neutral-400 leading-relaxed">
          Only authenticated Super Admin Portal sessions may toggle company module availability.
        </p>
        <Link
          to="/login/admin"
          className="inline-block px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold uppercase tracking-wider"
        >
          Sign In via Super Admin Portal
        </Link>
      </div>
    );
  }

  const enabledTotal = ALL_FREEITSM_MODULES.filter(m => activeTenant.enabledModules[m.id] !== false).length;
  const q = searchQuery.trim().toLowerCase();

  return (
    <FadeInView className="space-y-6 font-sans text-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <div className="text-neutral-500 uppercase tracking-wider text-[11px]">
            System · Modules · Availability ({activeTenant.name}){' '}
            <span className="text-rose-400 font-semibold">· Super Admin Exclusive</span>
          </div>
          <h1 className="text-xl font-bold text-neutral-100 mt-0.5 flex flex-wrap items-center gap-3">
            <Sliders className="w-5 h-5 text-sky-400" />
            <span>Platform Module Controls</span>
            <span className="text-xs font-normal text-neutral-400 tabular-nums font-mono-strict">
              {enabledTotal} / {ALL_FREEITSM_MODULES.length} Enabled
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter modules..."
              className="w-full min-h-[36px] rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-100 pl-8 pr-3 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
            />
          </div>
          <Link
            to="/tenants"
            className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-semibold whitespace-nowrap shrink-0"
          >
            Manage Tenants
          </Link>
        </div>
      </div>

      <div className="space-y-5">
        {groups.map(group => {
          const mods = ALL_FREEITSM_MODULES.filter(
            m =>
              m.group === group &&
              (!q || m.label.toLowerCase().includes(q) || m.code.toLowerCase().includes(q))
          );
          if (mods.length === 0) return null;
          return (
            <div key={group} className="enterprise-card overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-900/40 font-semibold text-neutral-200 uppercase tracking-wider flex items-center justify-between">
                <span>{group}</span>
                <span className="text-neutral-500 font-normal tabular-nums">{mods.length} Modules</span>
              </div>
              <div className="divide-y divide-neutral-900">
                {mods.map(mod => {
                  const enabled = activeTenant.enabledModules[mod.id] !== false;
                  return (
                    <div
                      key={mod.id}
                      className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-neutral-900/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-neutral-100">{mod.label}</span>
                          <span className="text-neutral-500">·</span>
                          <span className="text-neutral-500 font-mono-strict text-[11px]">{mod.code}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {enabled && (
                          <Link
                            to={mod.path}
                            className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
                            title={`Open ${mod.label}`}
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleTenantModule(activeTenant.id, mod.id)}
                          className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            enabled
                              ? 'border-emerald-700/80 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-950/70'
                              : 'border-neutral-700 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          {enabled ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          <span>{enabled ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </FadeInView>
  );
};
