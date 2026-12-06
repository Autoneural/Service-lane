import { ALL_SERVICES, SERVICE_CATEGORIES, getServiceBySlug } from '../data/catalog';
import { SERVICEABLE_CITIES } from '../data/storefrontData';
import { searchCatalog } from './marketplace';

interface ModelContextToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<{
    content: Array<{ type: 'text'; text: string }>;
  }>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool?: (tool: ModelContextToolDefinition) => void;
  };
}

let webMcpRegistered = false;

export function registerWebMcpTools(): void {
  if (webMcpRegistered || typeof navigator === 'undefined') return;
  const nav = navigator as NavigatorWithModelContext;
  const register = nav.modelContext?.registerTool;
  if (typeof register !== 'function') return;

  const tools: ModelContextToolDefinition[] = [
    {
      name: 'search_services',
      description:
        'Search ServiceLane home repairs, deep cleaning, pest control, housekeeping, painting, and renovation services in India.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keyword such as AC service, monthly housekeeping, or plumber' },
          limit: { type: 'number', description: 'Maximum results to return (1-25, default 10)' },
        },
      },
      execute: async (input) => {
        const query = String(input?.query ?? '').trim();
        const limit = Math.min(25, Math.max(1, Number(input?.limit ?? 10) || 10));
        const list = (query ? searchCatalog(query).services : ALL_SERVICES).slice(0, limit).map((s) => ({
          slug: s.slug,
          name: s.name,
          category: s.categorySlug,
          subcategory: s.subcategoryName,
          bookingModel: s.bookingModel,
          priceINR: s.demoPrice ?? null,
          priceLabel: s.priceLabel,
          duration: s.durationEstimate ?? null,
          url: `${window.location.origin}/service/${s.slug}`,
        }));
        return { content: [{ type: 'text', text: JSON.stringify(list) }] };
      },
    },
    {
      name: 'get_service_details',
      description: 'Get INR pricing, inclusions, duration, and booking link for a ServiceLane service slug.',
      inputSchema: {
        type: 'object',
        required: ['slug'],
        properties: {
          slug: { type: 'string', description: 'Service slug identifier' },
        },
      },
      execute: async (input) => {
        const slug = String(input?.slug ?? '').trim();
        const svc = getServiceBySlug(slug);
        const payload = svc
          ? { ...svc, url: `${window.location.origin}/service/${svc.slug}` }
          : { error: `Service not found: ${slug}` };
        return { content: [{ type: 'text', text: JSON.stringify(payload) }] };
      },
    },
    {
      name: 'list_service_categories',
      description: 'List all 8 ServiceLane service categories, counts, and landing page URLs.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => {
        const categories = SERVICE_CATEGORIES.map((c) => ({
          slug: c.slug,
          name: c.name,
          description: c.description,
          serviceCount: c.subcategories.reduce((acc, sub) => acc + sub.services.length, 0),
          url: `${window.location.origin}/services/${c.slug}`,
        }));
        return { content: [{ type: 'text', text: JSON.stringify(categories) }] };
      },
    },
    {
      name: 'get_serviceable_cities',
      description: 'List Indian cities, popular localities, and default PIN codes covered by ServiceLane.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => ({
        content: [{ type: 'text', text: JSON.stringify(SERVICEABLE_CITIES) }],
      }),
    },
  ];

  for (const tool of tools) {
    try {
      nav.modelContext!.registerTool!(tool);
    } catch {
      // Skip individual tool registration failures on experimental browser polyfills.
    }
  }

  webMcpRegistered = true;
}
