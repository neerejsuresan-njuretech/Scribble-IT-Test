import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useITSM } from '../../context/ITSMContext';
import { ArrowLeft, BookOpen, CheckCircle2, AlertTriangle } from 'lucide-react';
import { FadeInView } from '../../components/common/MotionPrimitives';

export const NewPortalTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const { createIncident, currentUser, kbArticles } = useITSM();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'software' | 'hardware' | 'network' | 'access'>('software');
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');

  const suggestedKb = useMemo(() => {
    const q = title.trim().toLowerCase();
    if (q.length < 3) return [];
    const tokens = q.split(/\s+/).filter(t => t.length >= 3);
    if (tokens.length === 0) return [];
    return kbArticles
      .filter(k => k.visibility === 'public')
      .filter(k => {
        const hay = `${k.title} ${k.category} ${k.tags.join(' ')} ${k.content}`.toLowerCase();
        return tokens.some(tok => hay.includes(tok));
      })
      .slice(0, 2);
  }, [title, kbArticles]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const created = createIncident({
      title: title.trim(),
      description: description.trim(),
      priority: urgency === 'high' ? 'P2' : urgency === 'medium' ? 'P3' : 'P4',
      category,
      requesterName: currentUser.name,
      requesterEmail: currentUser.email,
      urgency,
      impact: urgency === 'high' ? 'high' : 'medium',
      sourceChannel: 'portal',
    });

    navigate(`/portal?tab=requests&record=${encodeURIComponent(created.id)}`);
  };

  return (
    <FadeInView className="space-y-5 font-sans text-xs max-w-3xl mx-auto">
      {/* Page Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-neutral-500">
            <Link to="/portal" className="hover:text-neutral-300 transition-colors">
              Self-Service
            </Link>
            <span>&gt;</span>
            <span className="text-neutral-300 font-semibold">Report Issue</span>
          </div>
          <h1 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            <span>Report an IT Incident</span>
          </h1>
        </div>

        <Link
          to="/portal"
          className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 text-neutral-300 hover:text-white transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Portal</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="enterprise-card p-6 space-y-5">
        <div className="border-b border-neutral-800 pb-3 flex items-center justify-between">
          <div className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
            Incident Details
          </div>
          <span className="text-[11px] text-neutral-400">
            Submitter: <strong className="text-neutral-200">{currentUser.name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Issue Category *
            </label>
            <select
              value={category}
              onChange={e =>
                setCategory(e.target.value as 'software' | 'hardware' | 'network' | 'access')
              }
              className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none"
            >
              <option value="software">Software / Application Glitch</option>
              <option value="hardware">Laptop / Monitor Hardware</option>
              <option value="network">VPN / Wi-Fi / Internet</option>
              <option value="access">Account Credentials / MFA</option>
            </select>
          </div>

          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Urgency / Impact Level *
            </label>
            <select
              value={urgency}
              onChange={e => setUrgency(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none"
            >
              <option value="low">Low — General Inconvenience</option>
              <option value="medium">Medium — Work Hindered</option>
              <option value="high">High — Completely Blocked</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
            Brief Summary of What Happened *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Cannot connect to staging database via WireGuard VPN"
            className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2.5 text-sm focus:outline-none focus:border-sky-500"
          />
        </div>

        {suggestedKb.length > 0 && (
          <div className="p-3.5 rounded-lg border border-cyan-800/60 bg-cyan-950/20 space-y-2">
            <div className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Related Knowledge Articles</span>
            </div>
            <div className="space-y-1.5">
              {suggestedKb.map(kb => (
                <Link
                  key={kb.id}
                  to={`/portal?tab=knowledge&kb=${encodeURIComponent(kb.id)}`}
                  className="block p-2 rounded-md bg-neutral-900/80 hover:bg-neutral-900 border border-neutral-800 text-neutral-200 font-medium"
                >
                  {kb.id} · {kb.title}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
            Detailed Description & Error Messages
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Include any exact error messages, affected software, or steps to reproduce..."
            className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:outline-none focus:border-sky-500 resize-none leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-800 pt-4">
          <Link
            to="/portal"
            className="px-4 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold tracking-wide transition-colors inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Submit Ticket</span>
          </button>
        </div>
      </form>
    </FadeInView>
  );
};
