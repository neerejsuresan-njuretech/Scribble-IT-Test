import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useITSM } from '../../context/ITSMContext';
import { usePermissions } from '../../hooks/usePermissions';
import { canAccessNavId, getGlobalSearchPermissions } from '../../config/navigationAccess';
import { getAccessToken, isBackendApiConfigured, itsmApi } from '../../services/api';
import { Search, X, AlertTriangle, Package, Server, ShieldCheck, BookOpen, ArrowRight, Lock } from 'lucide-react';
import { ENTERPRISE_EASE } from './MotionPrimitives';

interface SearchResultItem {
  id: string;
  group: 'Incidents' | 'Tickets & Requests' | 'Assets (CMDB)' | 'Problems & Changes' | 'Knowledge Base';
  title: string;
  subtitle: string;
  status: string;
  path: string;
}

interface GlobalSearchBarProps {
  variant?: 'inline' | 'mobile-overlay';
  onResultSelected?: () => void;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({
  variant = 'inline',
  onResultSelected,
}) => {
  const navigate = useNavigate();
  const {
    role,
    authSession,
    isSuperAdmin,
    isIamPortal,
    currentUser,
    activeTenant,
    incidents,
    requests,
    assets,
    problems,
    changes,
    kbArticles,
    isModuleEnabled,
    hasPermission,
  } = useITSM();

  const { rbacContext } = usePermissions({
    role,
    authSession,
    isSuperAdmin,
    isIamPortal,
    isModuleEnabled,
    hasPermission,
  });

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleShortcut);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  // Query backend RBAC-enforced /api/v1/search when FastAPI session is active
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || !isBackendApiConfigured() || !getAccessToken()) {
      setRemoteResults(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await itsmApi.globalSearch(trimmed, 12);
        if (!cancelled) {
          setRemoteResults(
            res.hits.map(hit => ({
              id: hit.ref || hit.id,
              group: hit.group,
              title: hit.title,
              subtitle: hit.subtitle,
              status: hit.status,
              path:
                role === 'customer' && (hit.group === 'Incidents' || hit.group === 'Tickets & Requests')
                  ? `/portal?tab=requests&record=${encodeURIComponent(hit.ref || hit.id)}`
                  : hit.path,
            }))
          );
        }
      } catch {
        if (!cancelled) setRemoteResults(null);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, role]);

  // Access-controlled record sets derived strictly from shared navigationAccess.ts rules
  const accessibleData = useMemo(() => {
    const searchPerms = getGlobalSearchPermissions(rbacContext);
    const isCustomer = searchPerms.ownRecordsOnly;

    const incPool = searchPerms.canSearchIncidents
      ? isCustomer
        ? incidents.filter(
            i =>
              i.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() ||
              i.requesterName.toLowerCase() === currentUser.name.toLowerCase()
          )
        : incidents
      : [];

    const reqPool = searchPerms.canSearchRequests
      ? isCustomer
        ? requests.filter(
            r =>
              r.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() ||
              r.requesterName.toLowerCase() === currentUser.name.toLowerCase()
          )
        : requests
      : [];

    const assetPool = searchPerms.canSearchAssets
      ? isCustomer
        ? assets.filter(
            a => (a.assignedTo || '').toLowerCase() === currentUser.name.toLowerCase()
          )
        : assets
      : [];

    const kbPool = isModuleEnabled('knowledge')
      ? isCustomer
        ? kbArticles.filter(k => k.visibility === 'public')
        : kbArticles
      : [];

    const prbPool = searchPerms.canSearchProblems ? problems : [];
    const chgPool = searchPerms.canSearchChanges ? changes : [];

    return { incPool, reqPool, assetPool, prbPool, chgPool, kbPool, isCustomer };
  }, [rbacContext, currentUser, incidents, requests, assets, problems, changes, kbArticles, isModuleEnabled]);

  const localResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: SearchResultItem[] = [];

    accessibleData.incPool.forEach(inc => {
      const hay = `${inc.id} ${inc.title} ${inc.description} ${inc.category} ${inc.assignee} ${inc.affectedCI || ''}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: inc.id,
          group: 'Incidents',
          title: inc.title,
          subtitle: `${inc.priority} · ${inc.category} · ${inc.assignee}`,
          status: inc.status,
          path: accessibleData.isCustomer ? `/portal?tab=requests&record=${encodeURIComponent(inc.id)}` : '/incidents',
        });
      }
    });

    accessibleData.reqPool.forEach(req => {
      const hay = `${req.id} ${req.catalogItemName} ${req.description} ${req.department} ${req.requesterName}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: req.id,
          group: 'Tickets & Requests',
          title: req.catalogItemName,
          subtitle: `${req.department} · Stage ${req.currentStage}/4`,
          status: req.status,
          path: accessibleData.isCustomer ? `/portal?tab=requests&record=${encodeURIComponent(req.id)}` : '/requests',
        });
      }
    });

    accessibleData.assetPool.forEach(ast => {
      const hay = `${ast.id} ${ast.assetTag} ${ast.name} ${ast.serialNumber} ${ast.ipAddress || ''} ${ast.model} ${ast.manufacturer} ${ast.type}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: ast.assetTag || ast.id,
          group: 'Assets (CMDB)',
          title: ast.name,
          subtitle: `${ast.type} · SN: ${ast.serialNumber}${ast.assignedTo ? ` · ${ast.assignedTo}` : ''}`,
          status: ast.status,
          path: accessibleData.isCustomer ? '/portal?tab=profile' : '/assets',
        });
      }
    });

    accessibleData.kbPool.forEach(kb => {
      const hay = `${kb.id} ${kb.title} ${kb.category} ${kb.content} ${kb.tags.join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: kb.id,
          group: 'Knowledge Base',
          title: kb.title,
          subtitle: `${kb.category} · ${kb.views} views`,
          status: kb.visibility,
          path: accessibleData.isCustomer ? `/portal?tab=knowledge&kb=${encodeURIComponent(kb.id)}` : '/knowledge',
        });
      }
    });

    accessibleData.prbPool.forEach(prb => {
      const hay = `${prb.id} ${prb.title} ${prb.description} ${prb.rootCauseAnalysis}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: prb.id,
          group: 'Problems & Changes',
          title: prb.title,
          subtitle: `Problem · ${prb.severity}`,
          status: prb.status,
          path: '/problems',
        });
      }
    });

    accessibleData.chgPool.forEach(chg => {
      const hay = `${chg.id} ${chg.title} ${chg.type} ${chg.reason}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          id: chg.id,
          group: 'Problems & Changes',
          title: chg.title,
          subtitle: `Change (${chg.type}) · Risk ${chg.riskScore}`,
          status: chg.status,
          path: '/changes',
        });
      }
    });

    return matches.slice(0, 12);
  }, [query, accessibleData]);

  const results = remoteResults !== null ? remoteResults : localResults;

  const handleSelectResult = (item: SearchResultItem) => {
    setIsOpen(false);
    setQuery('');
    onResultSelected?.();
    navigate(item.path);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      handleSelectResult(results[0]);
      return;
    }

    const q = query.trim().toUpperCase();
    if (!q) return;

    if (role === 'customer') {
      navigate('/portal');
      setIsOpen(false);
      return;
    }

    const routeIfAllowed = (navId: string, path: string): boolean => {
      if (!canAccessNavId(navId, rbacContext)) return false;
      navigate(path);
      return true;
    };

    let navigated = false;
    if (q.includes('IAM') || q.includes('POLICY') || q.includes('IDENTITY')) navigated = routeIfAllowed('iam', '/iam');
    else if (q.includes('TICKET WORKFLOW') || q.includes('TRIAGE')) navigated = routeIfAllowed('ticket_workflow', '/ticket-workflows');
    else if (q.includes('WORKFLOW') || q.startsWith('WF')) navigated = routeIfAllowed('workflow_management', '/workflows');
    else if (q.startsWith('INC') || q.includes('TICKET')) navigated = routeIfAllowed('incidents', '/incidents');
    else if (q.startsWith('REQ') || q.includes('CATALOG')) navigated = routeIfAllowed('requests', '/requests');
    else if (q.startsWith('AST') || q.includes('ASSET')) navigated = routeIfAllowed('assets', '/assets');
    else if (q.includes('BILL') || q.includes('INV')) navigated = routeIfAllowed('billing', '/billing');
    else if (q.includes('TENANT')) navigated = routeIfAllowed('tenants', '/tenants');
    else if (q.includes('MOD')) navigated = routeIfAllowed('module_controls', '/system/modules');

    if (!navigated) {
      navigate(authSession?.portalType === 'iam' ? '/iam' : '/watchtower');
    }

    setIsOpen(false);
    onResultSelected?.();
  };

  const renderGroupIcon = (group: SearchResultItem['group']) => {
    switch (group) {
      case 'Incidents':
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'Tickets & Requests':
        return <Package className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'Assets (CMDB)':
        return <Server className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'Knowledge Base':
        return <BookOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      default:
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    }
  };

  const groups: SearchResultItem['group'][] = [
    'Incidents',
    'Tickets & Requests',
    'Assets (CMDB)',
    'Problems & Changes',
    'Knowledge Base',
  ];

  const isMobileOverlay = variant === 'mobile-overlay';

  return (
    <div
      ref={containerRef}
      className={isMobileOverlay ? 'w-full relative' : 'hidden lg:block flex-1 max-w-md xl:max-w-lg mx-2 relative min-w-0'}
    >
      <form onSubmit={handleSubmit} className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          autoFocus={isMobileOverlay}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={e => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={e => {
            if (e.key === 'Escape') {
              setIsOpen(false);
              onResultSelected?.();
            }
          }}
          placeholder={
            role === 'customer'
              ? 'Search my tickets, requests, knowledge & devices...'
              : 'Search incidents, assets, tickets, CIs, workflows...'
          }
          className={`w-full rounded-lg bg-neutral-900/90 border border-neutral-800 text-neutral-200 pl-8 pr-16 text-xs focus:border-sky-500/60 focus:outline-none placeholder:text-neutral-500 transition-colors ${
            isMobileOverlay ? 'py-2.5 min-h-[44px]' : 'py-1.5 min-h-[34px]'
          }`}
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-200 p-1"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          !isMobileOverlay && (
            <kbd className="hidden xl:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono-strict text-neutral-500 border border-neutral-800 bg-neutral-950 rounded">
              ⌘K
            </kbd>
          )
        )}
      </form>

      <AnimatePresence>
        {isOpen && query.trim().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.15, ease: ENTERPRISE_EASE }}
            className="absolute left-0 right-0 mt-1.5 rounded-xl bg-neutral-950 border border-neutral-800 shadow-2xl z-50 max-h-[26rem] overflow-y-auto text-xs"
          >
            {/* Access Scope Header */}
            <div className="px-3.5 py-2 border-b border-neutral-800 bg-neutral-900/60 flex items-center justify-between text-[10px] text-neutral-400">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-sky-400" />
                <span>
                  {accessibleData.isCustomer
                    ? `Access Scope: My Records & Public KB (${currentUser.email})`
                    : `Tenant Scope: ${activeTenant.name} (${role.toUpperCase()})`}
                </span>
              </span>
              <span className="tabular-nums text-neutral-500">{results.length} matches</span>
            </div>

            {results.length === 0 ? (
              <div className="p-5 text-center space-y-1">
                <div className="text-neutral-300 font-semibold">No Accessible Records Found</div>
                <div className="text-[11px] text-neutral-500">
                  No matching records found under your current access permissions.
                </div>
              </div>
            ) : (
              <div className="divide-y divide-neutral-900">
                {groups.map(groupName => {
                  const groupItems = results.filter(r => r.group === groupName);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={groupName} className="py-1">
                      <div className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        {groupName}
                      </div>
                      {groupItems.map(item => (
                        <button
                          key={`${groupName}-${item.id}`}
                          type="button"
                          onClick={() => handleSelectResult(item)}
                          className="w-full text-left px-3.5 py-2 hover:bg-neutral-900/90 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5">{renderGroupIcon(item.group)}</div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-neutral-100 font-semibold truncate">
                                <span className="tabular-nums font-mono-strict text-sky-400 shrink-0">{item.id}</span>
                                <span className="truncate">{item.title}</span>
                              </div>
                              <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                                {item.subtitle} · {item.status.toUpperCase()}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
