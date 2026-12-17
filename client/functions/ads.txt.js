export async function onRequestGet({ env }) {
  if (!env.API_BASE_URL) {
    return new Response('# Configure API_BASE_URL in Cloudflare Pages env', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  try {
    const res = await fetch(`${env.API_BASE_URL.replace(/\/$/, '')}/api/public/ads-txt`, {
      cf: { cacheTtl: 600, cacheEverything: true },
    });
    const text = await res.text();
    return new Response(text, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
    });
  } catch {
    return new Response('', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
