export async function onRequestGet({ request, env }) {
  const origin = (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
  const staticPaths = ['/', '/blog', '/videos', '/resume', '/contact'];
  let dynamicUrls = [];

  if (env.API_BASE_URL) {
    try {
      const res = await fetch(`${env.API_BASE_URL.replace(/\/$/, '')}/api/public/sitemap-data`, {
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      if (res.ok) {
        const data = await res.json();
        dynamicUrls = (data.items || []).map((item) => ({
          loc: `${origin}${item.type === 'page' ? '/p/' : '/blog/'}${item.slug}`,
          lastmod: item.updated_at || item.published_at || new Date().toISOString(),
        }));
      }
    } catch {}
  }

  const now = new Date().toISOString();
  const entries = [
    ...staticPaths.map((p) => ({ loc: `${origin}${p === '/' ? '' : p}`, lastmod: now })),
    ...dynamicUrls,
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc><lastmod>${e.lastmod}</lastmod></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
