import { Router } from 'express';
import { ALL_SERVICES, SERVICE_CATEGORIES } from '../src/data/catalog';
import { HOME_FAQS, SERVICEABLE_CITIES } from '../src/data/storefrontData';
import { APP_URL } from './env';

export const seoRouter = Router();

const SITE_URL = APP_URL.startsWith('http') && !APP_URL.includes('localhost')
  ? APP_URL.replace(/\/$/, '')
  : 'https://servicelane.in';

const BUILD_DATE = new Date().toISOString().slice(0, 10);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const ROBOTS_TXT = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  'Disallow: /checkout',
  'Disallow: /cart',
  'Disallow: /account',
  'Disallow: /my-bookings',
  'Disallow: /login',
  'Disallow: /signup',
  'Disallow: /forgot-password',
  '',
  'User-agent: GPTBot',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: OAI-SearchBot',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: ChatGPT-User',
  'Allow: /',
  '',
  'User-agent: PerplexityBot',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: ClaudeBot',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: Google-Extended',
  'Allow: /',
  '',
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  `# AI Context Index: ${SITE_URL}/llms.txt`,
  '',
].join('\n');

seoRouter.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(ROBOTS_TXT);
});

seoRouter.get('/sitemap.xml', (_req, res) => {
  const staticUrls: Array<{ loc: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_URL}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_URL}/services`, changefreq: 'daily', priority: '0.95' },
    { loc: `${SITE_URL}/custom-cleaning`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/request-quote`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/track`, changefreq: 'monthly', priority: '0.6' },
  ];

  const categoryUrls = SERVICE_CATEGORIES.map((cat) => ({
    loc: `${SITE_URL}/services/${cat.slug}`,
    changefreq: 'weekly',
    priority: '0.9',
  }));

  const serviceUrls = ALL_SERVICES.map((svc) => ({
    loc: `${SITE_URL}/service/${svc.slug}`,
    changefreq: 'weekly',
    priority: '0.8',
  }));

  const allUrls = [...staticUrls, ...categoryUrls, ...serviceUrls];
  const entries = allUrls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${BUILD_DATE}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
});

seoRouter.get('/llms.txt', (_req, res) => {
  const cities = SERVICEABLE_CITIES.map((c) => c.city).join(', ');
  const categoryLines = SERVICE_CATEGORIES.map((cat) => {
    const count = cat.subcategories.reduce((acc, s) => acc + s.services.length, 0);
    return `- [${cat.name}](${SITE_URL}/services/${cat.slug}): ${cat.description} (${count} services)`;
  }).join('\n');

  const faqLines = HOME_FAQS.map((f) => `### ${f.question}\n${f.answer}`).join('\n\n');

  const md = [
    '# ServiceLane',
    '',
    '> ServiceLane is an Indian home services marketplace operated by AutoNeural Solutions Private Limited, covering everyday appliance repairs, home deep cleaning, pest control, on-demand domestic help, electrical, plumbing, carpentry, wall painting, and turnkey residential construction & renovation across major Indian cities.',
    '',
    '## Key Facts',
    `- Website: ${SITE_URL}`,
    '- Legal Operator: AutoNeural Solutions Private Limited (GST: 19ABGCA8396M1ZR)',
    `- Serviceable Cities: ${cities}`,
    '- Support Email: info@servicelane.in, official.servicelane15@gmail.com',
    '- Support Phone: +91 74391 19231',
    '- Total Services Listed: ' + ALL_SERVICES.length,
    '- Payment Options: Online payments via Razorpay (UPI, cards, netbanking, wallets) and Cash After Service',
    '- Booking Models: Fixed-price packages (upfront INR rate), Diagnostic inspections (fault check-up followed by repair quote), Flexible housekeeping subscriptions, and Project-based custom quotations (villas, full-home painting, civil renovation)',
    '',
    '## Primary Entry Points',
    `- [Full Service Catalogue](${SITE_URL}/services): Browse and filter all ${ALL_SERVICES.length} home services`,
    `- [Custom Property Cleaning Quote](${SITE_URL}/custom-cleaning): 6-step scoped estimate for bungalows, villas, and post-construction sites`,
    `- [Construction & Renovation Quote](${SITE_URL}/services/construction-renovation): Architectural site-visit quotations`,
    `- [Track Booking](${SITE_URL}/track): Real-time booking status tracking by reference number and mobile`,
    `- [Full Machine-Readable Catalogue](${SITE_URL}/llms-full.txt): Complete list of all ${ALL_SERVICES.length} services with INR prices and inclusions`,
    '',
    '## Service Categories',
    categoryLines,
    '',
    '## Frequently Asked Questions',
    faqLines,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(md);
});

seoRouter.get('/llms-full.txt', (_req, res) => {
  const sections = SERVICE_CATEGORIES.map((cat) => {
    const subs = cat.subcategories
      .map((sub) => {
        const items = sub.services
          .map(
            (svc) =>
              `  - [${svc.name}](${SITE_URL}/service/${svc.slug}) | ${svc.priceLabel} | Model: ${svc.bookingModel}${
                svc.durationEstimate ? ` | Duration: ${svc.durationEstimate}` : ''
              }\n    Scope: ${svc.shortDescription}\n    Inclusions: ${svc.inclusions.join('; ')}`,
          )
          .join('\n');
        return `### ${sub.name}\n${sub.description}\n${items}`;
      })
      .join('\n\n');
    return `## ${cat.name} (${SITE_URL}/services/${cat.slug})\n${cat.description}\n\n${subs}`;
  }).join('\n\n---\n\n');

  const body = `# ServiceLane — Complete Catalogue (${ALL_SERVICES.length} Services)\n\nCanonical URL: ${SITE_URL}\nCities: ${SERVICEABLE_CITIES.map((c) => c.city).join(', ')}\nContact: info@servicelane.in | +91 74391 19231\n\n${sections}\n`;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(body);
});
