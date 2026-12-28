import type { GiftDraft } from '../types/gift';

const TEMPLATE_MARKER = '<!--__GIFT_DATA__-->';

/**
 * Downloads a 100% self-contained standalone .html file containing the entire
 * museum app, animations, artwork, and the user's exact customized details
 * (names, photos, 6 notes, letter, voice note, custom music, promises, and PIN).
 */
export async function downloadStandaloneHtml(draft: GiftDraft): Promise<void> {
  const res = await fetch(`${import.meta.env.BASE_URL}standalone-template.html`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not load standalone gift template.');
  }
  const templateHtml = await res.text();

  // Safely escape tags and line separators inside embedded JSON so HTML parsers never break
  const safeJson = JSON.stringify(draft)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const herName = (draft.herName.trim() || 'Gift').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase();
  const safeTitle = `${draft.herName.trim() || 'For You'} — A Museum of Us`;
  const injectScript = `<script>window.__GIFT_EMBEDDED__=${safeJson};</script>`;

  let html = templateHtml.includes(TEMPLATE_MARKER)
    ? templateHtml.replace(TEMPLATE_MARKER, () => injectScript)
    : templateHtml.replace('</head>', () => `${injectScript}\n</head>`);

  const escapedTitle = safeTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  html = html.replace(/<title>[^<]*<\/title>/i, () => `<title>${escapedTitle}</title>`);

  // Guarantee clean UTF-8 HTML document header
  html = html.replace(/^\s*<!doctype html>/i, '<!DOCTYPE html>');

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${herName}-museum-of-us.html`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
