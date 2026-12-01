import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Plus,
  ArrowRight,
  Activity,
  BookOpen,
  Package,
  AlertTriangle,
  Laptop,
  ThumbsUp,
  X,
  Home,
  LayoutGrid,
  ClipboardList,
  UserCircle2,
  Clock,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { KnowledgeArticle } from '../../types/itsm';
import { MinimalStatus } from '../common/DotMatrixDisplay';
import { AnimatedPanel, ENTERPRISE_EASE, FadeInView } from '../common/MotionPrimitives';
import {
  SelfServiceCatalog,
  SELF_SERVICE_CATALOG_ITEMS,
} from './SelfServiceCatalog';
import { SelfServiceTicketCenter } from './SelfServiceTicketCenter';
import { SelfServiceProfilePanel } from './SelfServiceProfilePanel';

type PortalTab = 'home' | 'catalog' | 'requests' | 'knowledge' | 'profile';

interface CustomerPortalProps {
  onOpenNewTicket?: () => void;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ onOpenNewTicket }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    currentUser,
    requests,
    incidents,
    assets,
    activeTenant,
    statusComponents,
    kbArticles,
    customForms,
    isModuleEnabled,
    isManagedDeviceVerified,
    getPortalBranding,
    createIncident,
    voteKbHelpful,
  } = useITSM();

  const endUserBrand = getPortalBranding('enduser');

  const urlTab = searchParams.get('tab') as PortalTab | null;
  const urlRecord = searchParams.get('record') || '';
  const urlKb = searchParams.get('kb') || '';

  const [activeTab, setActiveTab] = useState<PortalTab>(
    urlTab && ['home', 'catalog', 'requests', 'knowledge', 'profile'].includes(urlTab)
      ? urlTab
      : 'home'
  );
  const [selectedRecordId, setSelectedRecordId] = useState<string>(urlRecord);
  const [homeSearch, setHomeSearch] = useState('');
  const [kbCategory, setKbCategory] = useState<string>('all');
  const [activeKbArticle, setActiveKbArticle] = useState<KnowledgeArticle | null>(null);
  const [votedKbIds, setVotedKbIds] = useState<string[]>([]);

  // Inline Guided Incident Modal state
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [incTitle, setIncTitle] = useState('');
  const [incCategory, setIncCategory] = useState<'software' | 'hardware' | 'network' | 'access'>('software');
  const [incUrgency, setIncUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [incDescription, setIncDescription] = useState('');

  // Sync URL query params -> local tab/selection
  useEffect(() => {
    if (urlTab && ['home', 'catalog', 'requests', 'knowledge', 'profile'].includes(urlTab)) {
      setActiveTab(urlTab);
    }
    if (urlRecord) {
      setSelectedRecordId(urlRecord);
      setActiveTab('requests');
    }
    if (urlKb) {
      const matched = kbArticles.find(k => k.id === urlKb);
      if (matched) setActiveKbArticle(matched);
      setActiveTab('knowledge');
    }
  }, [urlTab, urlRecord, urlKb, kbArticles]);

  const switchTab = (tab: PortalTab, recordId?: string) => {
    setActiveTab(tab);
    if (recordId !== undefined) {
      setSelectedRecordId(recordId);
    }
    const next = new URLSearchParams();
    next.set('tab', tab);
    if (tab === 'requests' && recordId) {
      next.set('record', recordId);
    }
    setSearchParams(next, { replace: true });
  };

  // Persist Recently Used Services in localStorage per user + tenant
  const recentStorageKey = `scribble_recent_services_${currentUser.email.toLowerCase()}_${activeTenant.id}`;
  const [recentServiceIds, setRecentServiceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(recentStorageKey);
      return raw ? (JSON.parse(raw) as string[]) : ['CAT-NET-VPN', 'CAT-ACC-MFA', 'CAT-SW-IDE'];
    } catch {
      return ['CAT-NET-VPN', 'CAT-ACC-MFA', 'CAT-SW-IDE'];
    }
  });

  const recordRecentService = (itemId: string) => {
    setRecentServiceIds(prev => {
      const next = [itemId, ...prev.filter(id => id !== itemId)].slice(0, 4);
      try {
        localStorage.setItem(recentStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage limits
      }
      return next;
    });
  };

  const myIncidents = useMemo(
    () =>
      incidents.filter(
        i =>
          i.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          i.requesterName.toLowerCase() === currentUser.name.toLowerCase()
      ),
    [incidents, currentUser]
  );

  const myRequests = useMemo(
    () =>
      requests.filter(
        r =>
          r.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          r.requesterName.toLowerCase() === currentUser.name.toLowerCase()
      ),
    [requests, currentUser]
  );

  const myAssets = useMemo(
    () =>
      assets.filter(a => (a.assignedTo || '').toLowerCase() === currentUser.name.toLowerCase()),
    [assets, currentUser]
  );

  const publicKb = useMemo(
    () => kbArticles.filter(k => k.visibility === 'public'),
    [kbArticles]
  );

  const openIncidents = myIncidents.filter(
    i => i.status !== 'resolved' && i.status !== 'closed'
  );
  const openRequests = myRequests.filter(
    r => r.status !== 'completed' && r.status !== 'rejected'
  );
  const awaitingCsat = myIncidents.filter(
    i => (i.status === 'resolved' || i.status === 'closed') && !i.csatScore
  );
  const awaitingReply = myIncidents.filter(i => i.status === 'pending');

  const degradedComponents = statusComponents.filter(c => c.status !== 'operational');

  // Instant unified search preview on Home tab
  const unifiedSearchHits = useMemo(() => {
    const q = homeSearch.trim().toLowerCase();
    if (!q) return null;
    const catHits = SELF_SERVICE_CATALOG_ITEMS.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    ).slice(0, 3);
    const kbHits = publicKb
      .filter(
        k =>
          k.title.toLowerCase().includes(q) ||
          k.category.toLowerCase().includes(q) ||
          k.content.toLowerCase().includes(q)
      )
      .slice(0, 3);
    const ticketHits = [
      ...myIncidents
        .filter(i => i.id.toLowerCase().includes(q) || i.title.toLowerCase().includes(q))
        .map(i => ({ id: i.id, title: i.title, kind: 'Incident' })),
      ...myRequests
        .filter(
          r => r.id.toLowerCase().includes(q) || r.catalogItemName.toLowerCase().includes(q)
        )
        .map(r => ({ id: r.id, title: r.catalogItemName, kind: 'Request' })),
    ].slice(0, 3);

    return { catHits, kbHits, ticketHits };
  }, [homeSearch, publicKb, myIncidents, myRequests]);

  // Live KB deflection suggestions inside Report Incident modal
  const incidentDeflectionArticles = useMemo(() => {
    const q = incTitle.trim().toLowerCase();
    if (q.length < 3) return [];
    const tokens = q.split(/\s+/).filter(t => t.length >= 3);
    if (tokens.length === 0) return [];
    return publicKb
      .filter(kb => {
        const hay = `${kb.title} ${kb.category} ${kb.tags.join(' ')} ${kb.content}`.toLowerCase();
        return tokens.some(tok => hay.includes(tok));
      })
      .slice(0, 2);
  }, [incTitle, publicKb]);

  const handleTriggerReportIncident = () => {
    if (onOpenNewTicket) {
      onOpenNewTicket();
      return;
    }
    setIncTitle('');
    setIncDescription('');
    setIncCategory('software');
    setIncUrgency('medium');
    setShowIncidentModal(true);
  };

  const handleSubmitIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim()) return;
    const created = createIncident({
      title: incTitle.trim(),
      description: incDescription.trim() || 'Submitted via Employee Self-Service Portal.',
      priority: incUrgency === 'high' ? 'P2' : incUrgency === 'medium' ? 'P3' : 'P4',
      category: incCategory,
      requesterName: currentUser.name,
      requesterEmail: currentUser.email,
      urgency: incUrgency,
      impact: incUrgency === 'high' ? 'high' : 'medium',
      sourceChannel: 'portal',
    });
    setShowIncidentModal(false);
    switchTab('requests', created.id);
  };

  const firstName = currentUser.name.split(' ')[0] || currentUser.name;
  const recentServices = SELF_SERVICE_CATALOG_ITEMS.filter(item =>
    recentServiceIds.includes(item.id)
  );
  const publishedCustomCount = isModuleEnabled('custom_forms')
    ? customForms.filter(f => f.publishedToPortal).length
    : 0;

  const kbCategories = useMemo(
    () => ['all', ...Array.from(new Set(publicKb.map(k => k.category)))],
    [publicKb]
  );

  const filteredKb = useMemo(() => {
    const q = homeSearch.trim().toLowerCase();
    return publicKb.filter(k => {
      const catOk = kbCategory === 'all' || k.category === kbCategory;
      const textOk =
        !q ||
        k.title.toLowerCase().includes(q) ||
        k.content.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [publicKb, kbCategory, homeSearch]);

  const portalTabs: Array<{
    id: PortalTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'catalog', label: 'Service Catalog', Icon: LayoutGrid },
    {
      id: 'requests',
      label: 'My Requests & Tickets',
      Icon: ClipboardList,
      badge: openIncidents.length + openRequests.length,
    },
    ...(isModuleEnabled('knowledge')
      ? [{ id: 'knowledge' as const, label: 'Knowledge Base', Icon: BookOpen }]
      : []),
    { id: 'profile', label: 'My Profile & Devices', Icon: UserCircle2 },
  ];

  return (
    <div className="space-y-6 font-sans">
      {/* Navigation Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {portalTabs.map(tab => {
            const Icon = tab.Icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40 font-semibold'
                    : 'text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-neutral-500'}`} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="text-[11px] tabular-nums text-sky-400 font-semibold">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isModuleEnabled('status_page') && (
            <button
              type="button"
              onClick={() => navigate('/status')}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-200 text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Activity
                className={`w-3.5 h-3.5 ${
                  degradedComponents.length > 0
                    ? 'text-amber-400'
                    : statusComponents.length === 0
                    ? 'text-neutral-500'
                    : 'text-emerald-400'
                }`}
              />
              <span>
                {degradedComponents.length > 0
                  ? `${degradedComponents.length} Service Alert(s)`
                  : 'All Systems Operational'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleTriggerReportIncident}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Report Incident</span>
          </button>
        </div>
      </div>

      {/* Tab Content Area */}
      <AnimatedPanel panelKey={activeTab}>
        {activeTab === 'home' && (
          <FadeInView className="space-y-6">
            {/* Personalized Employee Hero + Unified Search */}
            <div className="enterprise-card p-5 sm:p-7 space-y-5 relative overflow-hidden">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="flex items-start gap-3.5 min-w-0">
                  {endUserBrand.logoDataUrl && (
                    <img
                      src={endUserBrand.logoDataUrl}
                      alt={endUserBrand.portalName}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-contain border border-neutral-800 bg-neutral-950 p-1 shrink-0"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-400">
                      <span className="font-semibold text-sky-400">{activeTenant.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentUser.department || 'Employee'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {isManagedDeviceVerified ? (
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Lock className="w-3 h-3 text-amber-400" />
                        )}
                        <span>
                          {isManagedDeviceVerified ? 'Verified Device' : 'Standard Session'}
                        </span>
                      </span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold text-neutral-100">
                      {getGreeting()}, {firstName}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl">
                      {activeTenant.preferenceTemplate.portalBannerTitle ||
                        'How can IT Support help you today? Search services, track requests, or browse self-help guides.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => switchTab('catalog')}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Request a Service</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTriggerReportIncident}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Report an Issue</span>
                  </button>
                </div>
              </div>

              {/* Unified Home Search */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                <input
                  type="text"
                  value={homeSearch}
                  onChange={e => setHomeSearch(e.target.value)}
                  placeholder="Search for software, hardware, VPN access, troubleshooting guides, or ticket IDs..."
                  className="w-full min-h-[44px] rounded-xl bg-neutral-900/90 border border-neutral-800 text-neutral-100 pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:border-sky-500/70 focus:outline-none placeholder:text-neutral-500"
                />
                {homeSearch && (
                  <button
                    type="button"
                    onClick={() => setHomeSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-200 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Live Unified Search Preview */}
              <AnimatePresence>
                {unifiedSearchHits && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15, ease: ENTERPRISE_EASE }}
                    className="enterprise-subsurface p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs"
                  >
                    <div className="space-y-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                        Service Catalog ({unifiedSearchHits.catHits.length})
                      </div>
                      {unifiedSearchHits.catHits.length === 0 ? (
                        <div className="text-neutral-500 text-[11px]">No matching services</div>
                      ) : (
                        unifiedSearchHits.catHits.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => switchTab('catalog')}
                            className="w-full text-left p-2 rounded-lg hover:bg-neutral-800/70 transition-colors"
                          >
                            <div className="font-semibold text-neutral-100 truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-neutral-400 truncate">
                              {item.summary}
                            </div>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                        Knowledge Base ({unifiedSearchHits.kbHits.length})
                      </div>
                      {unifiedSearchHits.kbHits.length === 0 ? (
                        <div className="text-neutral-500 text-[11px]">No matching articles</div>
                      ) : (
                        unifiedSearchHits.kbHits.map(kb => (
                          <button
                            key={kb.id}
                            type="button"
                            onClick={() => {
                              setActiveKbArticle(kb);
                            }}
                            className="w-full text-left p-2 rounded-lg hover:bg-neutral-800/70 transition-colors"
                          >
                            <div className="font-semibold text-neutral-100 truncate">{kb.title}</div>
                            <div className="text-[11px] text-neutral-400 truncate">
                              {kb.category} · {kb.views} views
                            </div>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                        My Tickets & Requests ({unifiedSearchHits.ticketHits.length})
                      </div>
                      {unifiedSearchHits.ticketHits.length === 0 ? (
                        <div className="text-neutral-500 text-[11px]">No matching records</div>
                      ) : (
                        unifiedSearchHits.ticketHits.map(hit => (
                          <button
                            key={hit.id}
                            type="button"
                            onClick={() => switchTab('requests', hit.id)}
                            className="w-full text-left p-2 rounded-lg hover:bg-neutral-800/70 transition-colors"
                          >
                            <div className="font-semibold text-neutral-100 truncate">
                              <span className="font-mono-strict text-sky-400 mr-1.5">{hit.id}</span>
                              {hit.title}
                            </div>
                            <div className="text-[11px] text-neutral-400">{hit.kind}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pending Actions Strip (Only renders when employee has actionable items) */}
            {(awaitingReply.length > 0 || awaitingCsat.length > 0 || degradedComponents.length > 0) && (
              <div className="enterprise-card p-4 border-amber-700/60 bg-amber-950/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="font-semibold text-neutral-100">Pending Actions:</span>
                  <span className="text-neutral-300">
                    {awaitingReply.length > 0 &&
                      `${awaitingReply.length} ticket(s) waiting for your reply · `}
                    {awaitingCsat.length > 0 &&
                      `${awaitingCsat.length} resolved ticket(s) ready for satisfaction rating · `}
                    {degradedComponents.length > 0 &&
                      `${degradedComponents.length} platform service notice(s)`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    awaitingReply[0]
                      ? switchTab('requests', awaitingReply[0].id)
                      : awaitingCsat[0]
                      ? switchTab('requests', awaitingCsat[0].id)
                      : navigate('/status')
                  }
                  className="px-3 py-1.5 rounded-lg border border-amber-700/60 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40 font-semibold text-xs inline-flex items-center gap-1"
                >
                  <span>Review Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <button
                type="button"
                onClick={() => switchTab('requests')}
                className="enterprise-card p-4 text-left space-y-1"
              >
                <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                  <span>Open Service Requests</span>
                  <Package className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <div className="text-2xl font-bold text-neutral-100 tabular-nums">
                  {openRequests.length}
                </div>
                <div className="text-[11px] text-neutral-500 tabular-nums">
                  {myRequests.length} total submitted
                </div>
              </button>

              <button
                type="button"
                onClick={() => switchTab('requests')}
                className="enterprise-card p-4 text-left space-y-1"
              >
                <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                  <span>Active Support Tickets</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="text-2xl font-bold text-neutral-100 tabular-nums">
                  {openIncidents.length}
                </div>
                <div className="text-[11px] text-neutral-500 tabular-nums">
                  {myIncidents.length} total reported
                </div>
              </button>

              <button
                type="button"
                onClick={() => switchTab('profile')}
                className="enterprise-card p-4 text-left space-y-1"
              >
                <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                  <span>Assigned Hardware</span>
                  <Laptop className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-neutral-100 tabular-nums">
                  {myAssets.length}
                </div>
                <div className="text-[11px] text-neutral-500">Registered devices</div>
              </button>

              <button
                type="button"
                onClick={() => switchTab('catalog')}
                className="enterprise-card p-4 text-left space-y-1"
              >
                <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                  <span>Available Services</span>
                  <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-neutral-100 tabular-nums">
                  {SELF_SERVICE_CATALOG_ITEMS.length + publishedCustomCount}
                </div>
                <div className="text-[11px] text-neutral-500">Catalog & custom forms</div>
              </button>
            </div>

            {/* Recently Used Services */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-200 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  <span>Quick-Launch & Recently Used Services</span>
                </span>
                <button
                  type="button"
                  onClick={() => switchTab('catalog')}
                  className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1"
                >
                  <span>Browse Full Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {recentServices.map(svc => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => switchTab('catalog')}
                    className="enterprise-card p-4 text-left space-y-1.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                        {svc.category.replace('_', ' ')}
                      </div>
                      <div className="text-xs font-bold text-neutral-100 mt-1 line-clamp-2">
                        {svc.name}
                      </div>
                    </div>
                    <div className="text-[11px] text-neutral-400 flex items-center justify-between pt-2">
                      <span>{svc.slaHint}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 2-Column Split: My Recent Requests/Tickets + Recommended Knowledge Articles */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* My Open Requests & Tickets Preview */}
              <div className="enterprise-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 text-xs">
                  <span className="font-semibold text-neutral-100">
                    My Recent Requests & Tickets
                  </span>
                  <button
                    type="button"
                    onClick={() => switchTab('requests')}
                    className="text-sky-400 hover:text-sky-300 font-medium"
                  >
                    View All ({myRequests.length + myIncidents.length})
                  </button>
                </div>

                {myIncidents.length === 0 && myRequests.length === 0 ? (
                  <div className="py-8 text-center text-xs text-neutral-500">
                    No open tickets or requests under {activeTenant.name}.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myIncidents.slice(0, 3).map(inc => (
                      <button
                        key={inc.id}
                        type="button"
                        onClick={() => switchTab('requests', inc.id)}
                        className="w-full text-left enterprise-subsurface p-3 hover:border-neutral-600 transition-colors space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-strict font-bold text-rose-400">{inc.id}</span>
                          <MinimalStatus
                            status={inc.status}
                            variant={
                              inc.status === 'resolved' || inc.status === 'closed'
                                ? 'emerald'
                                : inc.status === 'in_progress'
                                ? 'amber'
                                : 'neutral'
                            }
                          />
                        </div>
                        <div className="font-semibold text-neutral-100 truncate">{inc.title}</div>
                        <div className="text-[11px] text-neutral-500 flex justify-between">
                          <span>Assignee: {inc.assignee}</span>
                          <span>Click to view timeline & reply</span>
                        </div>
                      </button>
                    ))}

                    {myRequests.slice(0, 3).map(req => (
                      <button
                        key={req.id}
                        type="button"
                        onClick={() => switchTab('requests', req.id)}
                        className="w-full text-left enterprise-subsurface p-3 hover:border-neutral-600 transition-colors space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-strict font-bold text-sky-400">{req.id}</span>
                          <MinimalStatus
                            status={req.status}
                            variant={
                              req.status === 'completed'
                                ? 'emerald'
                                : req.status === 'rejected'
                                ? 'red'
                                : 'amber'
                            }
                          />
                        </div>
                        <div className="font-semibold text-neutral-100 truncate">
                          {req.catalogItemName}
                        </div>
                        <div className="text-[11px] text-neutral-500 flex justify-between tabular-nums">
                          <span>Stage {req.currentStage} of 4</span>
                          <span>Est. {req.deliveryEstimateDays} day(s)</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Recommended Knowledge Articles */}
              {isModuleEnabled('knowledge') && (
                <div className="enterprise-card p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 text-xs">
                    <span className="font-semibold text-neutral-100 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-cyan-400" />
                      <span>Recommended Self-Help Guides</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => switchTab('knowledge')}
                      className="text-sky-400 hover:text-sky-300 font-medium"
                    >
                      All Guides
                    </button>
                  </div>

                  {publicKb.length === 0 ? (
                    <div className="py-8 text-center text-xs text-neutral-500">
                      No public knowledge articles published yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {publicKb.slice(0, 4).map(kb => (
                        <button
                          key={kb.id}
                          type="button"
                          onClick={() => setActiveKbArticle(kb)}
                          className="w-full text-left enterprise-subsurface p-3 hover:border-neutral-600 transition-colors space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between text-[11px] text-neutral-500">
                            <span className="text-cyan-400 font-medium">{kb.category}</span>
                            <span className="tabular-nums">{kb.views} views</span>
                          </div>
                          <div className="font-semibold text-neutral-100">{kb.title}</div>
                          <div className="text-[11px] text-neutral-400 line-clamp-2">
                            {kb.content}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </FadeInView>
        )}

        {activeTab === 'catalog' && (
          <SelfServiceCatalog
            externalSearch={homeSearch}
            onRequestCreated={(reqId, _label, itemId) => {
              recordRecentService(itemId);
              switchTab('requests', reqId);
            }}
          />
        )}

        {activeTab === 'requests' && (
          <SelfServiceTicketCenter
            selectedRecordId={selectedRecordId}
            onSelectRecord={id => {
              setSelectedRecordId(id);
              const next = new URLSearchParams();
              next.set('tab', 'requests');
              if (id) next.set('record', id);
              setSearchParams(next, { replace: true });
            }}
            onReportIncident={handleTriggerReportIncident}
            onBrowseCatalog={() => switchTab('catalog')}
          />
        )}

        {activeTab === 'knowledge' && (
          <div className="space-y-5 font-sans">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-neutral-100">Employee Knowledge Base</h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Step-by-step troubleshooting guides and IT policies for {activeTenant.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/knowledge')}
                className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-xs font-medium text-neutral-200 self-start sm:self-auto"
              >
                Open Full Knowledge Portal
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {kbCategories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setKbCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    kbCategory === cat
                      ? 'border-cyan-500/60 bg-cyan-950/30 text-cyan-300 font-semibold'
                      : 'border-neutral-800 bg-neutral-900/60 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredKb.map(kb => (
                <button
                  key={kb.id}
                  type="button"
                  onClick={() => setActiveKbArticle(kb)}
                  className="enterprise-card p-5 text-left space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-neutral-500">
                    <span className="font-semibold text-cyan-400">{kb.category}</span>
                    <span className="tabular-nums">
                      {kb.views} views · {kb.helpfulVotes} helpful
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-neutral-100">{kb.title}</h3>
                  <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                    {kb.content}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'profile' && <SelfServiceProfilePanel />}
      </AnimatedPanel>

      {/* Inline Knowledge Article Reader Modal */}
      <AnimatePresence>
        {activeKbArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="w-full max-w-2xl rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-neutral-800 flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-cyan-400 font-semibold uppercase tracking-wider">
                    {activeKbArticle.id} · {activeKbArticle.category}
                  </div>
                  <h3 className="text-base font-bold text-neutral-100 mt-0.5">
                    {activeKbArticle.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveKbArticle(null)}
                  className="p-1.5 rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto text-xs text-neutral-200 leading-relaxed whitespace-pre-line">
                {activeKbArticle.content}
              </div>
              <div className="px-5 py-3.5 border-t border-neutral-800 bg-neutral-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-neutral-400">
                  Updated {activeKbArticle.updatedAt} · Author: {activeKbArticle.author}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={votedKbIds.includes(activeKbArticle.id)}
                    onClick={() => {
                      voteKbHelpful(activeKbArticle.id);
                      setVotedKbIds(prev => [...prev, activeKbArticle.id]);
                    }}
                    className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5 font-medium transition-colors ${
                      votedKbIds.includes(activeKbArticle.id)
                        ? 'border-emerald-700/70 bg-emerald-950/30 text-emerald-400'
                        : 'border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>
                      {votedKbIds.includes(activeKbArticle.id)
                        ? 'Marked Helpful'
                        : `Helpful (${activeKbArticle.helpfulVotes})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveKbArticle(null);
                      handleTriggerReportIncident();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                  >
                    Still Need Help?
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Guided Incident Reporter Modal (with KB Deflection) */}
      <AnimatePresence>
        {showIncidentModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="w-full max-w-xl rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleSubmitIncident} className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div>
                    <div className="text-[11px] text-rose-400 font-semibold uppercase tracking-wider">
                      Self-Service Support Intake
                    </div>
                    <h3 className="text-base font-bold text-neutral-100">Report an IT Issue</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowIncidentModal(false)}
                    className="p-1.5 rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Issue Category *
                    </label>
                    <select
                      value={incCategory}
                      onChange={e =>
                        setIncCategory(
                          e.target.value as 'software' | 'hardware' | 'network' | 'access'
                        )
                      }
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:outline-none"
                    >
                      <option value="software">Software / Application Issue</option>
                      <option value="hardware">Laptop / Hardware</option>
                      <option value="network">VPN / Wi-Fi / Connectivity</option>
                      <option value="access">Account Login / MFA</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Impact Level *
                    </label>
                    <select
                      value={incUrgency}
                      onChange={e =>
                        setIncUrgency(e.target.value as 'low' | 'medium' | 'high')
                      }
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:outline-none"
                    >
                      <option value="low">Low — Minor inconvenience</option>
                      <option value="medium">Medium — Work is slowed</option>
                      <option value="high">High — Completely blocked</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    What is happening? *
                  </label>
                  <input
                    type="text"
                    required
                    value={incTitle}
                    onChange={e => setIncTitle(e.target.value)}
                    placeholder="e.g. VPN disconnects when switching Wi-Fi networks"
                    className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                {/* Live Self-Help KB Deflection */}
                {incidentDeflectionArticles.length > 0 && (
                  <div className="p-3 rounded-lg border border-cyan-800/60 bg-cyan-950/20 space-y-2">
                    <div className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Suggested Quick Fixes from Knowledge Base</span>
                    </div>
                    {incidentDeflectionArticles.map(kb => (
                      <button
                        key={kb.id}
                        type="button"
                        onClick={() => {
                          setShowIncidentModal(false);
                          setActiveKbArticle(kb);
                        }}
                        className="w-full text-left p-2 rounded-md bg-neutral-900/70 hover:bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-neutral-200 truncate">{kb.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    Additional Details & Error Messages
                  </label>
                  <textarea
                    rows={3}
                    value={incDescription}
                    onChange={e => setIncDescription(e.target.value)}
                    placeholder="Share steps to reproduce, device tag, or exact error messages..."
                    className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setShowIncidentModal(false)}
                    className="px-3.5 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Submit Support Ticket</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
