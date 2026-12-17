import React, { useState } from 'react';
import { Check, Copy, ImageDown, Share2, ExternalLink } from 'lucide-react';
import { buildShareUrls, copyHtmlForLinkedInArticle, generateStoryCardBlob } from '../../lib/share';
import { useSite } from '../../context/SiteContext';

export default function ShareBar({ post, compact = false }) {
  const { site } = useSite();
  const [copiedArticle, setCopiedArticle] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [buildingStory, setBuildingStory] = useState(false);

  const origin = (site?.general?.siteUrl || window.location.origin).replace(/\/$/, '');
  const articleUrl = `${origin}/${post.type === 'page' ? 'p' : 'blog'}/${post.slug}`;
  const urls = buildShareUrls({
    url: articleUrl,
    title: post.title,
    excerpt: post.excerpt,
    tags: post.tags,
  });

  async function handleCopyLinkedInArticle() {
    await copyHtmlForLinkedInArticle({
      title: post.title,
      contentHtml: post.content_html || `<p>${post.excerpt || ''}</p>`,
      canonicalUrl: articleUrl,
    });
    setCopiedArticle(true);
    setTimeout(() => setCopiedArticle(false), 3000);
  }

  async function handleStoryCard() {
    setBuildingStory(true);
    try {
      const domain = origin.replace(/^https?:\/\//, '');
      const blob = await generateStoryCardBlob({
        title: post.title,
        category: post.category,
        author: site?.general?.ownerName || 'Ashish Jain',
        siteDomain: domain,
        accentColor: site?.theme?.accentColor || '#2563eb',
      });
      const file = new File([blob], `${post.slug}-story.png`, { type: 'image/png' });

      // On mobile browsers, open native share sheet (Facebook / Instagram Stories directly)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: post.title,
          text: `${post.title} — ${articleUrl}`,
        });
      } else {
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = `${post.slug}-story-9x16.png`;
        a.click();
        URL.revokeObjectURL(dlUrl);
      }
    } finally {
      setBuildingStory(false);
    }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(articleUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const popup = (href) => window.open(href, '_blank', 'noopener,noreferrer,width=640,height=640');

  return (
    <div className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 ${compact ? 'p-3' : 'p-5'}`}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        <Share2 className="w-3.5 h-3.5" /> 1-Click Distribution
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => popup(urls.linkedin)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0a66c2] text-white hover:opacity-90"
        >
          LinkedIn Post
        </button>

        <button
          type="button"
          onClick={handleCopyLinkedInArticle}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:opacity-90 inline-flex items-center gap-1.5"
          title="Copies formatted HTML ready to paste into LinkedIn Write Article"
        >
          {copiedArticle ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedArticle ? 'Copied! Open LinkedIn Article' : 'Copy for LinkedIn Article'}
        </button>

        {copiedArticle && (
          <a
            href={urls.linkedinArticleComposer}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-500 text-blue-600 dark:text-blue-400 inline-flex items-center gap-1"
          >
            Open Composer <ExternalLink className="w-3 h-3" />
          </a>
        )}

        <button
          type="button"
          onClick={() => popup(urls.twitter)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-black text-white hover:opacity-85"
        >
          X / Twitter
        </button>

        <button
          type="button"
          onClick={() => popup(urls.facebook)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1877f2] text-white hover:opacity-90"
        >
          Facebook
        </button>

        <button
          type="button"
          onClick={handleStoryCard}
          disabled={buildingStory}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-pink-600 to-purple-600 text-white hover:opacity-90 inline-flex items-center gap-1.5"
          title="Generates a 1080x1920 9:16 PNG card for Facebook & Instagram Stories"
        >
          <ImageDown className="w-3.5 h-3.5" />
          {buildingStory ? 'Rendering...' : 'FB / IG Story Card'}
        </button>

        <button
          type="button"
          onClick={() => popup(urls.whatsapp)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#16a34a] text-white hover:opacity-90"
        >
          WhatsApp
        </button>

        <button
          type="button"
          onClick={() => popup(urls.reddit)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#ff4500] text-white hover:opacity-90"
        >
          Reddit
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
        >
          {copiedLink ? 'Link Copied' : 'Copy Link'}
        </button>
      </div>
    </div>
  );
}
