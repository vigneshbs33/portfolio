// Crawlers, link-preview fetchers and speed tests see the finished page at once: no loader, no build animation.
export const BOT_RE = /bot|crawl|spider|slurp|lighthouse|pagespeed|gtmetrix|prerender|inspectiontool|facebookexternalhit|embedly|whatsapp|telegram/i;
export const isBot = () => typeof navigator !== 'undefined' && BOT_RE.test(navigator.userAgent || '');
