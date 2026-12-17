function escXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function onRequestGet({ request, env }) {
  const origin = (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
  let posts = [];
  if (env.API_BASE_URL) {
    try {
      const res = await fetch(`${env.API_BASE_URL.replace(/\/$/, '')}/api/public/posts?limit=25`, {
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      if (res.ok) {
        const data = await res.json();
        posts = data.posts || [];
      }
    } catch {}
  }

  const items = posts
    .map(
      (p) => `    <item>
      <title>${escXml(p.title)}</title>
      <link>${origin}/blog/${escXml(p.slug)}</link>
      <guid>${origin}/blog/${escXml(p.slug)}</guid>
      <description>${escXml(p.excerpt || '')}</description>
      <pubDate>${new Date(p.published_at || p.created_at).toUTCString()}</pubDate>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Articles RSS Feed</title>
    <link>${origin}</link>
    <description>Latest articles and technical insights</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
