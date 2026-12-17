function escapeAttr(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Skip static assets, XML/TXT endpoints, and admin routes
  if (
    request.method !== 'GET' ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/admin') ||
    /\.[a-z0-9]{2,5}$/i.test(url.pathname)
  ) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') || !env.API_BASE_URL) {
    return response;
  }

  try {
    const apiBase = env.API_BASE_URL.replace(/\/$/, '');
    const seoRes = await fetch(
      `${apiBase}/api/public/seo?path=${encodeURIComponent(url.pathname)}`,
      { cf: { cacheTtl: 300, cacheEverything: true } }
    );
    if (!seoRes.ok) return response;
    const seo = await seoRes.json();

    const canonical = seo.canonical || url.href;
    const ogTags = [
      `<meta name="description" content="${escapeAttr(seo.description)}" />`,
      `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
      `<meta property="og:type" content="${escapeAttr(seo.type || 'website')}" />`,
      `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
      `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
      `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
      seo.image ? `<meta property="og:image" content="${escapeAttr(seo.image)}" />` : '',
      `<meta name="twitter:card" content="${seo.image ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`,
      `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`,
      seo.image ? `<meta name="twitter:image" content="${escapeAttr(seo.image)}" />` : '',
      seo.jsonLd ? `<script type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>` : '',
      seo.adsenseEnabled && seo.adsensePublisherId
        ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeAttr(seo.adsensePublisherId)}" crossorigin="anonymous"></script>`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    return new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(seo.title || 'Ashish Jain');
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.remove();
        },
      })
      .on('head', {
        element(el) {
          el.append(ogTags, { html: true });
        },
      })
      .transform(response);
  } catch {
    return response;
  }
}
