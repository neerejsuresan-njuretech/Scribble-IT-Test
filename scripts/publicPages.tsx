// Draws the public pages as plain HTML, so search engines, AI tools and link previews can read them without running scripts.
import { renderToString } from 'react-dom/server';
import { Route, Routes, StaticRouter } from 'react-router-dom';
import { ITSMProvider } from '../src/context/ITSMContext';
import { DOCUMENTATION_TOPICS, MODULE_DEEP_DIVES } from '../src/data/publicSiteContent';
import { drawnPage } from '../src/hooks/useDocumentTitle';
import { DocsPage } from '../src/pages/public/DocsPage';
import { DownloadsPage } from '../src/pages/public/DownloadsPage';
import { FeaturesPage } from '../src/pages/public/FeaturesPage';
import { LandingWebsitePage } from '../src/pages/public/LandingWebsitePage';
import { OpenSourcePage } from '../src/pages/public/OpenSourcePage';
import { OriginStoryPage } from '../src/pages/public/OriginStoryPage';
import { PricingPage } from '../src/pages/public/PricingPage';

export const paths = [
  '/', '/features', '/pricing', '/downloads', '/docs', '/open-source', '/story',
  ...MODULE_DEEP_DIVES.map((module) => `/features/${module.id}`),
  ...DOCUMENTATION_TOPICS.map((topic) => `/docs/${topic.id}`),
];
export const modules = MODULE_DEEP_DIVES.map(({ id, name, summary }) => ({ id, name, summary }));
export const topics = DOCUMENTATION_TOPICS.map(({ id, title, summary }) => ({ id, title, summary }));

export function draw(path: string) {
  drawnPage.meta = undefined;
  const body = renderToString(
    <ITSMProvider>
      <StaticRouter location={path}>
        <Routes>
          <Route path="/" element={<LandingWebsitePage />} />
          <Route path="/story" element={<OriginStoryPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/features/:moduleId" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/downloads" element={<DownloadsPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/docs/:topicId" element={<DocsPage />} />
          <Route path="/open-source" element={<OpenSourcePage />} />
        </Routes>
      </StaticRouter>
    </ITSMProvider>,
  );
  return { body, meta: drawnPage.meta };
}
