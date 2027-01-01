import React from 'react';
import { useLocation } from 'react-router-dom';
import { isBrowserOnlyPath } from '../../lib/serverMode';

/** Tells people when a page's records stay in their browser and are not saved on the server. */
export const BrowserOnlyNotice: React.FC = () => {
  const { pathname } = useLocation();
  if (!isBrowserOnlyPath(pathname)) return null;
  return (
    <div role="note" className="mb-4 rounded-lg border border-amber-800 bg-amber-950/40 px-4 py-3 text-xs text-amber-200">
      What you add on this page is saved in this browser only. It is not on the server yet, so other people and
      other devices will not see it, and it is not in the backups.
    </div>
  );
};

export const ServerDataPage: React.FC = () => (
  <div className="enterprise-card p-8 font-sans text-xs space-y-3 max-w-xl mx-auto mt-10">
    <h2 className="text-base font-bold text-neutral-100">Your data is on this server</h2>
    <p className="text-neutral-400 leading-relaxed">
      Accounts, companies, incidents, requests, problems, changes, assets, stock, licences and articles are in this
      server's PostgreSQL database. It is backed up every day by the server itself.
    </p>
    <p className="text-neutral-400 leading-relaxed">
      Restoring a backup is done on the server, not on this page.
    </p>
  </div>
);
