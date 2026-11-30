import type { EmbeddedPhoto, LocationInfo } from './locations';

// Free-licensed photo fallback. Wikimedia Commons hosts only reusable media;
// we still verify the license string and keep full attribution. No paid API,
// no key, no hotlinking protected images. Non-commercial LiverCity use.
// Docs: https://commons.wikimedia.org/w/api.php

const COMMONS_ENDPOINT = 'https://commons.wikimedia.org/w/api.php';

type CommonsExtMeta = Record<string, { value?: string } | undefined>;

type CommonsPage = {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    descriptionurl?: string;
    extmetadata?: CommonsExtMeta;
  }>;
};

const FREE_LICENSE = /(^|\b)(cc0|cc-zero|public domain|pd|cc-by|cc by|cc-by-sa|cc by-sa|gfdl|fal|copyrighted free use)/i;
const NON_FREE = /(non-?free|fair use|all rights reserved|copyrighted)/i;

function stripHtml(input: string | undefined): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function isFreeLicense(licenseShort: string, usageTerms: string): boolean {
  const text = `${licenseShort} ${usageTerms}`;
  if (NON_FREE.test(text) && !FREE_LICENSE.test(licenseShort)) return false;
  return FREE_LICENSE.test(licenseShort) || FREE_LICENSE.test(usageTerms);
}

export async function searchCommonsPhotos(query: string, limit = 4, signal?: AbortSignal): Promise<EmbeddedPhoto[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrsearch: trimmed,
    gsrnamespace: '6', // File namespace
    gsrlimit: String(Math.max(limit * 3, 12)),
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: '800'
  });
  try {
    const response = await fetch(`${COMMONS_ENDPOINT}?${params.toString()}`, { signal });
    if (!response.ok) return [];
    const data = await response.json() as { query?: { pages?: Record<string, CommonsPage> } };
    const pages = Object.values(data.query?.pages ?? {});
    const photos: EmbeddedPhoto[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!/^image\/(jpeg|png|webp|gif)$/i.test(mime)) continue;
      const meta = info.extmetadata ?? {};
      const licenseShort = stripHtml(meta.LicenseShortName?.value);
      const usageTerms = stripHtml(meta.UsageTerms?.value);
      if (!isFreeLicense(licenseShort, usageTerms)) continue;
      const src = info.thumburl || info.url;
      if (!src) continue;
      const author = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value) || 'Wikimedia Commons';
      const source = info.descriptionurl || info.url || 'https://commons.wikimedia.org/';
      photos.push({
        src,
        caption: stripHtml(meta.ImageDescription?.value) || (page.title ?? '').replace(/^File:/, ''),
        credit: `${author} · ${licenseShort || 'Wikimedia Commons'} · Wikimedia Commons`,
        origin: 'commons',
        source,
        license: licenseShort || usageTerms || undefined,
        licenseUrl: stripHtml(meta.LicenseUrl?.value) || undefined
      });
      if (photos.length >= limit) break;
    }
    return photos;
  } catch {
    return [];
  }
}

// Resolve embeddable photos in priority order:
//   1. photos uploaded by the user and already approved (gallery)
//   2. curated internet photos with verified reuse + attribution (photos)
//   3. free-licensed Wikimedia Commons photos (async, attribution kept)
// Returns [] when nothing safe to show exists, so the block can be hidden.
export async function resolveLocationPhotos(location: LocationInfo, signal?: AbortSignal): Promise<EmbeddedPhoto[]> {
  const own = location.gallery ?? [];
  if (own.length) {
    return own.map((photo) => ({ ...photo, origin: 'curated' as const }));
  }
  const curated = location.photos ?? [];
  // Iconic internet photos (free-licensed + attribution) count as verified photos.
  const iconic = location.iconicPhotos ?? [];
  if (curated.length || iconic.length) return [...curated, ...iconic];
  // Free-licensed photo search works better with a short name than a full address.
  const query = (location.photosQuery ?? `${location.name} Liverpool`).replace(/\s+/g, ' ').trim();
  return searchCommonsPhotos(query, 4, signal);
}
