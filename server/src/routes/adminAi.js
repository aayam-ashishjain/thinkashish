import { Router } from 'express';

const router = Router();

function stripHtml(html = '') {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

router.post('/generate-seo', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the Render server. Add it in Render Environment Variables to enable AI SEO generation.',
      });
    }

    const { title = '', excerpt = '', content_html = '', category = '' } = req.body || {};
    const plainContent = stripHtml(content_html).slice(0, 14000);

    if (!title.trim() && plainContent.length < 30) {
      return res.status(400).json({
        error: 'Write a headline or at least a few sentences of blog content before generating SEO metadata.',
      });
    }

    const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const prompt = [
      'You are an expert technical SEO strategist. Analyze the blog post below and produce:',
      '1. seo_title: A crisp, search-optimized HTML title tag strictly under 60 characters. No quotes, no fluff.',
      '2. seo_description: A high-CTR meta description between 130 and 158 characters summarizing the concrete takeaway.',
      '3. tags: An array of 5 to 7 concise, relevant tags (1 to 3 words each, no # symbols).',
      '',
      `Category: ${category || 'General'}`,
      `Title: ${title || '(Untitled)'}`,
      excerpt ? `Excerpt: ${excerpt}` : '',
      `Content:\n${plainContent || '(Use the title and excerpt above)'}`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              seo_title: { type: 'STRING' },
              seo_description: { type: 'STRING' },
              tags: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
            },
            required: ['seo_title', 'seo_description', 'tags'],
          },
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const msg = data?.error?.message || `Gemini API returned ${response.status}`;
      return res.status(502).json({ error: `AI generation failed: ${msg}` });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);

    const seoTitle = String(parsed.seo_title || '').trim().slice(0, 65);
    const seoDescription = String(parsed.seo_description || '').trim().slice(0, 165);
    const cleanTags = Array.isArray(parsed.tags)
      ? Array.from(
          new Set(
            parsed.tags
              .map((t) => String(t).replace(/^#+/, '').trim())
              .filter(Boolean)
          )
        ).slice(0, 8)
      : [];

    return res.json({
      seo_title: seoTitle,
      seo_description: seoDescription,
      tags: cleanTags,
      tags_csv: cleanTags.join(', '),
      model,
    });
  } catch (err) {
    console.error('AI SEO generation error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate SEO metadata with AI' });
  }
});

export default router;
