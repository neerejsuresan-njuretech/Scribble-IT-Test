import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Check, Copy, ExternalLink, Search } from 'lucide-react';
import { GITHUB_REPOSITORY_URL } from '../../config/openSourceConfig';
import { DOCUMENTATION_TOPICS } from '../../data/publicSiteContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';

export const DocsPage: React.FC = () => {
  const { topicId } = useParams<{ topicId?: string }>();
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const normalizedTopicId = topicId === 'android-mobile' ? 'android' : topicId;
  const activeTopic =
    DOCUMENTATION_TOPICS.find(t => t.id === normalizedTopicId) || DOCUMENTATION_TOPICS[0];

  useDocumentTitle({
    title: `${activeTopic.title} — SCRIBBLE-IT Documentation`,
    description: activeTopic.summary,
    canonicalHash: normalizedTopicId ? `/docs/${activeTopic.id}` : '/docs',
  });

  const categories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? DOCUMENTATION_TOPICS.filter(
          t =>
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            t.bullets.some(b => b.toLowerCase().includes(q))
        )
      : DOCUMENTATION_TOPICS;

    const map = new Map<string, typeof DOCUMENTATION_TOPICS>();
    for (const topic of filtered) {
      const existing = map.get(topic.category) || [];
      existing.push(topic);
      map.set(topic.category, existing);
    }
    return Array.from(map.entries());
  }, [searchQuery]);

  const copySnippet = async () => {
    if (!activeTopic.codeSnippet) return;
    try {
      await navigator.clipboard.writeText(activeTopic.codeSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <PublicSiteLayout>
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sidebar */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#22D3EE]">
                  Documentation Portal
                </div>
                <h1 className="text-2xl font-display font-bold text-neutral-100">
                  Architecture &amp; Operator Guides
                </h1>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search docs (e.g. Android, RLS, JWT)..."
                  aria-label="Search documentation topics"
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-neutral-900 border border-neutral-800 rounded-md text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <nav
                aria-label="Documentation Topics"
                className="border border-neutral-800 bg-neutral-950 rounded-lg p-3 space-y-4 max-h-[65vh] overflow-y-auto"
              >
                {categories.length === 0 ? (
                  <p className="text-xs text-neutral-500 p-2">
                    No matching documentation topics found.
                  </p>
                ) : (
                  categories.map(([cat, items]) => (
                    <div key={cat} className="space-y-1">
                      <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        {cat}
                      </div>
                      {items.map(topic => {
                        const isSelected = topic.id === activeTopic.id;
                        return (
                          <Link
                            key={topic.id}
                            to={`/docs/${topic.id}`}
                            className={`block px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#0A84FF] text-white font-semibold'
                                : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                            }`}
                          >
                            {topic.title}
                          </Link>
                        );
                      })}
                    </div>
                  ))
                )}
              </nav>
            </aside>

            {/* Active Documentation Reader */}
            <article className="lg:col-span-8 border border-neutral-800 bg-neutral-950 rounded-lg p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-800">
                <div className="inline-flex items-center gap-2 text-xs text-[#22D3EE] font-semibold">
                  <BookOpen className="w-4 h-4" />
                  <span>{activeTopic.category}</span>
                </div>
                {activeTopic.repoDocPath && (
                  <a
                    href={`${GITHUB_REPOSITORY_URL}/blob/main/${activeTopic.repoDocPath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-neutral-300 hover:text-white inline-flex items-center gap-1.5"
                  >
                    <span>Source: {activeTopic.repoDocPath}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-neutral-100">
                  {activeTopic.title}
                </h2>
                <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
                  {activeTopic.summary}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Key Implementation &amp; Operational Notes
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-300 leading-relaxed">
                  {activeTopic.bullets.map(bullet => (
                    <li
                      key={bullet}
                      className="p-3 border border-neutral-800/80 bg-neutral-900/40 rounded-md"
                    >
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>

              {activeTopic.codeSnippet && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span className="font-semibold text-neutral-200">CLI / Configuration</span>
                    <button
                      type="button"
                      onClick={copySnippet}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 border border-neutral-800 bg-neutral-900 rounded-md text-xs font-mono text-neutral-200 overflow-x-auto leading-relaxed">
                    <code>{activeTopic.codeSnippet}</code>
                  </pre>
                </div>
              )}
            </article>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
