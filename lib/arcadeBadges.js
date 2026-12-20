import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARCADE_PROFILES = [
  { season: 2, url: 'https://www.skills.google/public_profiles/60b24b7c-4510-499a-95ea-3f6c6575b5c3' },
  { season: 1, url: 'https://www.skills.google/public_profiles/96383db9-a431-4a99-9d7d-88bb7a4c72bb' }
];
const BADGE_CACHE_TTL_MS = 15 * 60 * 1000;

let badgeCache = null;
let badgeCacheTime = 0;

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafeHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseProfileBadges(html, season) {
  const blocks = html.split(/class=['"]profile-badge['"]/).slice(1);
  const badges = [];
  for (const block of blocks) {
    const linkMatch = block.match(/<a[^>]+class=['"]badge-image['"][^>]+href=['"]([^"']+)['"]/);
    const imgMatch = block.match(/<img[^>]+src=['"]([^"']+)['"]/);
    const titleMatch = block.match(/ql-title-medium[^>]*>([\s\S]*?)<\/span>/);
    const dateMatch = block.match(/ql-body-medium[^>]*>([\s\S]*?)<\/span>/);
    if (!titleMatch || !imgMatch) continue;
    const image = decodeHtmlEntities(imgMatch[1]);
    const url = linkMatch ? decodeHtmlEntities(linkMatch[1]) : '';
    const title = decodeHtmlEntities(titleMatch[1]);
    const earned = dateMatch ? decodeHtmlEntities(dateMatch[1]) : '';
    if (!isSafeHttpsUrl(image) || (url && !isSafeHttpsUrl(url))) continue;
    badges.push({ season, title, earned, image, url });
  }
  return badges;
}

function readSnapshot() {
  const candidates = [
    path.join(process.cwd(), 'asset', 'data', 'arcade-badges.json'),
    path.join(__dirname, '..', 'asset', 'data', 'arcade-badges.json')
  ];
  for (const fallbackPath of candidates) {
    if (fs.existsSync(fallbackPath)) {
      const snapshot = JSON.parse(fs.readFileSync(fallbackPath, 'utf-8'));
      return { ...snapshot, source: 'snapshot' };
    }
  }
  return null;
}

export async function getArcadeBadges() {
  const now = Date.now();
  if (badgeCache && now - badgeCacheTime < BADGE_CACHE_TTL_MS) {
    return badgeCache;
  }

  try {
    const results = await Promise.all(
      ARCADE_PROFILES.map(async ({ season, url }) => {
        const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const html = await response.text();
        return parseProfileBadges(html, season);
      })
    );
    const season2 = results[0];
    const season1 = results[1];
    if (season1.length === 0 && season2.length === 0) {
      throw new Error('No badges parsed');
    }
    const payload = {
      updatedAt: new Date().toISOString(),
      source: 'live',
      counts: {
        total: season1.length + season2.length,
        season1: season1.length,
        season2: season2.length
      },
      badges: [...season2, ...season1]
    };
    badgeCache = payload;
    badgeCacheTime = now;
    return payload;
  } catch {
    return readSnapshot();
  }
}
