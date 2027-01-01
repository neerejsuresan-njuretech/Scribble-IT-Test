// Runs after the build. Writes each public page to its own file in dist/, plus sitemap.xml and llms.txt.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { draw, modules, paths, topics } from '../node_modules/.pages/publicPages.js';
const site = 'https://scribbleit.njuregroup.in', built = readFileSync('dist/index.html', 'utf8'), today = new Date().toISOString().slice(0, 10);
// Google AdSense goes on the website only. The desktop apps use this same build, so deploy-pages.yml sets ADSENSE_CLIENT and they do not.
const client = process.env.ADSENSE_CLIENT, template = client ? built.replace('</head>', () => `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}"\n     crossorigin="anonymous"></script>\n  </head>`) : built;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const put = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
const address = (path) => (path === '/' ? '/' : path + '/');
for (const path of paths) {
  const { body, meta } = draw(path);
  if (!meta || body.length < 4000) throw new Error('This page came out empty: ' + path);
  const url = site + address(path), up = '../'.repeat(path.split('/').filter(Boolean).length);
  const set = (html, re, value) => { if (!re.test(html)) throw new Error('index.html changed: ' + re); return html.replace(re, (_, a, b) => a + esc(value) + b); };
  let html = template;
  html = set(html, /(<title>)[^<]*(<\/title>)/, meta.title);
  for (const name of ['name="description"', 'property="og:description"', 'name="twitter:description"']) html = set(html, new RegExp(`(<meta\\s+${name}\\s+content=")[^"]*(")`), meta.description);
  for (const name of ['property="og:title"', 'name="twitter:title"']) html = set(html, new RegExp(`(<meta\\s+${name}\\s+content=")[^"]*(")`), meta.title);
  html = set(html, /(<meta\s+property="og:url"\s+content=")[^"]*(")/, url);
  html = set(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  if (path !== '/') {
    const trail = [['SCRIBBLE-IT', '/'], ...path.split('/').filter(Boolean).map((part, i, all) => [i === all.length - 1 ? meta.title.split(' \u2014 ')[0] : part[0].toUpperCase() + part.slice(1), '/' + all.slice(0, i + 1).join('/')])];
    html = html.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + address(to) })) }).replace(/</g, '\\u003c')}</script></head>`);
  }
  html = html.replace(/(href|src)="\.\//g, (_, a) => `${a}="${up || './'}`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${body.replace(/(href|src)="\.\//g, (_, a) => `${a}="${up || './'}`).replace(/href="(\/(?:story|features|downloads|docs|open-source)(?:\/[\w-]+)?)"/g, 'href="$1/"')}</div>`);
  put(`dist${address(path)}index.html`, html);
}
put('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${site}${address(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
put('dist/llms.txt', `# SCRIBBLE-IT\n\n> Free, open-source (AGPL-3.0) IT service management (ITSM) software by Njure Tech, part of Njure Group in Kozhikode, Kerala, India. It covers incidents, service requests, problems, changes, assets, a CMDB and access management, with no per-seat fees. It runs in the browser and on Windows, macOS and Linux. An Android app is in development.\n\nWebsite: ${site}/\nSource code: https://github.com/neerejsuresan-njuretech/Scribble-IT-Test\nDownloads: ${site}/downloads/\nContact: info@njuregroup.in\n\n## Features\n\n${modules.map((m) => `- [${m.name}](${site}/features/${m.id}/): ${m.summary}`).join('\n')}\n\n## Documentation\n\n${topics.map((t) => `- [${t.title}](${site}/docs/${t.id}/): ${t.summary}`).join('\n')}\n`);
console.log(paths.length + ' public pages written');
process.exit(0); // the app's database client would otherwise keep this script waiting
