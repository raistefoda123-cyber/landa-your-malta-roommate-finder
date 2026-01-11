import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SeoProps {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: string;
  ogImage?: string;
  ogUrl?: string;
  twitterCard?: string;
  canonicalUrl?: string;
  jsonLd?: Record<string, unknown> | null;
}

export const getSiteUrl = () => {
  const siteUrl = import.meta.env.VITE_SITE_URL?.trim();
  if (siteUrl) return siteUrl;
  if (typeof window !== 'undefined') return window.location.origin;
  return 'https://landamalta.com';
};

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertLink = (rel: string, href: string) => {
  const selector = `link[rel="${rel}"]`;
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

const upsertJsonLd = (data: Record<string, unknown> | null) => {
  const selector = 'script[data-seo="jsonld"]';
  const existing = document.querySelector(selector) as HTMLScriptElement | null;
  if (!data) {
    if (existing) {
      existing.remove();
    }
    return;
  }

  const el = existing || document.createElement('script');
  el.setAttribute('type', 'application/ld+json');
  el.setAttribute('data-seo', 'jsonld');
  el.textContent = JSON.stringify(data);
  if (!existing) {
    document.head.appendChild(el);
  }
};

export function Seo({
  title,
  description,
  ogTitle,
  ogDescription,
  ogType = 'website',
  ogImage,
  ogUrl,
  twitterCard = 'summary_large_image',
  canonicalUrl,
  jsonLd = null,
}: SeoProps) {
  const location = useLocation();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = title;

    const origin = getSiteUrl();
    const url = ogUrl || `${origin}${location.pathname}${location.search}`;
    const image = ogImage || `${origin}/og.png`;
    const resolvedOgTitle = ogTitle || title;
    const resolvedOgDescription = ogDescription || description;

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', resolvedOgTitle);
    upsertMeta('property', 'og:description', resolvedOgDescription);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:card', twitterCard);
    upsertMeta('name', 'twitter:title', resolvedOgTitle);
    upsertMeta('name', 'twitter:description', resolvedOgDescription);
    upsertMeta('name', 'twitter:image', image);
    if (canonicalUrl) {
      upsertLink('canonical', canonicalUrl);
    } else {
      const existing = document.querySelector('link[rel="canonical"]');
      if (existing) {
        existing.remove();
      }
    }
    upsertJsonLd(jsonLd);
  }, [
    title,
    description,
    ogTitle,
    ogDescription,
    ogType,
    ogImage,
    ogUrl,
    twitterCard,
    canonicalUrl,
    jsonLd,
    location.pathname,
    location.search,
  ]);

  return null;
}
