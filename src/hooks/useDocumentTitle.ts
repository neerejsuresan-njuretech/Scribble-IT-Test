import { useEffect } from 'react';
import { PROJECT_IDENTITY } from '../config/openSourceConfig';

interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalHash?: string;
}

/** The title and description of the page being drawn. The build reads this when it writes each public page to a file. */
export const drawnPage: { meta?: SeoMetaOptions } = {};

export function useDocumentTitle({ title, description, canonicalHash }: SeoMetaOptions): void {
  if (typeof window === 'undefined') drawnPage.meta = { title, description, canonicalHash };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = title;

    const updateMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) {
        el.setAttribute('content', content);
      }
    };

    updateMeta('meta[name="description"]', description);
    updateMeta('meta[property="og:title"]', title);
    updateMeta('meta[property="og:description"]', description);
    updateMeta('meta[name="twitter:title"]', title);
    updateMeta('meta[name="twitter:description"]', description);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      const base = PROJECT_IDENTITY.officialWebsiteUrl.replace(/\/+$/, '');
      // Search engines ignore everything after #, so point them at the page's own file.
      const suffix = canonicalHash && canonicalHash !== '/' ? `${canonicalHash.replace(/\/+$/, '')}/` : '/';
      canonicalEl.setAttribute('href', `${base}${suffix}`);
    }
  }, [title, description, canonicalHash]);
}
