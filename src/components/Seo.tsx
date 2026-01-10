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
}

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

export function Seo({
  title,
  description,
  ogTitle,
  ogDescription,
  ogType = 'website',
  ogImage,
  ogUrl,
  twitterCard = 'summary_large_image',
}: SeoProps) {
  const location = useLocation();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = title;

    const siteUrl = import.meta.env.VITE_SITE_URL?.trim();
    const origin = siteUrl || window.location.origin;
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
  }, [
    title,
    description,
    ogTitle,
    ogDescription,
    ogType,
    ogImage,
    ogUrl,
    twitterCard,
    location.pathname,
    location.search,
  ]);

  return null;
}
