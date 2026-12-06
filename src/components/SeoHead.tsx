import React, { useEffect } from 'react';
import { SERVICEABLE_CITIES } from '../data/storefrontData';

const SITE_ORIGIN = 'https://servicelane.in';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/assets/servicelane-logo.jpg`;

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqSchemaItem {
  question: string;
  answer: string;
}

export interface HowToStepItem {
  name: string;
  text: string;
}

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath: string;
  keywords?: string;
  ogType?: 'website' | 'article';
  image?: string;
  noIndex?: boolean;
  schemaGraph?: Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path === '/' ? '/' : item.path}`,
    })),
  };
}

export function buildFaqSchema(faqs: FaqSchemaItem[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHowToSchema(name: string, steps: HowToStepItem[]): Record<string, unknown> {
  return {
    '@type': 'HowTo',
    name,
    step: steps.map((step, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

export function buildLocalBusinessSchema(): Record<string, unknown> {
  return {
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${SITE_ORIGIN}/#localbusiness`,
    name: 'ServiceLane',
    legalName: 'AutoNeural Solutions Private Limited',
    url: `${SITE_ORIGIN}/`,
    image: DEFAULT_IMAGE,
    telephone: '+91-74391-19231',
    email: 'info@servicelane.in',
    priceRange: '₹89 - ₹4,199+',
    sameAs: [
      'https://www.autoneural.in',
      'https://github.com/warriorbiswas-tech/servicelance',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Salt Lake, Sector V & Golaghata Road, Dakshindari',
      addressLocality: 'Kolkata',
      addressRegion: 'West Bengal',
      postalCode: '700064',
      addressCountry: 'IN',
    },
    areaServed: SERVICEABLE_CITIES.map((c) => ({
      '@type': 'City',
      name: c.city,
    })),
  };
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  canonicalPath,
  keywords,
  ogType = 'website',
  image = DEFAULT_IMAGE,
  noIndex = false,
  schemaGraph,
}) => {
  const fullTitle = title.includes('ServiceLane') ? title : `${title} | ServiceLane`;
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath === '/' ? '/' : canonicalPath}`;
  const serializedSchema = schemaGraph && schemaGraph.length > 0
    ? JSON.stringify({ '@context': 'https://schema.org', '@graph': schemaGraph })
    : '';

  useEffect(() => {
    document.title = fullTitle;
    upsertCanonical(canonicalUrl);
    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'robots',
      noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );
    if (keywords) {
      upsertMeta('name', 'keywords', keywords);
    }
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', image);

    let script = document.head.querySelector<HTMLScriptElement>('script[data-sl-route-schema="true"]');
    if (serializedSchema) {
      if (!script) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-sl-route-schema', 'true');
        document.head.appendChild(script);
      }
      script.textContent = serializedSchema;
    } else if (script) {
      script.remove();
    }

    return () => {
      const existing = document.head.querySelector('script[data-sl-route-schema="true"]');
      if (existing) existing.remove();
    };
  }, [fullTitle, description, canonicalUrl, keywords, ogType, image, noIndex, serializedSchema]);

  return null;
};
