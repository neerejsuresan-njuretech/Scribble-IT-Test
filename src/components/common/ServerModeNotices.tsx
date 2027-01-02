import React from 'react';

export const ServerDataPage: React.FC = () => (
  <div className="enterprise-card p-8 font-sans text-xs space-y-3 max-w-xl mx-auto mt-10">
    <h2 className="text-base font-bold text-neutral-100">Your data is on this server</h2>
    <p className="text-neutral-400 leading-relaxed">
      Everything you save on these pages is in this server's PostgreSQL database, and the files you attach to
      incidents are on its disk. Other people in your company see it, as far as their role allows, and so do your
      other devices. The server makes a backup of both every day.
    </p>
    <p className="text-neutral-400 leading-relaxed">
      This browser keeps only your sign-in, until you close the tab, and the light or dark look you picked.
    </p>
    <p className="text-neutral-400 leading-relaxed">
      Restoring a backup is done on the server, not on this page.
    </p>
  </div>
);
