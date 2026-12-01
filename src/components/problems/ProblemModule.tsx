import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useITSM } from '../../context/ITSMContext';
import { Problem, ProblemStatus } from '../../types/itsm';
import { MinimalStatus } from '../common/DotMatrixDisplay';
import { AlertCircle, BookOpen, Link as LinkIcon, Plus, CheckCircle2, ShieldAlert } from 'lucide-react';
import { FadeInView } from '../common/MotionPrimitives';

interface ProblemModuleProps {
  onOpenCreate?: () => void;
}

export const ProblemModule: React.FC<ProblemModuleProps> = ({ onOpenCreate }) => {
  const navigate = useNavigate();
  const { problems, updateProblem, setActiveTab } = useITSM();
  const [selectedId, setSelectedId] = useState<string>(problems[0]?.id || '');
  const [activeTabSub, setActiveTabSub] = useState<'all' | 'kedb'>('all');

  const selectedProblem = problems.find(p => p.id === selectedId) || problems[0];

  const displayedProblems = activeTabSub === 'kedb'
    ? problems.filter(p => p.isKnownError)
    : problems;

  return (
    <FadeInView className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <div className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
            Njure Tech · <span className="text-sky-400 font-mono-strict">problem</span>
          </div>
          <h1 className="text-xl font-bold text-neutral-100 flex items-center gap-3 tracking-tight">
            <span>Problems &amp; KEDB</span>
            <span className="text-xs font-normal text-neutral-500 font-mono-strict tabular-nums">({problems.length} Records)</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-neutral-800 bg-neutral-900/60 p-0.5 text-xs">
            <button
              onClick={() => setActiveTabSub('all')}
              className={`px-3 py-1 transition-colors ${activeTabSub === 'all' ? 'bg-neutral-800 text-neutral-100 font-semibold' : 'text-neutral-400'}`}
            >
              All Investigations
            </button>
            <button
              onClick={() => setActiveTabSub('kedb')}
              className={`px-3 py-1 transition-colors ${activeTabSub === 'kedb' ? 'bg-neutral-800 text-amber-400 font-bold' : 'text-neutral-400'}`}
            >
              Known Error DB (KEDB)
            </button>
          </div>
          <button
            onClick={() => onOpenCreate ? onOpenCreate() : navigate('/problems/new')}
            className="px-4 py-2 text-xs font-bold tracking-wider bg-rose-600 text-white hover:bg-rose-500 transition-colors flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Investigation</span>
          </button>
        </div>
      </div>

      {/* Grid: Problem Master-Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 enterprise-card divide-y divide-neutral-800 max-h-[750px] overflow-y-auto">
          {displayedProblems.map(prob => {
            const isSelected = selectedProblem?.id === prob.id;
            return (
              <div
                key={prob.id}
                onClick={() => setSelectedId(prob.id)}
                className={`p-4 transition-colors cursor-pointer space-y-2 ${
                  isSelected ? 'bg-neutral-900 border-l-2 border-l-rose-500' : 'hover:bg-neutral-900/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold font-mono-strict tabular-nums text-neutral-200">{prob.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className={prob.severity === 'critical' ? 'text-rose-500 font-semibold' : prob.severity === 'high' ? 'text-amber-500 font-semibold' : 'text-neutral-400'}>
                      {prob.severity.toUpperCase()}
                    </span>
                    {prob.isKnownError && (
                      <span className="text-[10px] text-amber-400 font-semibold">· KEDB</span>
                    )}
                  </div>
                  <MinimalStatus
                    status={prob.status}
                    variant={prob.status === 'root_cause_identified' ? 'amber' : prob.status === 'closed' ? 'emerald' : 'neutral'}
                  />
                </div>

                <div className="text-xs font-medium text-neutral-200 line-clamp-2">
                  {prob.title}
                </div>

                <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1">
                  <span>Owner: {prob.owner}</span>
                  <span className="font-mono-strict tabular-nums">{prob.linkedIncidentIds.length} Linked Incidents</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Detail */}
        {selectedProblem ? (
          <div className="lg:col-span-7 enterprise-card p-6 space-y-6">
            <div className="space-y-3 border-b border-neutral-800 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-neutral-400">
                  <span className="text-base font-bold font-mono-strict tabular-nums text-neutral-100">{selectedProblem.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-400 font-bold uppercase">{selectedProblem.severity} SEVERITY</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-neutral-500">Status:</span>
                  <select
                    value={selectedProblem.status}
                    onChange={e => updateProblem(selectedProblem.id, { status: e.target.value as ProblemStatus })}
                    className="bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs px-2.5 py-1.5 focus:outline-none"
                  >
                    <option value="investigating">Investigating</option>
                    <option value="root_cause_identified">Root Cause Identified</option>
                    <option value="workaround_published">Workaround Published</option>
                    <option value="change_requested">Change Requested</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <h2 className="text-lg font-bold text-neutral-100">
                {selectedProblem.title}
              </h2>

              <p className="text-xs text-neutral-300 enterprise-subsurface p-3 leading-relaxed">
                {selectedProblem.description}
              </p>
            </div>

            {/* Root Cause Analysis & Workaround Blocks */}
            <div className="space-y-4">
              <div className="p-4 enterprise-subsurface space-y-2">
                <div className="text-xs uppercase text-neutral-400 flex items-center gap-2 font-bold">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Root Cause Analysis (RCA)</span>
                </div>
                <p className="text-xs text-neutral-200 leading-relaxed">
                  {selectedProblem.rootCauseAnalysis || 'Investigation in progress. Hardware diagnostics and log telemetry being parsed.'}
                </p>
              </div>

              <div className="p-4 enterprise-subsurface space-y-2">
                <div className="text-xs uppercase text-neutral-400 flex items-center gap-2 font-bold">
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  <span>Documented Workaround (1st Line Support)</span>
                </div>
                <p className="text-xs text-neutral-200 leading-relaxed">
                  {selectedProblem.workaround || 'No immediate workaround available. Escalated to Tier 3 engineering.'}
                </p>
              </div>

              <div className="p-4 enterprise-subsurface space-y-2">
                <div className="text-xs uppercase text-neutral-400 flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Permanent Solution Architecture</span>
                </div>
                <p className="text-xs text-neutral-200 leading-relaxed">
                  {selectedProblem.permanentSolution || 'Pending release in upcoming infrastructure sprint.'}
                </p>
              </div>
            </div>

            {/* Linked Entities (Incidents & Change RFC) */}
            <div className="border-t border-neutral-800 pt-4 space-y-3 text-xs">
              <div className="text-neutral-400 font-semibold uppercase tracking-wider text-[11px]">Linked ITIL Entities</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 enterprise-subsurface space-y-1.5">
                  <span className="text-neutral-500 text-[10px] font-semibold uppercase">Associated Incidents</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedProblem.linkedIncidentIds.map(incId => (
                      <span key={incId} className="px-2 py-0.5 rounded border border-neutral-700 bg-neutral-900 text-neutral-300 font-mono-strict text-[11px]">
                        {incId}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 enterprise-subsurface space-y-1.5">
                  <span className="text-neutral-500 text-[10px] font-semibold uppercase">Remedy Change Request (RFC)</span>
                  <div className="pt-1">
                    {selectedProblem.linkedChangeId ? (
                      <button
                        onClick={() => setActiveTab('changes')}
                        className="text-rose-400 font-bold hover:underline flex items-center gap-1"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>{selectedProblem.linkedChangeId} (Inspect CAB RFC)</span>
                      </button>
                    ) : (
                      <span className="text-neutral-600">No Change Request linked</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 enterprise-card p-10 text-center space-y-3 text-neutral-500 text-xs">
            <div>No problem records logged yet.</div>
            <button
              onClick={() => onOpenCreate ? onOpenCreate() : navigate('/problems/new')}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold"
            >
              + Log Problem RCA
            </button>
          </div>
        )}
      </div>
    </FadeInView>
  );
};
