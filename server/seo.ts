import fs from 'node:fs';
import { Router, type Request as ExpressRequest, type Response as ExpressResponse } from 'express';
import {
  ALL_SERVICES,
  POPULAR_SERVICES,
  SERVICE_CATEGORIES,
  getCategoryBySlug,
  getServiceBySlug,
} from '../src/data/catalog';
import { HOME_FAQS, SERVICEABLE_CITIES } from '../src/data/storefrontData';
import { APP_URL } from './env';

export const seoRouter = Router();

const SITE_URL = APP_URL.startsWith('http') && !APP_URL.includes('localhost')
  ? APP_URL.replace(/\/$/, '')
  : 'https://servicelane.in';

const BUILD_DATE = new Date().toISOString().slice(0, 10);

const SAME_AS_URLS = [
  'https://www.autoneural.in',
  'https://github.com/warriorbiswas-tech/servicelance',
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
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
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: OAI-SearchBot',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: ChatGPT-User',
  'Allow: /',
  '',
  'User-agent: PerplexityBot',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: ClaudeBot',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api',
  '',
  'User-agent: Google-Extended',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  '',
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  '',
].join('\n');

const MCP_TOOLS = [
  {
    name: 'search_services',
    description: `Search ServiceLane home-care services by keyword or category across ${ALL_SERVICES.length} services in India.`,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword such as "ac repair", "sofa", or "electrician"' },
        categorySlug: { type: 'string', description: 'Optional category slug filter (e.g., appliance-repair, cleaning-pest)' },
        limit: { type: 'number', description: 'Maximum results (1-25, default 10)' },
      },
    },
  },
  {
    name: 'get_service_details',
    description: 'Get structured INR pricing, inclusions, booking model, and URL for a specific ServiceLane service slug.',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Exact service slug from search_services' },
      },
    },
  },
  {
    name: 'list_categories',
    description: 'List all 8 ServiceLane home-care and renovation categories with service counts and URLs.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_serviceable_cities',
    description: 'List Indian cities and localities currently covered by ServiceLane.',
    inputSchema: { type: 'object', properties: {} },
  },
];

const MCP_RESOURCES = [
  {
    uri: 'servicelane://llms.txt',
    name: 'ServiceLane Agent Overview',
    mimeType: 'text/plain',
    description: 'Concise structured summary of ServiceLane services, pricing models, cities, and contact info.',
  },
  {
    uri: 'servicelane://catalog',
    name: 'ServiceLane Full Service Catalogue',
    mimeType: 'application/json',
    description: 'Complete list of ServiceLane categories and service slugs.',
  },
];

const MCP_SERVER_CARD = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/2025-03-26/server-card.json',
  name: 'servicelane-home-services',
  title: 'ServiceLane Home Services MCP Server',
  version: '1.0.0',
  description:
    'Read-only Model Context Protocol (MCP) server for discovering ServiceLane home repairs, cleaning, painting, and renovation services, upfront INR pricing, and serviceable Indian cities.',
  protocolVersion: '2025-03-26',
  endpoint: `${SITE_URL}/mcp`,
  serverInfo: {
    name: 'servicelane-home-services',
    version: '1.0.0',
  },
  transport: {
    type: 'streamable-http',
    endpoint: `${SITE_URL}/mcp`,
  },
  capabilities: {
    tools: { listChanged: false },
    resources: { subscribe: false, listChanged: false },
  },
  tools: MCP_TOOLS,
  resources: MCP_RESOURCES,
  website: SITE_URL,
  documentation: `${SITE_URL}/llms.txt`,
  contact: {
    email: 'info@servicelane.in',
    phone: '+91-74391-19231',
    organization: 'AutoNeural Solutions Private Limited',
  },
};

function buildLlmsTxt(): string {
  const cities = SERVICEABLE_CITIES.map((c) => c.city).join(', ');
  const categoryLines = SERVICE_CATEGORIES.map((cat) => {
    const count = cat.subcategories.reduce((acc, s) => acc + s.services.length, 0);
    return `- [${cat.name}](${SITE_URL}/services/${cat.slug}): ${cat.description} (${count} services)`;
  }).join('\n');

  const faqLines = HOME_FAQS.map((f) => `### ${f.question}\n${f.answer}`).join('\n\n');

  return [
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
    `- Total Services Listed: ${ALL_SERVICES.length}`,
    '- Payment Options: Online payments via Razorpay (UPI, cards, netbanking, wallets) and Cash After Service',
    '- Booking Models: Fixed-price packages, Diagnostic inspections, Flexible housekeeping subscriptions, and Custom property quotations',
    '',
    '## Primary Entry Points',
    `- [Home](${SITE_URL}/): Overview, instant home-care estimator, and service directory`,
    `- [Full Service Catalogue](${SITE_URL}/services): Browse and filter all ${ALL_SERVICES.length} home services`,
    `- [Custom Property Cleaning Quote](${SITE_URL}/custom-cleaning): 6-step scoped estimate for bungalows, villas, and post-construction sites`,
    `- [Construction & Renovation Quote](${SITE_URL}/services/construction-renovation): Architectural site-visit quotations`,
    `- [Track Booking](${SITE_URL}/track): Live booking status by reference number and mobile`,
    `- [About & Policies](${SITE_URL}/about): Company background, privacy policy, terms & conditions, and refund policy`,
    `- [Contact Us](${SITE_URL}/contact): Customer support and partner enquiries`,
    `- [Full Machine-Readable Catalogue](${SITE_URL}/llms-full.txt): Complete list of ${ALL_SERVICES.length} services with prices and inclusions`,
    `- [MCP Server Card](${SITE_URL}/.well-known/mcp/server-card.json): Model Context Protocol discovery metadata`,
    '',
    '## Service Categories',
    categoryLines,
    '',
    '## Frequently Asked Questions',
    faqLines,
    '',
  ].join('\n');
}

seoRouter.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(ROBOTS_TXT);
});

seoRouter.get('/.well-known/mcp/server-card.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json(MCP_SERVER_CARD);
});

seoRouter.get('/mcp', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    ok: true,
    server: MCP_SERVER_CARD.serverInfo,
    protocolVersion: MCP_SERVER_CARD.protocolVersion,
    card: `${SITE_URL}/.well-known/mcp/server-card.json`,
  });
});

seoRouter.post('/mcp', (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const msg = req.body as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  } | null;

  if (!msg || typeof msg.method !== 'string') {
    res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC request' } });
    return;
  }

  const id = msg.id ?? null;

  if (msg.method === 'notifications/initialized') {
    res.status(202).end();
    return;
  }

  if (msg.method === 'initialize') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_SERVER_CARD.protocolVersion,
        capabilities: MCP_SERVER_CARD.capabilities,
        serverInfo: MCP_SERVER_CARD.serverInfo,
      },
    });
    return;
  }

  if (msg.method === 'tools/list') {
    res.json({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
    return;
  }

  if (msg.method === 'resources/list') {
    res.json({ jsonrpc: '2.0', id, result: { resources: MCP_RESOURCES } });
    return;
  }

  if (msg.method === 'resources/read') {
    const uri = String(msg.params?.uri ?? '');
    if (uri === 'servicelane://llms.txt') {
      res.json({
        jsonrpc: '2.0',
        id,
        result: { contents: [{ uri, mimeType: 'text/plain', text: buildLlmsTxt() }] },
      });
      return;
    }
    if (uri === 'servicelane://catalog') {
      const compact = SERVICE_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        url: `${SITE_URL}/services/${c.slug}`,
        serviceCount: c.subcategories.reduce((n, s) => n + s.services.length, 0),
      }));
      res.json({
        jsonrpc: '2.0',
        id,
        result: { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(compact) }] },
      });
      return;
    }
    res.status(404).json({ jsonrpc: '2.0', id, error: { code: -32002, message: 'Resource not found' } });
    return;
  }

  if (msg.method === 'tools/call') {
    const toolName = String(msg.params?.name ?? '');
    const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === 'list_categories') {
      const categories = SERVICE_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        serviceCount: c.subcategories.reduce((acc, s) => acc + s.services.length, 0),
        url: `${SITE_URL}/services/${c.slug}`,
      }));
      res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(categories, null, 2) }] },
      });
      return;
    }

    if (toolName === 'get_serviceable_cities') {
      res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(SERVICEABLE_CITIES, null, 2) }] },
      });
      return;
    }

    if (toolName === 'search_services') {
      const query = String(args.query ?? '').trim().toLowerCase();
      const cat = String(args.categorySlug ?? '').trim();
      const limit = Math.min(25, Math.max(1, Number(args.limit ?? 10) || 10));
      const matches = ALL_SERVICES.filter((svc) => {
        if (cat && svc.categorySlug !== cat) return false;
        if (!query) return true;
        return (
          svc.name.toLowerCase().includes(query) ||
          svc.shortDescription.toLowerCase().includes(query) ||
          svc.subcategoryName.toLowerCase().includes(query)
        );
      })
        .slice(0, limit)
        .map((svc) => ({
          slug: svc.slug,
          name: svc.name,
          category: svc.categorySlug,
          subcategory: svc.subcategoryName,
          bookingModel: svc.bookingModel,
          priceINR: svc.demoPrice ?? null,
          priceLabel: svc.priceLabel,
          duration: svc.durationEstimate ?? null,
          url: `${SITE_URL}/service/${svc.slug}`,
        }));
      res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(matches, null, 2) }] },
      });
      return;
    }

    if (toolName === 'get_service_details') {
      const slug = String(args.slug ?? '').trim();
      const svc = getServiceBySlug(slug);
      if (!svc) {
        res.json({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: `Service not found: ${slug}` }] },
        });
        return;
      }
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ ...svc, url: `${SITE_URL}/service/${svc.slug}` }, null, 2),
            },
          ],
        },
      });
      return;
    }

    res.status(400).json({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${toolName}` } });
    return;
  }

  res.status(400).json({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${msg.method}` } });
});

seoRouter.get('/sitemap.xml', (_req, res) => {
  const staticUrls: Array<{ loc: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_URL}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_URL}/services`, changefreq: 'daily', priority: '0.95' },
    { loc: `${SITE_URL}/custom-cleaning`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/request-quote`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/terms`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_URL}/privacy`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_URL}/refund-policy`, changefreq: 'monthly', priority: '0.6' },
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
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildLlmsTxt());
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

interface PageSnapshot {
  status: number;
  noIndex: boolean;
  title: string;
  description: string;
  canonicalPath: string;
  h1: string;
  leadText: string;
  bodyHtml: string;
  markdown: string;
  schemaGraph: Record<string, unknown>[];
}

function baseOrganizationSchema(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'ServiceLane',
    legalName: 'AutoNeural Solutions Private Limited',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/assets/servicelane-logo.jpg`,
    email: 'info@servicelane.in',
    telephone: '+91-74391-19231',
    sameAs: SAME_AS_URLS,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Salt Lake, Sector V & 86 Golaghata Road, Dakshindari',
      addressLocality: 'Kolkata',
      addressRegion: 'West Bengal',
      postalCode: '700064',
      addressCountry: 'IN',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        telephone: '+91-74391-19231',
        email: 'info@servicelane.in',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi', 'Bengali'],
      },
    ],
  };
}

function baseLocalBusinessSchema(): Record<string, unknown> {
  return {
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${SITE_URL}/#localbusiness`,
    name: 'ServiceLane',
    legalName: 'AutoNeural Solutions Private Limited',
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/assets/servicelane-logo.jpg`,
    email: 'info@servicelane.in',
    telephone: '+91-74391-19231',
    priceRange: '₹89 - ₹4,199+',
    sameAs: SAME_AS_URLS,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Salt Lake, Sector V & 86 Golaghata Road, Dakshindari',
      addressLocality: 'Kolkata',
      addressRegion: 'West Bengal',
      postalCode: '700064',
      addressCountry: 'IN',
    },
    areaServed: SERVICEABLE_CITIES.map((c) => ({ '@type': 'City', name: c.city })),
  };
}

function baseWebsiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: 'ServiceLane',
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/services?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

function wrapSemanticDocumentHtml(snap: PageSnapshot): string {
  return `<header><nav aria-label="Primary navigation"><a href="/">ServiceLane</a> · <a href="/services">All Services</a> · <a href="/services/cleaning-pest">Cleaning</a> · <a href="/services/appliance-repair">AC &amp; Repairs</a> · <a href="/custom-cleaning">Custom Cleaning Quote</a> · <a href="/services/construction-renovation">Construction &amp; Renovation</a> · <a href="/track">Track Booking</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></nav></header><main><h1>${escapeHtml(snap.h1)}</h1><p>${escapeHtml(snap.leadText)}</p>${snap.bodyHtml}</main><footer><p>ServiceLane · Operated by AutoNeural Solutions Private Limited (GST: 19ABGCA8396M1ZR)</p><p>Salt Lake, Kolkata 700064 · <a href="tel:+917439119231">+91 74391 19231</a> · <a href="mailto:info@servicelane.in">info@servicelane.in</a> · <a href="mailto:official.servicelane15@gmail.com">official.servicelane15@gmail.com</a></p><nav aria-label="Footer and legal links"><a href="/about">About ServiceLane</a> · <a href="/contact">Contact Us</a> · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms &amp; Conditions</a> · <a href="/refund-policy">Refund Policy</a> · <a href="/llms.txt">llms.txt</a></nav></footer>`;
}

const KNOWN_STATIC_ROUTES: Record<
  string,
  () => Omit<PageSnapshot, 'status'>
> = {
  '/': () => {
    const categoryHtml = `<h2>Service Categories</h2><ul>${SERVICE_CATEGORIES.map((c) => {
      const count = c.subcategories.reduce((acc, s) => acc + s.services.length, 0);
      return `<li><a href="/services/${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a> (${count} services) — ${escapeHtml(c.description)}</li>`;
    }).join('')}</ul>`;

    const popularHtml = `<h2>Popular Home Services &amp; Transparent INR Pricing</h2><ul>${POPULAR_SERVICES.map(
      (s) => `<li><a href="/service/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.priceLabel)}</li>`,
    ).join('')}</ul>`;

    const citiesHtml = `<h2>Cities We Serve</h2><p>${SERVICEABLE_CITIES.map((c) => escapeHtml(c.city)).join(', ')}.</p>`;
    const faqHtml = `<h2>Frequently Asked Questions</h2><dl>${HOME_FAQS.map(
      (f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`,
    ).join('')}</dl>`;

    const markdown = [
      '# ServiceLane — Your Home. Our Responsibility.',
      '',
      'Book trusted Indian home services with transparent INR pricing: AC servicing & appliance repair, deep cleaning & pest control, on-demand domestic help, electrical, plumbing, carpentry, wall painting, and turnkey residential renovation.',
      '',
      '## Categories',
      ...SERVICE_CATEGORIES.map((c) => `- [${c.name}](${SITE_URL}/services/${c.slug}): ${c.description}`),
      '',
      '## Popular Services',
      ...POPULAR_SERVICES.map((s) => `- [${s.name}](${SITE_URL}/service/${s.slug}) — ${s.priceLabel}`),
      '',
      '## Contact & Legal',
      '- Phone: [+91 74391 19231](tel:+917439119231)',
      '- Email: [info@servicelane.in](mailto:info@servicelane.in), [official.servicelane15@gmail.com](mailto:official.servicelane15@gmail.com)',
      `- Pages: [About](${SITE_URL}/about) · [Contact](${SITE_URL}/contact) · [Terms](${SITE_URL}/terms) · [Privacy](${SITE_URL}/privacy) · [Refund Policy](${SITE_URL}/refund-policy)`,
    ].join('\n');

    return {
      noIndex: false,
      title: 'ServiceLane — Home Deep Cleaning, AC Repair, Repairs & Renovation in India',
      description:
        'Book trusted home services in India with transparent pricing: AC servicing & appliance repair, deep cleaning & pest control, electricians, plumbers, carpenters, painting, and residential renovation.',
      canonicalPath: '/',
      h1: 'Your Home Deserves Professional Care.',
      leadText: `ServiceLane brings together ${ALL_SERVICES.length} verified home services across 8 categories — from instant AC servicing and deep cleaning packages to photo-backed villa cleaning and turnkey renovation quotes across ${SERVICEABLE_CITIES.map((c) => c.city).join(', ')}.`,
      bodyHtml: `${categoryHtml}${popularHtml}${citiesHtml}${faqHtml}`,
      markdown,
      schemaGraph: [
        baseOrganizationSchema(),
        baseLocalBusinessSchema(),
        baseWebsiteSchema(),
        {
          '@type': 'FAQPage',
          mainEntity: HOME_FAQS.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
        {
          '@type': 'HowTo',
          name: 'How to Book Home Services on ServiceLane',
          step: [
            { '@type': 'HowToStep', position: 1, name: 'Choose a service', text: 'Select fixed-price packages, diagnostic visits, housekeeping plans, or custom quotes.' },
            { '@type': 'HowToStep', position: 2, name: 'Add details & address', text: 'Provide your Indian address, arrival date, and preferred time window.' },
            { '@type': 'HowToStep', position: 3, name: 'Confirm booking', text: 'Pay online via Razorpay UPI/card/netbanking or select Cash After Service.' },
          ],
        },
      ],
    };
  },

  '/services': () => {
    const html = `<ul>${SERVICE_CATEGORIES.map(
      (c) => `<li><a href="/services/${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a> — ${escapeHtml(c.description)}</li>`,
    ).join('')}</ul>`;
    const md = [
      `# Explore All ${ALL_SERVICES.length} Home Services`,
      '',
      ...SERVICE_CATEGORIES.map((c) => `- [${c.name}](${SITE_URL}/services/${c.slug}) — ${c.description}`),
    ].join('\n');
    return {
      noIndex: false,
      title: `Explore All ${ALL_SERVICES.length} Home Services | ServiceLane`,
      description: `Browse and filter all ${ALL_SERVICES.length} ServiceLane services across 8 home-care and renovation categories with upfront INR pricing.`,
      canonicalPath: '/services',
      h1: `Explore All ${ALL_SERVICES.length} Home Services`,
      leadText: 'Search AC repair, deep cleaning, pest control, domestic help, electrical, plumbing, carpentry, wall painting, and construction & renovation.',
      bodyHtml: html,
      markdown: md,
      schemaGraph: [
        baseOrganizationSchema(),
        baseWebsiteSchema(),
        {
          '@type': 'CollectionPage',
          name: 'ServiceLane Full Home Services Directory',
          url: `${SITE_URL}/services`,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: SERVICE_CATEGORIES.length,
            itemListElement: SERVICE_CATEGORIES.map((c, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: c.name,
              url: `${SITE_URL}/services/${c.slug}`,
            })),
          },
        },
      ],
    };
  },

  '/custom-cleaning': () => ({
    noIndex: false,
    title: 'Custom Cleaning Quote — Villas, Bungalows & Independent Houses | ServiceLane',
    description: 'Share room counts and property photographs to receive a customised cleaning quotation for villas, bungalows, multi-floor homes, and post-construction cleanups.',
    canonicalPath: '/custom-cleaning',
    h1: 'Custom Large-Property Cleaning Quotation',
    leadText: 'Multi-floor homes, independent houses, bungalows, and post-renovation properties receive tailored scoped quotations instead of fixed apartment assumptions.',
    bodyHtml: '<p>Includes room breakdown, floor count, furnishing status, photo upload, and site inspection scheduling.</p>',
    markdown: `# Custom Large-Property Cleaning Quotation\n\nRequest a photo-backed quotation at ${SITE_URL}/custom-cleaning for villas, bungalows, and post-construction cleanups.`,
    schemaGraph: [
      baseOrganizationSchema(),
      baseLocalBusinessSchema(),
      {
        '@type': 'Service',
        name: 'Custom Large-Property Deep Cleaning',
        url: `${SITE_URL}/custom-cleaning`,
        provider: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  }),

  '/request-quote': () => ({
    noIndex: false,
    title: 'Request a Custom Project Quote — Cleaning, Painting & Renovation | ServiceLane',
    description: 'Request personalised quotations for villa cleaning, full-home painting & waterproofing, or residential construction & renovation.',
    canonicalPath: '/request-quote',
    h1: 'Request a Custom Home Service Quote',
    leadText: 'Dedicated project assessment forms for custom property cleaning, full-home painting surveys, and turnkey residential renovations.',
    bodyHtml: '<ul><li><a href="/custom-cleaning">Custom Large-Property Cleaning Wizard</a></li><li><a href="/services/construction-renovation">Residential Construction &amp; Renovation Assessment</a></li></ul>',
    markdown: `# Request a Custom Project Quote\n\n- [Custom Cleaning Quote](${SITE_URL}/custom-cleaning)\n- [Construction & Renovation](${SITE_URL}/services/construction-renovation)`,
    schemaGraph: [baseOrganizationSchema(), baseWebsiteSchema()],
  }),

  '/about': () => ({
    noIndex: false,
    title: 'About ServiceLane — Policies, Quality Assurance & Company Info',
    description: 'Learn how ServiceLane (AutoNeural Solutions Private Limited) operates verified home services, upfront packages, privacy, terms, and refunds in India.',
    canonicalPath: '/about',
    h1: 'About ServiceLane — Your Home. Our Responsibility.',
    leadText: 'ServiceLane is operated by AutoNeural Solutions Private Limited (GST: 19ABGCA8396M1ZR), connecting Indian households with vetted maintenance technicians and renovation specialists.',
    bodyHtml: '<section id="privacy"><h2>Privacy Policy</h2><p>Customer contact and address information is used exclusively to coordinate requested home visits.</p></section><section id="terms"><h2>Terms &amp; Conditions</h2><p>Diagnostic repairs, custom cleaning plans, and renovations start only after explicit quotation approval.</p></section><section id="refund"><h2>Cancellation &amp; Refund Policy</h2><p>Eligible cancellations are processed via My Bookings up to 6 hours prior to scheduled arrival.</p></section>',
    markdown: `# About ServiceLane\n\nOperated by AutoNeural Solutions Private Limited (GST: 19ABGCA8396M1ZR).\n\n- Privacy Policy: ${SITE_URL}/privacy\n- Terms & Conditions: ${SITE_URL}/terms\n- Refund Policy: ${SITE_URL}/refund-policy`,
    schemaGraph: [
      baseOrganizationSchema(),
      baseLocalBusinessSchema(),
      { '@type': 'AboutPage', name: 'About ServiceLane', url: `${SITE_URL}/about`, mainEntity: { '@id': `${SITE_URL}/#organization` } },
    ],
  }),

  '/terms': () => ({
    noIndex: false,
    title: 'Terms & Conditions | ServiceLane',
    description: 'ServiceLane Terms & Conditions for bookings, diagnostic inspections, custom cleaning quotes, and residential renovation services.',
    canonicalPath: '/terms',
    h1: 'Terms & Conditions',
    leadText: 'Listed prices include applicable GST where indicated. Diagnostic repairs, painting scopes, custom cleaning plans, and renovations proceed only upon explicit customer approval of the written quotation.',
    bodyHtml: '<p>Operated by AutoNeural Solutions Private Limited (GST: 19ABGCA8396M1ZR). Contact <a href="mailto:info@servicelane.in">info@servicelane.in</a> for support.</p>',
    markdown: `# Terms & Conditions\n\nDiagnostic repairs, painting surveys, custom cleaning plans, and renovation work begin only after explicit customer quotation approval.`,
    schemaGraph: [baseOrganizationSchema(), { '@type': 'WebPage', name: 'Terms & Conditions', url: `${SITE_URL}/terms` }],
  }),

  '/privacy': () => ({
    noIndex: false,
    title: 'Privacy Policy | ServiceLane',
    description: 'How ServiceLane collects, stores, and protects customer contact details, addresses, and uploaded property media.',
    canonicalPath: '/privacy',
    h1: 'Privacy Policy',
    leadText: 'Details shared on ServiceLane—name, mobile, email, service address, and property photos—are used strictly to coordinate requested services. ServiceLane does not sell customer data.',
    bodyHtml: '<p>To request account or record deletion, contact <a href="mailto:info@servicelane.in">info@servicelane.in</a> or <a href="mailto:official.servicelane15@gmail.com">official.servicelane15@gmail.com</a>.</p>',
    markdown: `# Privacy Policy\n\nServiceLane uses customer details exclusively to deliver scheduled home services and quotes. Data deletion requests: info@servicelane.in.`,
    schemaGraph: [baseOrganizationSchema(), { '@type': 'WebPage', name: 'Privacy Policy', url: `${SITE_URL}/privacy` }],
  }),

  '/refund-policy': () => ({
    noIndex: false,
    title: 'Cancellation & Refund Policy | ServiceLane',
    description: 'Cancellation notice period and refund timelines for online Razorpay payments on ServiceLane.',
    canonicalPath: '/refund-policy',
    h1: 'Cancellation & Refund Policy',
    leadText: 'Standard bookings may be cancelled or rescheduled from My Bookings up to 6 hours before the scheduled slot. Captured online payments refund within 5–7 working days to the original payment method.',
    bodyHtml: '<p>Partial refunds may apply if technicians have already started work on-site.</p>',
    markdown: `# Cancellation & Refund Policy\n\nCancel up to 6 hours prior to arrival from My Bookings. Captured Razorpay payments refund in 5–7 working days.`,
    schemaGraph: [baseOrganizationSchema(), { '@type': 'WebPage', name: 'Cancellation & Refund Policy', url: `${SITE_URL}/refund-policy` }],
  }),

  '/contact': () => ({
    noIndex: false,
    title: 'Contact ServiceLane — Booking Support, Quotes & Careers',
    description: 'Contact ServiceLane support via info@servicelane.in, official.servicelane15@gmail.com, or +91 74391 19231.',
    canonicalPath: '/contact',
    h1: 'Contact ServiceLane Customer Support',
    leadText: 'Reach our support and project desk for standard bookings, custom cleaning quotes, construction enquiries, or partnerships.',
    bodyHtml: '<p>Phone: <a href="tel:+917439119231">+91 74391 19231</a> · Email: <a href="mailto:info@servicelane.in">info@servicelane.in</a>, <a href="mailto:official.servicelane15@gmail.com">official.servicelane15@gmail.com</a></p>',
    markdown: '# Contact ServiceLane\n\n- Phone: +91 74391 19231\n- Email: info@servicelane.in / official.servicelane15@gmail.com\n- Location: Salt Lake, Kolkata 700064',
    schemaGraph: [
      baseOrganizationSchema(),
      { '@type': 'ContactPage', name: 'Contact ServiceLane', url: `${SITE_URL}/contact`, mainEntity: { '@id': `${SITE_URL}/#organization` } },
    ],
  }),

  '/track': () => ({
    noIndex: false,
    title: 'Track Your Booking | ServiceLane',
    description: 'Look up your live ServiceLane booking status, arrival schedule, and payment status using your booking reference and mobile number.',
    canonicalPath: '/track',
    h1: 'Track Your ServiceLane Booking',
    leadText: 'Enter your ServiceLane booking reference (e.g. SL-BK-2612-XXXX) and registered 10-digit mobile number to check live job progress.',
    bodyHtml: '',
    markdown: `# Track Booking\n\nVisit ${SITE_URL}/track with your reference number and registered 10-digit mobile number.`,
    schemaGraph: [baseOrganizationSchema(), baseWebsiteSchema()],
  }),

  '/construction': () => KNOWN_STATIC_ROUTES['/services/construction-renovation'](),
  '/services/construction-renovation': () => {
    const cat = getCategoryBySlug('construction-renovation')!;
    const services = cat.subcategories.flatMap((s) => s.services);
    return {
      noIndex: false,
      title: 'Residential Construction & Home Renovation Quotations | ServiceLane',
      description: cat.description,
      canonicalPath: '/services/construction-renovation',
      h1: cat.heroTitle,
      leadText: cat.heroSubtitle,
      bodyHtml: `<ul>${services.map((s) => `<li><a href="/service/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.shortDescription)}</li>`).join('')}</ul>`,
      markdown: `# ${cat.name}\n\n${cat.heroSubtitle}\n\n${services.map((s) => `- [${s.name}](${SITE_URL}/service/${s.slug}) — ${s.shortDescription}`).join('\n')}`,
      schemaGraph: [
        baseOrganizationSchema(),
        baseLocalBusinessSchema(),
        { '@type': 'Service', name: cat.name, description: cat.description, url: `${SITE_URL}/services/construction-renovation`, provider: { '@id': `${SITE_URL}/#organization` } },
        { '@type': 'FAQPage', mainEntity: cat.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) },
      ],
    };
  },

  '/cart': () => ({
    noIndex: true,
    title: 'Booking Cart | ServiceLane',
    description: 'Review your selected ServiceLane services before scheduling checkout.',
    canonicalPath: '/cart',
    h1: 'Your Booking Cart',
    leadText: 'Review your selected home services and proceed to secure checkout.',
    bodyHtml: '',
    markdown: '# Your Booking Cart',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/checkout': () => ({
    noIndex: true,
    title: 'Secure Checkout | ServiceLane',
    description: 'Complete your ServiceLane booking and Razorpay payment.',
    canonicalPath: '/checkout',
    h1: 'Complete Your Booking',
    leadText: 'Sign in with your ServiceLane customer account and confirm your service address.',
    bodyHtml: '',
    markdown: '# Secure Checkout',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/login': () => ({
    noIndex: true,
    title: 'Sign In | ServiceLane',
    description: 'Sign in to manage bookings and saved addresses on ServiceLane.',
    canonicalPath: '/login',
    h1: 'Sign In to ServiceLane',
    leadText: 'Access your bookings, custom quote requests, and saved addresses.',
    bodyHtml: '',
    markdown: '# Sign In to ServiceLane',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/signup': () => ({
    noIndex: true,
    title: 'Create Account | ServiceLane',
    description: 'Create a free ServiceLane customer account.',
    canonicalPath: '/signup',
    h1: 'Create Your ServiceLane Account',
    leadText: 'Sign up with email verification to book services and track orders.',
    bodyHtml: '',
    markdown: '# Create Account',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/forgot-password': () => ({
    noIndex: true,
    title: 'Reset Password | ServiceLane',
    description: 'Reset your ServiceLane customer account password via email OTP.',
    canonicalPath: '/forgot-password',
    h1: 'Reset Your Password',
    leadText: 'Verify your email with a 6-digit OTP to set a new password.',
    bodyHtml: '',
    markdown: '# Reset Password',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/account': () => ({
    noIndex: true,
    title: 'My Account | ServiceLane',
    description: 'Manage your ServiceLane profile, addresses, and bookings.',
    canonicalPath: '/account',
    h1: 'My ServiceLane Account',
    leadText: 'View your customer profile, saved addresses, and active bookings.',
    bodyHtml: '',
    markdown: '# My Account',
    schemaGraph: [baseOrganizationSchema()],
  }),
  '/my-bookings': () => ({
    noIndex: true,
    title: 'My Bookings | ServiceLane',
    description: 'Track your scheduled ServiceLane services and payments.',
    canonicalPath: '/my-bookings',
    h1: 'My Bookings',
    leadText: 'Track upcoming visits, invoices, and payment status.',
    bodyHtml: '',
    markdown: '# My Bookings',
    schemaGraph: [baseOrganizationSchema()],
  }),
};

const VALID_ADMIN_PATHS = new Set([
  '/admin',
  '/admin/login',
  '/admin/orders',
  '/admin/leads',
  '/admin/customers',
  '/admin/payments',
  '/admin/services',
  '/admin/team',
  '/admin/settings',
]);

function resolveAgentPage(rawPath: string): PageSnapshot {
  const pathname = rawPath !== '/' && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;

  const exactBuilder = KNOWN_STATIC_ROUTES[pathname];
  if (exactBuilder) {
    return { status: 200, ...exactBuilder() };
  }

  if (VALID_ADMIN_PATHS.has(pathname) || /^\/admin\/orders\/[^/]+$/.test(pathname)) {
    return {
      status: 200,
      noIndex: true,
      title: 'Admin Console | ServiceLane',
      description: 'ServiceLane staff operations console.',
      canonicalPath: pathname,
      h1: 'ServiceLane Admin Console',
      leadText: 'Restricted staff portal.',
      bodyHtml: '',
      markdown: '# ServiceLane Admin Console',
      schemaGraph: [],
    };
  }

  const catMatch = pathname.match(/^\/(?:services|category)\/([^/]+)$/);
  if (catMatch) {
    const cat = getCategoryBySlug(catMatch[1]);
    if (cat) {
      const services = cat.subcategories.flatMap((s) => s.services);
      const html = `<ul>${services
        .slice(0, 40)
        .map((s) => `<li><a href="/service/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.priceLabel)}</li>`)
        .join('')}</ul><h2>FAQs</h2><dl>${cat.faqs
        .map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`)
        .join('')}</dl>`;
      const md = [
        `# ${cat.name}`,
        '',
        cat.heroSubtitle,
        '',
        `Total Services: ${services.length}`,
        '',
        ...services.map((s) => `- [${s.name}](${SITE_URL}/service/${s.slug}) — ${s.priceLabel}`),
      ].join('\n');

      return {
        status: 200,
        noIndex: false,
        title: `${cat.name} (${services.length} Services) | ServiceLane`,
        description: `${cat.description} Explore ${services.length} specialised services in ${cat.name} on ServiceLane.`,
        canonicalPath: `/services/${cat.slug}`,
        h1: cat.heroTitle,
        leadText: cat.heroSubtitle,
        bodyHtml: html,
        markdown: md,
        schemaGraph: [
          baseOrganizationSchema(),
          baseLocalBusinessSchema(),
          {
            '@type': 'Service',
            name: cat.name,
            serviceType: cat.name,
            description: cat.description,
            url: `${SITE_URL}/services/${cat.slug}`,
            provider: { '@id': `${SITE_URL}/#organization` },
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: cat.name,
              itemListElement: services.slice(0, 12).map((s) => ({
                '@type': 'Offer',
                name: s.name,
                url: `${SITE_URL}/service/${s.slug}`,
                priceCurrency: 'INR',
                ...(typeof s.demoPrice === 'number' ? { price: String(s.demoPrice) } : {}),
              })),
            },
          },
          {
            '@type': 'FAQPage',
            mainEntity: cat.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
        ],
      };
    }
  }

  const svcMatch = pathname.match(/^\/service\/([^/]+)$/);
  if (svcMatch) {
    const svc = getServiceBySlug(svcMatch[1]);
    if (svc) {
      const cat = getCategoryBySlug(svc.categorySlug);
      const html = `<p><strong>Rate:</strong> ${escapeHtml(svc.priceLabel)} · <strong>Booking Model:</strong> ${escapeHtml(svc.bookingModel)}${
        svc.durationEstimate ? ` · <strong>Typical Duration:</strong> ${escapeHtml(svc.durationEstimate)}` : ''
      }</p><h2>Included Scope</h2><ul>${svc.inclusions.map((inc) => `<li>${escapeHtml(inc)}</li>`).join('')}</ul>`;
      const md = [
        `# ${svc.name}`,
        '',
        svc.shortDescription,
        '',
        `- Rate: ${svc.priceLabel}`,
        `- Category: ${cat?.name ?? svc.categorySlug} / ${svc.subcategoryName}`,
        `- Booking Model: ${svc.bookingModel}`,
        ...(svc.durationEstimate ? [`- Duration: ${svc.durationEstimate}`] : []),
        '',
        '## Inclusions',
        ...svc.inclusions.map((i) => `- ${i}`),
      ].join('\n');

      return {
        status: 200,
        noIndex: false,
        title: `${svc.name} — ${svc.priceLabel} | ServiceLane`,
        description: `${svc.shortDescription} Price: ${svc.priceLabel}. Book on ServiceLane.`,
        canonicalPath: `/service/${svc.slug}`,
        h1: svc.name,
        leadText: svc.shortDescription,
        bodyHtml: html,
        markdown: md,
        schemaGraph: [
          baseOrganizationSchema(),
          baseLocalBusinessSchema(),
          {
            '@type': 'Service',
            name: svc.name,
            description: svc.shortDescription,
            serviceType: svc.subcategoryName,
            url: `${SITE_URL}/service/${svc.slug}`,
            provider: { '@id': `${SITE_URL}/#organization` },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              ...(typeof svc.demoPrice === 'number' ? { price: String(svc.demoPrice) } : {}),
              availability: 'https://schema.org/InStock',
              url: `${SITE_URL}/service/${svc.slug}`,
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/services` },
              ...(cat ? [{ '@type': 'ListItem', position: 3, name: cat.name, item: `${SITE_URL}/services/${cat.slug}` }] : []),
              { '@type': 'ListItem', position: cat ? 4 : 3, name: svc.name, item: `${SITE_URL}/service/${svc.slug}` },
            ],
          },
        ],
      };
    }
  }

  return {
    status: 404,
    noIndex: true,
    title: 'Page Not Found | ServiceLane',
    description: 'The requested page does not exist on ServiceLane.',
    canonicalPath: pathname || '/',
    h1: 'Page Not Found',
    leadText: 'The requested page could not be found on ServiceLane. Explore our verified services or visit our homepage.',
    bodyHtml: '<p><a href="/">Return to ServiceLane Home</a> · <a href="/services">Browse All Services</a></p>',
    markdown: `# Page Not Found (404)\n\nThe requested URL does not exist on ServiceLane. Browse all services at ${SITE_URL}/services.`,
    schemaGraph: [baseOrganizationSchema()],
  };
}

function prefersMarkdown(req: ExpressRequest): boolean {
  if (req.query.format === 'markdown') return true;
  const accept = String(req.headers.accept ?? '').toLowerCase();
  if (!accept.includes('text/markdown')) return false;

  const entries = accept.split(',').map((part) => {
    const [mimePart, ...params] = part.trim().split(';');
    const qParam = params.find((p) => p.trim().startsWith('q='));
    const q = qParam ? Number(qParam.trim().slice(2)) : 1;
    return { mime: mimePart.trim(), q: Number.isFinite(q) ? q : 1 };
  });

  const mdScore = Math.max(0, ...entries.filter((e) => e.mime === 'text/markdown').map((e) => e.q));
  const htmlScore = Math.max(0, ...entries.filter((e) => e.mime === 'text/html' || e.mime === 'application/xhtml+xml').map((e) => e.q));
  return mdScore >= htmlScore;
}

export function renderHtmlWithSnapshot(templateHtml: string, snap: PageSnapshot): string {
  const canonicalUrl = `${SITE_URL}${snap.canonicalPath === '/' ? '/' : snap.canonicalPath}`;
  const robotsValue = snap.noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const schemaJson = JSON.stringify({ '@context': 'https://schema.org', '@graph': snap.schemaGraph });

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(snap.title)}</title>`);
  html = html.replace(
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(snap.description)}" />`,
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(robotsValue)}" />`,
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json"\s+data-sl-base-schema="true">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" data-sl-base-schema="true">${schemaJson}</script>`,
  );
  html = html.replace(
    /<div\s+id=["']root["']\s*>\s*<\/div>/i,
    `<div id="root">${wrapSemanticDocumentHtml(snap)}</div>`,
  );
  return html;
}

let cachedTemplate: { path: string; content: string } | null = null;

function readIndexTemplate(indexPath: string): string {
  if (!cachedTemplate || cachedTemplate.path !== indexPath) {
    cachedTemplate = { path: indexPath, content: fs.readFileSync(indexPath, 'utf8') };
  }
  return cachedTemplate.content;
}

export function handleDocumentRequest(req: ExpressRequest, res: ExpressResponse, indexPath: string): void {
  const snap = resolveAgentPage(req.path);
  const routeMdUrl = `${SITE_URL}${snap.canonicalPath === '/' ? '/?format=markdown' : `${snap.canonicalPath}?format=markdown`}`;
  const linkHeader = [
    `<${SITE_URL}/llms.txt>; rel="alternate"; type="text/plain"; title="LLM Context"`,
    `<${routeMdUrl}>; rel="alternate"; type="text/markdown"; title="Markdown View"`,
    `<${SITE_URL}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
    `<${SITE_URL}/.well-known/mcp/server-card.json>; rel="mcp-server-card"; type="application/json"`,
  ].join(', ');

  res.setHeader('Link', linkHeader);
  res.setHeader('Vary', 'Accept');

  if (prefersMarkdown(req)) {
    res.status(snap.status);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', snap.status === 404 ? 'no-store' : 'public, max-age=300');
    res.send(snap.markdown);
    return;
  }

  const template = readIndexTemplate(indexPath);
  const rendered = renderHtmlWithSnapshot(template, snap);
  res.status(snap.status);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.send(rendered);
}
