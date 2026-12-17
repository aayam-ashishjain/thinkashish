import { XMLParser } from 'fast-xml-parser';

export function extractYouTubeId(input = '') {
  const trimmed = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match) return match[1];
  }
  return null;
}

export async function fetchYouTubeChannelFeed(channelId) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`YouTube RSS fetch failed (${res.status})`);
  }
  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
  const parsed = parser.parse(xml);
  const entries = parsed?.feed?.entry || [];
  const list = Array.isArray(entries) ? entries : [entries];

  return list
    .map((entry) => {
      const videoId = entry['yt:videoId'];
      if (!videoId) return null;
      const group = entry['media:group'] || {};
      const thumb = group['media:thumbnail']?.['@_url'] || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      return {
        youtube_id: videoId,
        title: entry.title || 'Untitled Video',
        description: String(group['media:description'] || '').slice(0, 600),
        thumbnail_url: thumb,
        published_at: entry.published || new Date().toISOString(),
      };
    })
    .filter(Boolean);
}
