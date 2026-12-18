import { Router } from 'express';
import mammoth from 'mammoth';
import pool from '../db.js';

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

async function callGeminiStructured({ parts, responseSchema, temperature = 0.3 }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the Render server. Add it in Render Environment Variables.'
    );
    err.status = 503;
    throw err;
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
        responseSchema,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    const msg = data?.error?.message || `Gemini API returned ${response.status}`;
    const err = new Error(`AI request failed: ${msg}`);
    err.status = 502;
    throw err;
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    const err = new Error('AI returned an empty response. Try again.');
    err.status = 502;
    throw err;
  }

  return { parsed: JSON.parse(rawText), model };
}

function normalizeResume(raw = {}, fallbackPdfUrl = '') {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const str = (v) => (v === null || v === undefined ? '' : String(v).trim());

  return {
    fullName: str(raw.fullName),
    headline: str(raw.headline),
    location: str(raw.location),
    email: str(raw.email),
    website: str(raw.website),
    pdfUrl: str(raw.pdfUrl || fallbackPdfUrl),
    summary: str(raw.summary),
    coreCompetencies: Array.from(
      new Set(arr(raw.coreCompetencies).map(str).filter(Boolean))
    ).slice(0, 30),
    experience: arr(raw.experience)
      .map((exp, idx) => ({
        id: str(exp?.id) || `exp-${Date.now()}-${idx}`,
        role: str(exp?.role),
        company: str(exp?.company),
        period: str(exp?.period),
        location: str(exp?.location),
        highlights: arr(exp?.highlights).map(str).filter(Boolean),
      }))
      .filter((e) => e.role || e.company),
    publications: arr(raw.publications)
      .map((pub, idx) => ({
        id: str(pub?.id) || `pub-${Date.now()}-${idx}`,
        title: str(pub?.title),
        publisher: str(pub?.publisher),
        year: str(pub?.year),
        url: str(pub?.url),
      }))
      .filter((p) => p.title),
    education: arr(raw.education)
      .map((edu, idx) => ({
        id: str(edu?.id) || `edu-${Date.now()}-${idx}`,
        degree: str(edu?.degree),
        institution: str(edu?.institution),
        year: str(edu?.year),
      }))
      .filter((e) => e.degree || e.institution),
  };
}

// 1. AI SEO Title, Meta Description & Tags generator for blog posts
router.post('/generate-seo', async (req, res) => {
  try {
    const { title = '', excerpt = '', content_html = '', category = '' } = req.body || {};
    const plainContent = stripHtml(content_html).slice(0, 14000);

    if (!title.trim() && plainContent.length < 30) {
      return res.status(400).json({
        error: 'Write a headline or at least a few sentences of blog content before generating SEO metadata.',
      });
    }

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

    const { parsed, model } = await callGeminiStructured({
      parts: [{ text: prompt }],
      temperature: 0.4,
      responseSchema: {
        type: 'OBJECT',
        properties: {
          seo_title: { type: 'STRING' },
          seo_description: { type: 'STRING' },
          tags: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['seo_title', 'seo_description', 'tags'],
      },
    });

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
    return res.status(err.status || 500).json({ error: err.message || 'Failed to generate SEO metadata with AI' });
  }
});

// 2. Upload & Import Resume (PDF, DOCX, TXT, MD, JSON) -> Structured Resume JSON + Optional Auto-Save
router.post('/import-resume', async (req, res) => {
  try {
    const {
      fileName = '',
      mimeType = '',
      fileBase64 = '',
      textContent = '',
      pdfUrl = '',
      autoSave = true,
    } = req.body || {};

    if (!fileBase64 && !textContent) {
      return res.status(400).json({ error: 'Please select a resume file (.pdf, .docx, .txt, .md, or .json).' });
    }

    const lowerName = String(fileName).toLowerCase();
    let existingPdfUrl = '';
    try {
      const cfg = await pool.query("SELECT value FROM site_config WHERE key = 'resume'");
      existingPdfUrl = cfg.rows[0]?.value?.pdfUrl || '';
    } catch {}

    let importedResume = null;
    let usedModel = 'direct-json';

    // Handle direct JSON resume import (works without AI key)
    if (lowerName.endsWith('.json') || mimeType === 'application/json') {
      const jsonStr = textContent || Buffer.from(fileBase64, 'base64').toString('utf8');
      const parsedJson = JSON.parse(jsonStr);
      importedResume = normalizeResume(parsedJson, pdfUrl || existingPdfUrl);
    } else {
      const resumePrompt = [
        'Extract all factual resume information from this document into the exact JSON schema requested.',
        'Rules:',
        '- Preserve exact dates, company names, job titles, metrics, publications/books, and education.',
        '- Never invent or embellish facts not present in the document.',
        '- Put concrete achievements as concise bullet strings inside experience[].highlights.',
        '- Extract key skills/tools/domains into coreCompetencies (up to 18 concise items).',
        '- If a section (like publications) is not present in the resume, return an empty array [].',
      ].join('\n');

      const parts = [];

      if (lowerName.endsWith('.pdf') || mimeType === 'application/pdf') {
        const cleanB64 = String(fileBase64).replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: cleanB64,
          },
        });
        parts.push({ text: resumePrompt });
      } else if (
        lowerName.endsWith('.docx') ||
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        const cleanB64 = String(fileBase64).replace(/^data:[^;]+;base64,/, '');
        const buffer = Buffer.from(cleanB64, 'base64');
        const extracted = await mammoth.extractRawText({ buffer });
        const docText = (extracted.value || '').trim();
        if (docText.length < 20) {
          return res.status(400).json({ error: 'Could not extract readable text from this DOCX file.' });
        }
        parts.push({ text: `${resumePrompt}\n\nRESUME TEXT:\n${docText.slice(0, 35000)}` });
      } else {
        const plain = textContent || Buffer.from(String(fileBase64).replace(/^data:[^;]+;base64,/, ''), 'base64').toString('utf8');
        if (plain.trim().length < 20) {
          return res.status(400).json({ error: 'Uploaded file does not contain enough readable text.' });
        }
        parts.push({ text: `${resumePrompt}\n\nRESUME TEXT:\n${plain.slice(0, 35000)}` });
      }

      const resumeSchema = {
        type: 'OBJECT',
        properties: {
          fullName: { type: 'STRING' },
          headline: { type: 'STRING' },
          location: { type: 'STRING' },
          email: { type: 'STRING' },
          website: { type: 'STRING' },
          summary: { type: 'STRING' },
          coreCompetencies: { type: 'ARRAY', items: { type: 'STRING' } },
          experience: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                role: { type: 'STRING' },
                company: { type: 'STRING' },
                period: { type: 'STRING' },
                location: { type: 'STRING' },
                highlights: { type: 'ARRAY', items: { type: 'STRING' } },
              },
              required: ['role', 'company'],
            },
          },
          publications: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' },
                publisher: { type: 'STRING' },
                year: { type: 'STRING' },
                url: { type: 'STRING' },
              },
              required: ['title'],
            },
          },
          education: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                degree: { type: 'STRING' },
                institution: { type: 'STRING' },
                year: { type: 'STRING' },
              },
              required: ['degree'],
            },
          },
        },
        required: ['fullName', 'summary', 'coreCompetencies', 'experience', 'education'],
      };

      const { parsed, model } = await callGeminiStructured({
        parts,
        responseSchema: resumeSchema,
        temperature: 0.1,
      });
      usedModel = model;
      importedResume = normalizeResume(parsed, pdfUrl || existingPdfUrl);
    }

    if (autoSave) {
      await pool.query(
        `INSERT INTO site_config (key, value, updated_at)
         VALUES ('resume', $1::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()`,
        [JSON.stringify(importedResume)]
      );
    }

    return res.json({
      resume: importedResume,
      saved: Boolean(autoSave),
      model: usedModel,
    });
  } catch (err) {
    console.error('Resume import error:', err);
    return res.status(err.status || 500).json({ error: err.message || 'Failed to import resume' });
  }
});

export default router;
