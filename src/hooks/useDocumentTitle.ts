import { useEffect } from 'react';
import { PROJECT_IDENTITY } from '../config/openSourceConfig';

interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalHash?: string;
}

export function useDocumentTitle({ title, description, canonicalHash }: SeoMetaOptions): void {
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
      const suffix = canonicalHash ? `/#${canonicalHash}` : '/';
      canonicalEl.setAttribute('href', `${base}${suffix}`);
    }
  }, [title, description, canonicalHash]);
}
