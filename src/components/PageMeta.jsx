import { useEffect } from 'react';

const SITE_URL = 'https://www.kore360.in';
const SITE_NAME = 'KORE 360';
// The sharing image index.html ships with; pages that pass their own
// `image` put this back when they unmount.
const DEFAULT_IMAGE = {
  url: 'https://www.kore360.in/og/kore360-hero-2026.jpg',
  type: 'image/jpeg',
  width: '1200',
  height: '630',
  alt: 'Drone view of a cricket stadium with a green outfield and pitch, framed by hills: the opening frame of the KORE 360 hero film.',
};

function setImage({ url, type, width, height, alt }) {
  setMeta('property', 'og:image', url);
  setMeta('property', 'og:image:secure_url', url);
  setMeta('property', 'og:image:type', type);
  setMeta('property', 'og:image:width', width);
  setMeta('property', 'og:image:height', height);
  setMeta('property', 'og:image:alt', alt);
  setMeta('name', 'twitter:image', url);
  setMeta('name', 'twitter:image:alt', alt);
}

function setMeta(attr, key, value) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

// `jsonLd` is one object or an array of them — each gets its own
// <script type="application/ld+json">, added on mount and removed on
// unmount/change so navigating away from an article doesn't leave stale
// structured data sitting in <head> for the next page.
// `fullTitle` overrides the usual "<title> · KORE 360" format (homepage).
// `noindex` adds <meta name="robots" content="noindex">, removed on unmount.
// `image` (absolute URL, 1600×900 WebP blog cover) + `imageAlt` replace the
// default sharing image; `publishedTime` adds article:published_time.
export default function PageMeta({ title, fullTitle: fullTitleOverride, description, path = '/', type = 'website', jsonLd, noindex = false, image, imageAlt, publishedTime }) {
  useEffect(() => {
    const fullTitle = fullTitleOverride || (title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} · Sports Management Careers with Krish Lalwani`);
    document.title = fullTitle;

    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
    }

    setMeta('property', 'og:title', fullTitle);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('property', 'og:type', type);

    const url = `${SITE_URL}${path}`;
    setMeta('property', 'og:url', url);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);

    if (image) setImage({ url: image, type: 'image/webp', width: '1600', height: '900', alt: imageAlt || '' });

    let published = null;
    if (publishedTime) {
      published = document.createElement('meta');
      published.setAttribute('property', 'article:published_time');
      published.setAttribute('content', publishedTime);
      document.head.appendChild(published);
    }

    // Static copies written at build time (prerender-blog-meta.js) carry the
    // same JSON-LD in the HTML; drop them so it isn't duplicated once React
    // adds its own.
    document.querySelectorAll('[data-prerendered]').forEach((el) => el.remove());

    let robots = null;
    if (noindex) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      robots.setAttribute('content', 'noindex');
      document.head.appendChild(robots);
    }

    const scripts = [];
    if (jsonLd) {
      const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      items.forEach((item) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.text = JSON.stringify(item);
        document.head.appendChild(script);
        scripts.push(script);
      });
    }

    // Every routed page renders PageMeta with its own title/path, which
    // makes this the one place that reliably fires after the new page's
    // title is set — a virtual pageview hooked into the router directly
    // (e.g. ScrollToTop) would fire before this effect and report the
    // previous page's title for a moment on every navigation.
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'page_view',
      page_location: url,
      page_path: path,
      page_title: fullTitle,
    });

    return () => {
      scripts.forEach((s) => s.remove());
      robots?.remove();
      published?.remove();
      if (image) setImage(DEFAULT_IMAGE);
      setMeta('property', 'og:type', 'website');
    };
  }, [title, fullTitleOverride, description, path, type, jsonLd, noindex, image, imageAlt, publishedTime]);

  return null;
}
