export async function onRequestGet({ request, env }) {
  const origin = (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
  const body = `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
