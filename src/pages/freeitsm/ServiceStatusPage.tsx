import React, { useState } from 'react';
import { useITSM } from '../../context/ITSMContext';
import { ComponentHealth, ServiceStatusComponent } from '../../types/itsm';
import { Activity, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { FadeInView } from '../../components/common/MotionPrimitives';
import { SERVER_MODE } from '../../lib/serverMode';

const GROUPS: ServiceStatusComponent['group'][] = ['Core Platform', 'Network & Edge', 'Identity & Auth', 'Customer Portal'];

export const ServiceStatusPage: React.FC = () => {
  const { activeTenant, statusComponents, createStatusComponent, updateComponentHealth, hasPermission } = useITSM();
  const [autoIncident, setAutoIncident] = useState(true);
  const [name, setName] = useState('');
  const [group, setGroup] = useState(GROUPS[0]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createStatusComponent({ name: name.trim(), group });
    setName('');
  };

  const operationalCount = statusComponents.filter(c => c.status === 'operational').length;

  const getHealthMeta = (status: ComponentHealth) => {
    switch (status) {
      case 'operational': return { label: 'OPERATIONAL', cls: 'text-emerald-400', Icon: CheckCircle2 };
      case 'degraded': return { label: 'DEGRADED', cls: 'text-amber-400', Icon: AlertTriangle };
      case 'partial_outage': return { label: 'PARTIAL OUTAGE', cls: 'text-orange-400', Icon: AlertTriangle };
      case 'major_outage': return { label: 'MAJOR OUTAGE', cls: 'text-rose-400', Icon: XCircle };
    }
  };

  return (
    <FadeInView className="space-y-6 font-sans text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <div className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">{activeTenant.name} · Public &amp; Internal Service Status</div>
          <h1 className="text-xl font-bold text-neutral-100 mt-0.5 flex items-center gap-3">
            <Activity className="w-5 h-5 text-sky-400" />
            <span>Service Status Page</span>
            <span className="text-xs font-normal text-neutral-400 tabular-nums">
              {operationalCount}/{statusComponents.length} Components Nominal
            </span>
          </h1>
        </div>
        <label className="flex items-center gap-2 text-neutral-300 cursor-pointer enterprise-subsurface px-3 py-2">
          <input type="checkbox" checked={autoIncident} onChange={e => setAutoIncident(e.target.checked)} className="accent-sky-500" />
          <span>Auto-open Incident on Outage</span>
        </label>
      </div>

      {SERVER_MODE && hasPermission('incidents:write') && (
        <form onSubmit={handleAdd} className="enterprise-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="space-y-1 text-neutral-400">
            <span>Service name</span>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={160}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-neutral-100"
            />
          </label>
          <label className="space-y-1 text-neutral-400">
            <span>Group</span>
            <select
              value={group}
              onChange={e => setGroup(e.target.value as ServiceStatusComponent['group'])}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-neutral-100"
            >
              {GROUPS.map(g => <option key={g}>{g}</option>)}
            </select>
          </label>
          <button type="submit" className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold">
            Add service
          </button>
        </form>
      )}

      <div className="enterprise-card overflow-hidden divide-y divide-neutral-900">
        {statusComponents.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">
            No service status components registered for {activeTenant.name}.
          </div>
        ) : (
          statusComponents.map(comp => {
            const meta = getHealthMeta(comp.status);
            const Icon = meta.Icon;
            return (
              <div key={comp.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-neutral-900/30 transition-colors">
                <div className="space-y-1">
                  <div className="text-[11px] text-neutral-500">
                    {comp.group} · <span className="font-mono-strict tabular-nums">{comp.id}</span>
                    {comp.linkedIncidentId ? <> · Linked: <span className="font-mono-strict tabular-nums">{comp.linkedIncidentId}</span></> : ''}
                  </div>
                  <div className="font-semibold text-sm text-neutral-100 flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${meta.cls}`} />
                    <span>{comp.name}</span>
                  </div>
                  <div className="text-neutral-400 tabular-nums">
                    Uptime: {comp.uptimePct.toFixed(2)}% · Latency: {comp.latencyMs}ms · Status: <span className={`font-semibold ${meta.cls}`}>{meta.label}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {(['operational', 'degraded', 'partial_outage', 'major_outage'] as ComponentHealth[]).map(st => (
                    <button
                      key={st}
                      onClick={() => updateComponentHealth(comp.id, st, autoIncident)}
                      className={`px-2.5 py-1.5 rounded-lg border uppercase text-[10px] transition-colors ${
                        comp.status === st
                          ? 'border-sky-500/60 bg-neutral-800 text-white font-semibold'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-500 hover:text-neutral-200'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </FadeInView>
  );
};
