import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ANDROID_MOBILE_CONFIG,
  GITHUB_REPOSITORY_URL,
  PROJECT_IDENTITY,
  isDirectGitHubReleaseAssetUrl,
  parseGitHubAndroidRelease,
} from '../../src/config/openSourceConfig';
import {
  DOCUMENTATION_TOPICS,
  MODULE_DEEP_DIVES,
  ORIGIN_HOW_TIMELINE,
  ORIGIN_WHY_PILLARS,
  PORTAL_PAGE_DIRECTORY,
  ROLE_MATRIX,
  WEBSITE_FAQ,
  WEBSITE_ROADMAP,
} from '../../src/data/publicSiteContent';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

test('Official identity constants strictly enforce Njure Tech (formally Njure Group) & AGPL-3.0 wording', () => {
  assert.equal(PROJECT_IDENTITY.productName, 'SCRIBBLE-IT');
  assert.equal(PROJECT_IDENTITY.organization, 'Njure Tech');
  assert.equal(PROJECT_IDENTITY.organizationFull, 'Njure Tech (formally Njure Group)');
  assert.equal(PROJECT_IDENTITY.founderName, 'NEEREJ S SURESAN');
  assert.equal(PROJECT_IDENTITY.licenseSpdx, 'AGPL-3.0-only WITH Appstore-exception');

  // Ensure modernized public content never introduces forbidden capitalized "Formerly Njure Group"
  const filesToScan = [
    'index.html',
    'src/data/publicSiteContent.ts',
    'src/components/public/PublicSiteLayout.tsx',
    'src/components/public/ReleaseDownloadCenter.tsx',
    'src/pages/public/LandingWebsitePage.tsx',
    'src/pages/public/OriginStoryPage.tsx',
    'src/pages/public/FeaturesPage.tsx',
    'src/pages/public/DownloadsPage.tsx',
    'src/pages/public/DocsPage.tsx',
    'src/pages/public/OpenSourcePage.tsx',
  ];

  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.doesNotMatch(
      content,
      /Formerly Njure Group/,
      `${rel} must use lowercase "formally Njure Group"`
    );
  }
});

test('Public SEO files (robots.txt, sitemap.xml, index.html canonical/JSON-LD, bundled fonts) are valid', () => {
  const robots = fs.readFileSync(path.join(REPO_ROOT, 'public', 'robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(REPO_ROOT, 'public', 'sitemap.xml'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  const indexCss = fs.readFileSync(path.join(REPO_ROOT, 'src', 'index.css'), 'utf8');

  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /https:\/\/scribbleit\.njuregroup\.in\/sitemap\.xml/);
  assert.match(sitemap, /https:\/\/scribbleit\.njuregroup\.in\//);
  assert.match(sitemap, /\.in\/story\//);
  assert.match(sitemap, /\.in\/downloads\//);
  assert.match(sitemap, /\.in\/features\//);
  assert.match(sitemap, /\.in\/docs\//);
  assert.match(sitemap, /\.in\/open-source\//);

  assert.match(indexHtml, /<link rel="canonical" href="https:\/\/scribbleit\.njuregroup\.in\/" \/>/);
  assert.match(indexHtml, /"@type":\s*"SoftwareApplication"/);
  assert.match(indexHtml, /"operatingSystem":\s*"Web, Windows, macOS, Linux, Android"/);
  assert.doesNotMatch(indexHtml, /fonts\.googleapis\.com/, 'Render-blocking Google Fonts CDN should be removed');

  assert.match(indexCss, /@import "\.\.\/assets\/brand\/fonts\/fonts\.css"/);
  assert.match(indexCss, /--font-display:\s*'Manrope'/);
  assert.match(indexCss, /--brand-navy:\s*#0B1F3B/i);
  assert.match(indexCss, /--brand-blue:\s*#0A84FF/i);
});

test('Modular public route pages and App.tsx expose unauthenticated enterprise routes cleanly', () => {
  const appTsx = fs.readFileSync(path.join(REPO_ROOT, 'src', 'App.tsx'), 'utf8');
  assert.match(appTsx, /path="\/story"/);
  assert.match(appTsx, /path="\/about"/);
  assert.match(appTsx, /path="\/features"/);
  assert.match(appTsx, /path="\/features\/:moduleId"/);
  assert.match(appTsx, /path="\/downloads"/);
  assert.match(appTsx, /path="\/docs"/);
  assert.match(appTsx, /path="\/docs\/:topicId"/);
  assert.match(appTsx, /path="\/open-source"/);

  assert.ok(ORIGIN_WHY_PILLARS.length >= 4);
  assert.ok(ORIGIN_HOW_TIMELINE.length >= 6);
  assert.ok(PORTAL_PAGE_DIRECTORY.length >= 6);
  assert.ok(MODULE_DEEP_DIVES.length >= 12);
  assert.ok(DOCUMENTATION_TOPICS.length >= 17);
  assert.ok(DOCUMENTATION_TOPICS.some(t => t.id === 'why-scribble-it'));
  assert.ok(DOCUMENTATION_TOPICS.some(t => t.id === 'how-it-started'));
  assert.equal(ROLE_MATRIX.length, 4);
  assert.ok(WEBSITE_ROADMAP.length >= 8);
  assert.ok(WEBSITE_FAQ.length >= 5);

  const aiModule = MODULE_DEEP_DIVES.find(m => m.id === 'ai-advisory');
  assert.ok(aiModule);
  assert.equal(aiModule.status, 'Advisory Only');
});

test('Android release resolver strictly requires verified non-draft APK & SHA-256 digest', () => {
  const sha = 'b'.repeat(64);
  const apkUrl = `${GITHUB_REPOSITORY_URL}/releases/download/android-v1.0.0/SCRIBBLE-IT_1.0.0_android.apk`;
  const aabUrl = `${GITHUB_REPOSITORY_URL}/releases/download/android-v1.0.0/SCRIBBLE-IT_1.0.0_android.aab`;

  assert.equal(ANDROID_MOBILE_CONFIG.applicationId, 'in.njuretech.scribbleit');
  assert.equal(isDirectGitHubReleaseAssetUrl(apkUrl, GITHUB_REPOSITORY_URL, '.apk'), true);
  assert.equal(isDirectGitHubReleaseAssetUrl(aabUrl, GITHUB_REPOSITORY_URL, '.aab'), true);

  // Reject draft release & missing sha256 digest
  assert.equal(
    parseGitHubAndroidRelease([
      {
        tag_name: 'android-v1.0.0',
        draft: true,
        assets: [{ name: 'SCRIBBLE-IT_1.0.0_android.apk', size: 22_000_000, browser_download_url: apkUrl, digest: `sha256:${sha}` }],
      },
    ]),
    null
  );

  const unverified = parseGitHubAndroidRelease([
    {
      tag_name: 'android-v1.0.0',
      draft: false,
      assets: [{ name: 'SCRIBBLE-IT_1.0.0_android.apk', size: 22_000_000, browser_download_url: apkUrl }],
    },
  ]);
  assert.ok(unverified);
  assert.equal(unverified.availabilityStatus, 'In Development');

  const verified = parseGitHubAndroidRelease([
    {
      tag_name: 'android-v1.0.0',
      draft: false,
      html_url: `${GITHUB_REPOSITORY_URL}/releases/tag/android-v1.0.0`,
      assets: [
        { name: 'SCRIBBLE-IT_1.0.0_android.apk', size: 24_500_000, browser_download_url: apkUrl, digest: `sha256:${sha}` },
        { name: 'SCRIBBLE-IT_1.0.0_android.aab', size: 19_200_000, browser_download_url: aabUrl },
      ],
    },
  ]);
  assert.ok(verified);
  assert.equal(verified.availabilityStatus, 'Available');
  assert.equal(verified.version, '1.0.0');
  assert.equal(verified.apkSha256, sha);
  assert.equal(verified.apkUrl, apkUrl);
  assert.equal(verified.aabUrl, aabUrl);
});

test('Theme-aware SVG wordmarks pair light-text logo with dark theme and dark-text logo with light theme', () => {
  const lightTextSvg = fs.readFileSync(
    path.join(REPO_ROOT, 'assets/brand/logos/transparent/scribble-it-horizontal-transparent-light-text.svg'),
    'utf8'
  );
  const darkTextSvg = fs.readFileSync(
    path.join(REPO_ROOT, 'assets/brand/logos/transparent/scribble-it-horizontal-transparent-dark-text.svg'),
    'utf8'
  );
  assert.match(lightTextSvg, /fill="#F5F8FF"/i);
  assert.match(darkTextSvg, /fill="#0B1F3B"/i);

  for (const rel of [
    'src/components/public/PublicSiteLayout.tsx',
    'src/pages/public/LandingWebsitePage.tsx',
    'src/pages/public/OriginStoryPage.tsx',
  ]) {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.match(
      content,
      /theme === 'dark'\s*\?\s*BRAND_ASSETS\.logoHorizontalLightTextSvg\s*:\s*BRAND_ASSETS\.logoHorizontalDarkTextSvg/,
      `${rel} must render light-text SVG in dark mode and dark-text SVG in light mode`
    );
  }
});
