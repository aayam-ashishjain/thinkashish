export function buildShareUrls({ url, title, excerpt = '', tags = [] }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const hashtagStr = (tags || [])
    .slice(0, 4)
    .map((t) => t.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean)
    .join(',');

  const xText = encodeURIComponent(`${title}${excerpt ? ` — ${excerpt.slice(0, 120)}` : ''}`);

  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    linkedinArticleComposer: 'https://www.linkedin.com/article/new/',
    twitter: `https://twitter.com/intent/tweet?text=${xText}&url=${encodedUrl}${hashtagStr ? `&hashtags=${hashtagStr}` : ''}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}\n${url}`)}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
  };
}

// Copies rich HTML + plain text formatted cleanly for LinkedIn's "Write Article" editor
export async function copyHtmlForLinkedInArticle({ title, contentHtml, canonicalUrl }) {
  const footer = `<p><em>Originally published at <a href="${canonicalUrl}">${canonicalUrl}</a></em></p>`;
  const htmlPayload = `<h1>${title}</h1>${contentHtml}${footer}`;
  const plainText = `${title}\n\n${contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n\nOriginally published at ${canonicalUrl}`;

  if (navigator.clipboard && window.ClipboardItem) {
    const item = new ClipboardItem({
      'text/html': new Blob([htmlPayload], { type: 'text/html' }),
      'text/plain': new Blob([plainText], { type: 'text/plain' }),
    });
    await navigator.clipboard.write([item]);
    return;
  }
  await navigator.clipboard.writeText(plainText);
}

// Generates a crisp 1080x1920 (9:16) Story Card PNG for Facebook / Instagram Stories
export async function generateStoryCardBlob({ title, category = 'ARTICLE', author = 'Ashish Jain', siteDomain = 'thinkashish.in', accentColor = '#2563eb' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // Rich editorial dark gradient background
  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, '#020617');
  grad.addColorStop(0.55, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 1080; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }
  for (let y = 0; y < 1920; y += 90) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Accent bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(96, 360, 140, 14);

  // Category label
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(String(category).toUpperCase(), 96, 445);

  // Wrapped editorial headline
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 84px Georgia, serif';
  const words = String(title).split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > 888 && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  let y = 570;
  for (const line of lines.slice(0, 7)) {
    ctx.fillText(line, 96, y);
    y += 110;
  }

  // Bottom author + link pill
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(96, 1520, 888, 190);
  ctx.fillStyle = accentColor;
  ctx.fillRect(96, 1520, 12, 190);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(author, 144, 1595);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Read full article -> ${siteDomain}`, 144, 1658);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
