import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Package,
  Clock,
  Send,
  Star,
  CheckCircle2,
  XCircle,
  MessageSquare,
  X,
  Search,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { Incident, ServiceRequest } from '../../types/itsm';
import { MinimalStatus } from '../common/DotMatrixDisplay';
import { ENTERPRISE_EASE } from '../common/MotionPrimitives';

type TicketFilter = 'all' | 'open' | 'requests' | 'incidents' | 'completed';

interface SelfServiceTicketCenterProps {
  selectedRecordId: string;
  onSelectRecord: (id: string) => void;
  onReportIncident?: () => void;
  onBrowseCatalog?: () => void;
}

export const SelfServiceTicketCenter: React.FC<SelfServiceTicketCenterProps> = ({
  selectedRecordId,
  onSelectRecord,
  onReportIncident,
  onBrowseCatalog,
}) => {
  const {
    currentUser,
    activeTenant,
    incidents,
    requests,
    addRecordActivity,
    setIncidentCsat,
  } = useITSM();

  const [filter, setFilter] = useState<TicketFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [replyText, setReplyText] = useState('');
  const topDetailRef = useRef<HTMLDivElement | null>(null);

  const currencySymbol =
    activeTenant.currency === 'GBP' ? '£' : activeTenant.currency === 'EUR' ? '€' : '$';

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

  // Scroll cleanly to top inspector whenever a ticket/request is selected
  useEffect(() => {
    if (!selectedRecordId || typeof window === 'undefined') return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = topDetailRef.current;
        if (!el) return;
        const scrollMain = el.closest('main');
        if (scrollMain && scrollMain.scrollHeight > scrollMain.clientHeight) {
          const elRect = el.getBoundingClientRect();
          const mainRect = scrollMain.getBoundingClientRect();
          const targetTop = scrollMain.scrollTop + (elRect.top - mainRect.top) - 16;
          scrollMain.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [selectedRecordId]);

  const combinedItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list: Array<
      | { kind: 'incident'; id: string; title: string; status: string; updatedAt: string; item: Incident }
      | { kind: 'request'; id: string; title: string; status: string; updatedAt: string; item: ServiceRequest }
    > = [
      ...myIncidents.map(inc => ({
        kind: 'incident' as const,
        id: inc.id,
        title: inc.title,
        status: inc.status,
        updatedAt: inc.updatedAt || inc.createdAt,
        item: inc,
      })),
      ...myRequests.map(req => ({
        kind: 'request' as const,
        id: req.id,
        title: req.catalogItemName,
        status: req.status,
        updatedAt: req.createdAt,
        item: req,
      })),
    ];

    return list
      .filter(entry => {
        const isClosed =
          entry.kind === 'incident'
            ? entry.item.status === 'resolved' || entry.item.status === 'closed'
            : entry.item.status === 'completed' || entry.item.status === 'rejected';

        if (filter === 'open' && isClosed) return false;
        if (filter === 'completed' && !isClosed) return false;
        if (filter === 'requests' && entry.kind !== 'request') return false;
        if (filter === 'incidents' && entry.kind !== 'incident') return false;

        if (!q) return true;
        return (
          entry.id.toLowerCase().includes(q) ||
          entry.title.toLowerCase().includes(q) ||
          entry.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [myIncidents, myRequests, filter, searchText]);

  const selectedIncident = myIncidents.find(i => i.id === selectedRecordId) || null;
  const selectedRequest = myRequests.find(r => r.id === selectedRecordId) || null;

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !replyText.trim()) return;
    addRecordActivity(
      selectedIncident.id,
      'incident',
      replyText.trim(),
      'comment',
      'Employee Update'
    );
    setReplyText('');
  };

  const incidentStages: Array<{ key: Incident['status']; label: string }> = [
    { key: 'new', label: 'Submitted' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'Investigating' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const getIncidentStageIndex = (st: Incident['status']) => {
    if (st === 'new') return 0;
    if (st === 'assigned') return 1;
    if (st === 'in_progress' || st === 'pending') return 2;
    return 3;
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Top Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-neutral-100">My Requests & Support Tickets</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Track live approvals, view SLA timelines, reply directly to IT engineers, and rate completed support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="Search ticket ID or subject..."
              className="w-full min-h-[36px] rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 pl-8 pr-3 py-1.5 text-xs focus:border-sky-500/60 focus:outline-none"
            />
          </div>
          {onBrowseCatalog && (
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-medium"
            >
              Request Service
            </button>
          )}
          {onReportIncident && (
            <button
              type="button"
              onClick={onReportIncident}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
            >
              Report Incident
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills (Tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-neutral-800 pb-2.5 text-xs">
        {(
          [
            { id: 'all', label: `All (${myIncidents.length + myRequests.length})` },
            { id: 'open', label: 'Active & Open' },
            { id: 'requests', label: `Service Requests (${myRequests.length})` },
            { id: 'incidents', label: `Incidents (${myIncidents.length})` },
            { id: 'completed', label: 'Resolved & Closed' },
          ] as { id: TicketFilter; label: string }[]
        ).map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filter === tab.id
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40 font-semibold'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Top-Opening Inspector (opens immediately at top on click — zero scroll needed) */}
      <div ref={topDetailRef} className="scroll-mt-20">
        <AnimatePresence mode="wait">
          {selectedRequest && (
            <motion.div
              key={selectedRequest.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="enterprise-card p-5 space-y-5 border-sky-500/40"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-800 pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="font-mono-strict font-bold text-sky-400">
                      {selectedRequest.id}
                    </span>
                    <MinimalStatus
                      status={selectedRequest.status}
                      variant={
                        selectedRequest.status === 'completed'
                          ? 'emerald'
                          : selectedRequest.status === 'rejected'
                          ? 'red'
                          : 'amber'
                      }
                    />
                    <span className="text-[11px] text-neutral-500">
                      {selectedRequest.department}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-neutral-100">
                    {selectedRequest.catalogItemName}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 text-neutral-300 hover:text-white text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed">
                {selectedRequest.description}
              </p>

              {/* 4-Stage Workflow Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { stage: 1, label: 'Submitted' },
                  { stage: 2, label: 'Manager Review' },
                  { stage: 3, label: 'Security & Prep' },
                  { stage: 4, label: 'Fulfilled' },
                ].map(st => {
                  const active = selectedRequest.currentStage === st.stage;
                  const done =
                    selectedRequest.currentStage > st.stage ||
                    selectedRequest.status === 'completed';
                  return (
                    <div
                      key={st.stage}
                      className={`p-3 rounded-lg border text-xs transition-colors ${
                        active
                          ? 'border-sky-500/70 bg-sky-950/30 text-sky-200 font-semibold'
                          : done
                          ? 'border-emerald-800/60 bg-emerald-950/20 text-emerald-300'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-500'
                      }`}
                    >
                      <div className="text-[10px] uppercase tracking-wider opacity-80 tabular-nums">
                        Stage 0{st.stage}
                      </div>
                      <div className="mt-0.5">{st.label}</div>
                    </div>
                  );
                })}
              </div>

              {/* Approval Chain Breakdown */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                  Approval & Fulfillment Chain
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {selectedRequest.approvals.map(apr => (
                    <div key={apr.role} className="enterprise-subsurface p-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-neutral-200">{apr.role}</span>
                        {apr.status === 'approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : apr.status === 'rejected' ? (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate">
                        Approver: {apr.approver}
                      </div>
                      <div className="text-[10px] uppercase text-neutral-500">
                        {apr.status}
                        {apr.timestamp
                          ? ` · ${new Date(apr.timestamp).toLocaleDateString()}`
                          : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedRequest.customFormValues &&
                Object.keys(selectedRequest.customFormValues).length > 0 && (
                  <div className="enterprise-subsurface p-3.5 space-y-2 text-xs">
                    <div className="text-[11px] font-semibold text-neutral-400 uppercase">
                      Submitted Form Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {Object.entries(selectedRequest.customFormValues).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 border-b border-neutral-800/60 pb-1">
                          <span className="text-neutral-500">{k}</span>
                          <span className="text-neutral-200 font-medium truncate">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-800 text-xs text-neutral-400">
                <span>
                  Estimated Fulfillment:{' '}
                  <strong className="text-neutral-200 tabular-nums">
                    {selectedRequest.deliveryEstimateDays} business day(s)
                  </strong>
                </span>
                <span className="font-mono-strict font-bold text-neutral-100">
                  {selectedRequest.cost > 0
                    ? `${currencySymbol}${selectedRequest.cost.toLocaleString()}`
                    : 'No Charge'}
                </span>
              </div>
            </motion.div>
          )}

          {selectedIncident && (
            <motion.div
              key={selectedIncident.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="enterprise-card p-5 space-y-5 border-rose-500/35"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-800 pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-strict font-bold text-rose-400">
                      {selectedIncident.id}
                    </span>
                    <MinimalStatus
                      status={selectedIncident.status}
                      variant={
                        selectedIncident.status === 'resolved' ||
                        selectedIncident.status === 'closed'
                          ? 'emerald'
                          : selectedIncident.status === 'in_progress'
                          ? 'amber'
                          : 'neutral'
                      }
                    />
                    <span className="text-[11px] text-neutral-500 uppercase">
                      {selectedIncident.priority} · {selectedIncident.category}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-neutral-100">
                    {selectedIncident.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 text-neutral-300 hover:text-white text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>

              {/* Ticket Progress Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {incidentStages.map((st, idx) => {
                  const currentIdx = getIncidentStageIndex(selectedIncident.status);
                  const active = idx === currentIdx;
                  const done = idx < currentIdx || selectedIncident.status === 'closed';
                  return (
                    <div
                      key={st.key}
                      className={`p-2.5 rounded-lg border text-xs ${
                        active
                          ? 'border-sky-500/70 bg-sky-950/30 text-sky-200 font-semibold'
                          : done
                          ? 'border-emerald-800/60 bg-emerald-950/20 text-emerald-300'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-500'
                      }`}
                    >
                      <div className="text-[10px] uppercase opacity-80">Step 0{idx + 1}</div>
                      <div>{st.label}</div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="enterprise-subsurface p-3">
                  <div className="text-[10px] text-neutral-500 uppercase">Assigned Engineer</div>
                  <div className="font-semibold text-neutral-200 mt-0.5 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                    <span>{selectedIncident.assignee}</span>
                  </div>
                </div>
                <div className="enterprise-subsurface p-3">
                  <div className="text-[10px] text-neutral-500 uppercase">SLA Target</div>
                  <div
                    className={`font-semibold mt-0.5 tabular-nums ${
                      selectedIncident.slaBreached ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {new Date(selectedIncident.slaDeadline).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <div className="enterprise-subsurface p-3">
                  <div className="text-[10px] text-neutral-500 uppercase">Channel</div>
                  <div className="font-semibold text-neutral-200 mt-0.5 uppercase">
                    {selectedIncident.sourceChannel || 'portal'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed whitespace-pre-line">
                {selectedIncident.description}
              </p>

              {selectedIncident.resolutionNotes && (
                <div className="p-3.5 rounded-lg border border-emerald-800/70 bg-emerald-950/20 text-xs space-y-1">
                  <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>IT Resolution Summary</span>
                  </div>
                  <p className="text-neutral-200 leading-relaxed">
                    {selectedIncident.resolutionNotes}
                  </p>
                </div>
              )}

              {/* CSAT Rating when Resolved/Closed */}
              {(selectedIncident.status === 'resolved' || selectedIncident.status === 'closed') && (
                <div className="enterprise-subsurface p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-neutral-100">
                      How was your support experience?
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      Your feedback helps Njure Tech IT improve response quality.
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map(score => {
                      const active = (selectedIncident.csatScore || 0) >= score;
                      return (
                        <button
                          key={score}
                          type="button"
                          onClick={() => setIncidentCsat(selectedIncident.id, score)}
                          aria-label={`Rate ${score} out of 5 stars`}
                          className={`p-1.5 rounded-md border transition-colors ${
                            active
                              ? 'border-amber-500/60 bg-amber-950/40 text-amber-400'
                              : 'border-neutral-800 bg-neutral-900 text-neutral-500 hover:text-amber-300'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${active ? 'fill-amber-400' : ''}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Employee Reply Composer (communicates directly with IT) */}
              {selectedIncident.status !== 'closed' && (
                <form onSubmit={handleSendReply} className="space-y-2">
                  <label className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                    <span>Send Update to IT Support</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      placeholder="Add details, error codes, or reply to your assigned engineer..."
                      className="flex-1 min-h-[38px] rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim()}
                      className="min-h-[38px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Reply</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Chronological Activity Timeline (excludes internal-only work notes) */}
              <div className="space-y-2.5 pt-2 border-t border-neutral-800">
                <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                  Activity Timeline
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selectedIncident.activityLog
                    .filter(a => a.type !== 'work_note')
                    .map(entry => (
                      <div key={entry.id} className="enterprise-subsurface p-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-neutral-200">
                            {entry.author} · <span className="text-sky-400">{entry.action}</span>
                          </span>
                          <span className="text-neutral-500 tabular-nums">
                            {new Date(entry.timestamp).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed">{entry.note}</p>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Unified Ticket & Request List */}
      {combinedItems.length === 0 ? (
        <div className="enterprise-card p-8 text-center space-y-2">
          <div className="text-sm font-semibold text-neutral-200">
            No matching requests or tickets
          </div>
          <div className="text-xs text-neutral-400">
            All of your submitted service requests and IT tickets under {activeTenant.name} will appear here.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {combinedItems.map(entry => {
            const isSelected = selectedRecordId === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectRecord(entry.id)}
                className={`text-left enterprise-card p-4 space-y-2 transition-colors ${
                  isSelected ? 'border-sky-500/70 bg-sky-950/15' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {entry.kind === 'incident' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <Package className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    )}
                    <span className="font-mono-strict font-bold text-xs text-neutral-100">
                      {entry.id}
                    </span>
                  </div>
                  <MinimalStatus
                    status={entry.status}
                    variant={
                      entry.status === 'completed' ||
                      entry.status === 'resolved' ||
                      entry.status === 'closed'
                        ? 'emerald'
                        : entry.status === 'rejected'
                        ? 'red'
                        : 'amber'
                    }
                  />
                </div>

                <div className="text-sm font-semibold text-neutral-100 truncate">
                  {entry.title}
                </div>

                <div className="text-[11px] text-neutral-400 flex items-center justify-between gap-2">
                  {entry.kind === 'incident' ? (
                    <>
                      <span>Assignee: {entry.item.assignee}</span>
                      <span className="tabular-nums">
                        {entry.item.priority} · Updated{' '}
                        {new Date(entry.updatedAt).toLocaleDateString()}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="tabular-nums">
                        Stage {entry.item.currentStage} of 4
                      </span>
                      <span className="tabular-nums">
                        Est. {entry.item.deliveryEstimateDays}d delivery
                      </span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
