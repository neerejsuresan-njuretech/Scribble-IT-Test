import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Package,
  Activity,
  ShieldAlert,
  GitPullRequest,
  Radio,
  ArrowRight,
  Inbox,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { ENTERPRISE_EASE } from './MotionPrimitives';

interface NotificationItem {
  id: string;
  category: 'Ticket Update' | 'Service Request' | 'Service Status' | 'Approval' | 'CAB Review' | 'War Room' | 'IAM Security' | 'Platform Sync';
  title: string;
  description: string;
  timestamp: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  path: string;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recent';
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
}

export const NotificationCenter: React.FC = () => {
  const navigate = useNavigate();
  const {
    role,
    authSession,
    currentUser,
    activeTenant,
    isSuperAdmin,
    isIamPortal,
    incidents,
    requests,
    changes,
    statusComponents,
    warRooms,
    deviceEnrollmentCodes,
    authAccounts,
    cloudSyncStatus,
    canApproveRequestStage,
  } = useITSM();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const storageKey = `scribble_read_notifs_${(authSession?.email || currentUser.email || 'anon').toLowerCase()}_${activeTenant.id}`;

  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setReadIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(readIds.slice(-150)));
    } catch {
      // ignore storage quota errors
    }
  }, [readIds, storageKey]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];
    const emailLower = currentUser.email.toLowerCase();
    const nameLower = currentUser.name.toLowerCase();

    if (role === 'customer') {
      // End-User Self-Service notifications: own incidents, requests, and service status alerts
      const myIncidents = incidents.filter(
        i => i.requesterEmail.toLowerCase() === emailLower || i.requesterName.toLowerCase() === nameLower
      );
      myIncidents.slice(0, 8).forEach(inc => {
        const latestAct = inc.activityLog[0];
        const statusText =
          inc.status === 'resolved'
            ? 'Resolved — feedback requested'
            : inc.status === 'in_progress'
            ? `In progress with ${inc.assignee}`
            : inc.status === 'pending'
            ? 'Awaiting your update'
            : `Assigned to ${inc.assignee}`;
        list.push({
          id: `inc-${inc.id}-${inc.updatedAt}`,
          category: 'Ticket Update',
          title: `${inc.id} · ${inc.title}`,
          description: latestAct ? `${latestAct.author}: ${latestAct.note}` : statusText,
          timestamp: inc.updatedAt || inc.createdAt,
          severity: inc.status === 'resolved' ? 'success' : inc.status === 'pending' ? 'warning' : 'info',
          path: `/portal?tab=requests&record=${encodeURIComponent(inc.id)}`,
        });
      });

      const myRequests = requests.filter(
        r => r.requesterEmail.toLowerCase() === emailLower || r.requesterName.toLowerCase() === nameLower
      );
      myRequests.slice(0, 8).forEach(req => {
        const stage = req.approvals[Math.max(0, req.currentStage - 1)];
        list.push({
          id: `req-${req.id}-${req.status}-${req.currentStage}`,
          category: 'Service Request',
          title: `${req.id} · ${req.catalogItemName}`,
          description:
            req.status === 'completed'
              ? 'Request fulfilled and completed.'
              : req.status === 'rejected'
              ? 'Request was declined during review.'
              : `Stage ${req.currentStage} of 4 · ${stage ? stage.role : 'Processing'}`,
          timestamp: req.createdAt,
          severity: req.status === 'completed' ? 'success' : req.status === 'rejected' ? 'critical' : 'info',
          path: `/portal?tab=requests&record=${encodeURIComponent(req.id)}`,
        });
      });

      statusComponents
        .filter(c => c.status !== 'operational')
        .forEach(c => {
          list.push({
            id: `status-${c.id}-${c.status}`,
            category: 'Service Status',
            title: `${c.name} (${c.status.replace('_', ' ').toUpperCase()})`,
            description: `${c.group} · Latency ${c.latencyMs}ms`,
            timestamp: c.updatedAt,
            severity: c.status === 'major_outage' ? 'critical' : 'warning',
            path: '/status',
          });
        });
    } else {
      // Employee Operations, IAM & Super Admin notifications
      if (isIamPortal || isSuperAdmin) {
        deviceEnrollmentCodes
          .filter(c => c.status === 'active')
          .slice(0, 4)
          .forEach(code => {
            list.push({
              id: `enroll-${code.id}-${code.status}`,
              category: 'IAM Security',
              title: `Active MDM Enrollment Code · ${code.code}`,
              description: `${code.assignedEmployeeName || code.assignedEmail || 'Unassigned'} · Expires ${new Date(code.expiresAt).toLocaleDateString()}`,
              timestamp: code.createdAt,
              severity: 'info',
              path: '/iam',
            });
          });

        authAccounts
          .filter(a => a.status === 'suspended' && (!a.tenantId || a.tenantId === activeTenant.id))
          .slice(0, 3)
          .forEach(acc => {
            list.push({
              id: `susp-${acc.id}`,
              category: 'IAM Security',
              title: `Suspended Identity · ${acc.name}`,
              description: `${acc.email} · Review identity lifecycle state`,
              timestamp: acc.createdAt,
              severity: 'warning',
              path: '/iam',
            });
          });
      }

      if (!isIamPortal || isSuperAdmin) {
        warRooms
          .filter(w => w.status === 'active')
          .slice(0, 3)
          .forEach(w => {
            list.push({
              id: `war-${w.id}`,
              category: 'War Room',
              title: `${w.severity} Bridge Active · ${w.title}`,
              description: `Commander: ${w.commander} · Incident ${w.incidentId}`,
              timestamp: w.startedAt,
              severity: 'critical',
              path: '/war-room',
            });
          });

        incidents
          .filter(i => (i.priority === 'P1' || i.priority === 'P2') && i.status !== 'closed' && i.status !== 'resolved')
          .slice(0, 5)
          .forEach(inc => {
            list.push({
              id: `ops-inc-${inc.id}-${inc.status}`,
              category: 'Ticket Update',
              title: `${inc.priority} · ${inc.id} · ${inc.title}`,
              description: `Assignee: ${inc.assignee} · Status: ${inc.status.replace('_', ' ')}`,
              timestamp: inc.updatedAt || inc.createdAt,
              severity: inc.priority === 'P1' ? 'critical' : 'warning',
              path: '/incidents',
            });
          });

        requests
          .filter(r => r.status !== 'completed' && r.status !== 'rejected')
          .forEach(req => {
            const pendingStage = req.approvals.find(a => a.status === 'pending');
            if (pendingStage && canApproveRequestStage(pendingStage, req.requesterEmail).allowed) {
              list.push({
                id: `apr-${req.id}-${pendingStage.role}`,
                category: 'Approval',
                title: `Approval Needed · ${req.id}`,
                description: `${req.catalogItemName} · Stage: ${pendingStage.role}`,
                timestamp: req.createdAt,
                severity: 'warning',
                path: '/requests',
              });
            }
          });

        changes
          .filter(c => c.status === 'cab_review')
          .slice(0, 3)
          .forEach(chg => {
            list.push({
              id: `cab-${chg.id}`,
              category: 'CAB Review',
              title: `CAB Review Pending · ${chg.id}`,
              description: `${chg.title} · Risk: ${chg.riskScore.toUpperCase()}`,
              timestamp: chg.updatedAt || chg.createdAt,
              severity: chg.riskScore === 'critical' || chg.riskScore === 'high' ? 'warning' : 'info',
              path: '/changes',
            });
          });

        statusComponents
          .filter(c => c.status !== 'operational')
          .slice(0, 3)
          .forEach(c => {
            list.push({
              id: `ops-stat-${c.id}-${c.status}`,
              category: 'Service Status',
              title: `${c.name} · ${c.status.replace('_', ' ').toUpperCase()}`,
              description: `${c.group} · Uptime ${c.uptimePct}%`,
              timestamp: c.updatedAt,
              severity: c.status === 'major_outage' ? 'critical' : 'warning',
              path: '/status',
            });
          });
      }

      if (isSuperAdmin && cloudSyncStatus === 'error') {
        list.push({
          id: `sync-err-${activeTenant.id}`,
          category: 'Platform Sync',
          title: 'Cloud Database Sync Attention Required',
          description: 'Review backend connectivity or synchronization logs in Database & Sync.',
          timestamp: new Date().toISOString(),
          severity: 'warning',
          path: '/database',
        });
      }
    }

    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 14);
  }, [
    role,
    currentUser,
    activeTenant.id,
    isSuperAdmin,
    isIamPortal,
    incidents,
    requests,
    changes,
    statusComponents,
    warRooms,
    deviceEnrollmentCodes,
    authAccounts,
    cloudSyncStatus,
    canApproveRequestStage,
  ]);

  const unreadCount = useMemo(
    () => notifications.filter(n => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const markRead = (id: string) => {
    setReadIds(prev => (prev.includes(id) ? prev : [...prev, id]));
  };

  const markAllRead = () => {
    setReadIds(prev => Array.from(new Set([...prev, ...notifications.map(n => n.id)])));
  };

  const renderIcon = (item: NotificationItem) => {
    switch (item.category) {
      case 'War Room':
        return <Radio className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'Service Request':
      case 'Approval':
        return <Package className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'CAB Review':
        return <GitPullRequest className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'IAM Security':
        return <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'Service Status':
        return <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      default:
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
    }
  };

  const severityDot = (sev: NotificationItem['severity']) => {
    if (sev === 'critical') return 'bg-rose-500';
    if (sev === 'warning') return 'bg-amber-400';
    if (sev === 'success') return 'bg-emerald-400';
    return 'bg-sky-400';
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notification Center"
        className={`relative min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:min-w-[34px] px-2 py-1.5 rounded-lg border flex items-center justify-center transition-colors ${
          isOpen
            ? 'border-sky-500/60 bg-sky-950/40 text-sky-300'
            : 'border-neutral-800 bg-neutral-900/90 text-neutral-300 hover:bg-neutral-800 hover:text-white'
        }`}
      >
        <Bell className="w-3.5 h-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-sky-500 text-white text-[9px] font-bold tabular-nums flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: ENTERPRISE_EASE }}
            className="absolute right-0 mt-1.5 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-xl bg-neutral-950 border border-neutral-800 shadow-2xl z-50 overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-neutral-800 bg-neutral-900/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-neutral-100">Notifications</span>
                <span className="text-[11px] text-neutral-500 tabular-nums">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </span>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[11px] text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="max-h-[24rem] overflow-y-auto divide-y divide-neutral-900">
              {notifications.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <Inbox className="w-6 h-6 text-neutral-500 mx-auto" />
                  <div className="text-xs font-semibold text-neutral-300">No Active Alerts</div>
                  <div className="text-[11px] text-neutral-500">
                    Your workspace notifications for {activeTenant.name} will appear here.
                  </div>
                </div>
              ) : (
                notifications.map(item => {
                  const isUnread = !readIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markRead(item.id);
                        setIsOpen(false);
                        navigate(item.path);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-start gap-2.5 ${
                        isUnread
                          ? 'bg-sky-950/15 hover:bg-neutral-900/80'
                          : 'hover:bg-neutral-900/60 opacity-80'
                      }`}
                    >
                      <div className="mt-0.5 flex flex-col items-center gap-1.5">
                        {renderIcon(item)}
                        {isUnread && <span className={`w-1.5 h-1.5 rounded-full ${severityDot(item.severity)}`} />}
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-500">
                          <span className="font-semibold uppercase tracking-wider">{item.category}</span>
                          <span className="tabular-nums shrink-0">{formatRelativeTime(item.timestamp)}</span>
                        </div>
                        <div className="text-xs font-semibold text-neutral-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-neutral-400 line-clamp-2 leading-snug">
                          {item.description}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-neutral-600 shrink-0 mt-1" />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
