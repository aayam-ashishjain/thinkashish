INSERT INTO categories (name, slug, description)
VALUES
  ('AI & Architecture', 'ai-architecture', 'Production LLM systems, enterprise architecture, and AI governance.'),
  ('Agile & Delivery', 'agile-delivery', 'Technical program management, Scrum practices, and delivery leadership.'),
  ('Data Engineering', 'data-engineering', 'Databricks, Medallion Architecture, PySpark, and cloud FinOps.'),
  ('Investing & Finance', 'investing-finance', 'Stock market explainers, portfolio strategy, and financial literacy.'),
  ('Leadership', 'leadership', 'Executive decision-making, team building, and career notes.'),
  ('General', 'general', 'General essays and announcements.')
ON CONFLICT (name) DO NOTHING;

INSERT INTO site_config (key, value)
VALUES
(
  'general',
  '{
    "siteName": "Ashish Jain",
    "logoUrl": "",
    "punchline": "Practical Architecture, Delivery & Investing",
    "tagline": "Technology Leadership, Architecture & Practical Engineering",
    "siteUrl": "https://thinkashish.in",
    "ownerName": "Ashish Jain",
    "ownerRole": "Technical Project Manager, Architect & Builder",
    "ownerBio": "Writing candid essays on enterprise delivery, AI systems in production, data platforms, and modern software craftsmanship.",
    "ownerAvatar": "",
    "contactEmail": "ashishjain76@gmail.com",
    "youtubeChannelId": "",
    "social": {
      "linkedin": "https://www.linkedin.com",
      "twitter": "https://x.com",
      "youtube": "https://www.youtube.com",
      "github": "https://github.com",
      "facebook": "https://www.facebook.com"
    },
    "seo": {
      "defaultTitle": "Ashish Jain — Articles, Videos & Executive Portfolio",
      "defaultDescription": "Essays on technical delivery, AI architecture, data engineering, YouTube explainers, and executive profile.",
      "defaultOgImage": ""
    }
  }'::jsonb
),
(
  'theme',
  '{
    "defaultMode": "dark",
    "accentColor": "#2563eb",
    "fontPairing": "editorial",
    "showReadingProgress": true
  }'::jsonb
),
(
  'adsense',
  '{
    "enabled": false,
    "publisherId": "",
    "adsTxt": "# Add your Google AdSense line here, e.g. google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0",
    "slots": {
      "header": { "enabled": false, "slotId": "" },
      "midArticle": { "enabled": true, "slotId": "" },
      "sidebar": { "enabled": true, "slotId": "" },
      "footer": { "enabled": false, "slotId": "" }
    }
  }'::jsonb
),
(
  'menus',
  '{
    "header": [
      { "id": "m-home", "label": "Home", "url": "/", "external": false, "children": [] },
      {
        "id": "m-blog",
        "label": "Blog",
        "url": "/blog",
        "external": false,
        "children": [
          { "id": "m-blog-all", "label": "All Articles", "url": "/blog", "external": false },
          { "id": "m-blog-ai", "label": "AI & Architecture", "url": "/blog?category=AI%20%26%20Architecture", "external": false },
          { "id": "m-blog-delivery", "label": "Agile & Delivery", "url": "/blog?category=Agile%20%26%20Delivery", "external": false }
        ]
      },
      { "id": "m-videos", "label": "Videos", "url": "/videos", "external": false, "children": [] },
      { "id": "m-resume", "label": "Resume", "url": "/resume", "external": false, "children": [] },
      { "id": "m-contact", "label": "Work With Me", "url": "/contact", "external": false, "children": [] }
    ],
    "footer": [
      { "id": "f-about", "label": "About", "url": "/p/about", "external": false },
      { "id": "f-privacy", "label": "Privacy Policy", "url": "/p/privacy-policy", "external": false },
      { "id": "f-rss", "label": "RSS Feed", "url": "/rss.xml", "external": true }
    ]
  }'::jsonb
),
(
  'homepage',
  '{
    "sections": [
      {
        "id": "sec-hero",
        "type": "hero",
        "visible": true,
        "data": {
          "eyebrow": "PRACTITIONER NOTES & EXECUTIVE PORTFOLIO",
          "headline": "Sharp thinking on AI systems, enterprise delivery, and building things that actually ship.",
          "subheadline": "No corporate fluff. Deep-dive engineering articles, YouTube explainers, and lessons from leading high-stakes software programs.",
          "primaryCtaLabel": "Read Latest Articles",
          "primaryCtaUrl": "/blog",
          "secondaryCtaLabel": "View Executive Resume",
          "secondaryCtaUrl": "/resume",
          "stats": [
            { "label": "Focus", "value": "AI & Data" },
            { "label": "Delivery", "value": "Enterprise Scale" },
            { "label": "Format", "value": "Articles + Video" }
          ]
        }
      },
      {
        "id": "sec-featured-posts",
        "type": "featured_posts",
        "visible": true,
        "data": {
          "title": "Latest Essays & Deep Dives",
          "subtitle": "Actionable breakdowns from real production environments.",
          "count": 6
        }
      },
      {
        "id": "sec-ad-mid",
        "type": "ad_slot",
        "visible": false,
        "data": {
          "slotKey": "header"
        }
      },
      {
        "id": "sec-youtube",
        "type": "youtube_hub",
        "visible": true,
        "data": {
          "title": "Watch on YouTube",
          "subtitle": "Concise visual explainers and technical walkthroughs.",
          "count": 3
        }
      },
      {
        "id": "sec-resume",
        "type": "resume_highlights",
        "visible": true,
        "data": {
          "title": "Executive Track Record",
          "subtitle": "Bridging enterprise architecture, data platforms, and disciplined delivery."
        }
      },
      {
        "id": "sec-newsletter",
        "type": "newsletter_cta",
        "visible": true,
        "data": {
          "title": "Get new essays straight to your inbox",
          "subtitle": "Zero spam. Just one practical breakdown whenever a new article drops.",
          "buttonLabel": "Subscribe"
        }
      }
    ]
  }'::jsonb
),
(
  'resume',
  '{
    "fullName": "Ashish Jain",
    "headline": "Technical Project Manager | Enterprise Architecture, Data Platforms & AI Implementation",
    "location": "NCR, India",
    "email": "ashishjain76@gmail.com",
    "website": "https://thinkashish.in",
    "pdfUrl": "",
    "summary": "Hands-on technology leader with deep experience steering complex enterprise delivery, cloud data platforms, Agile transformations, and production AI initiatives. Equally comfortable reviewing architecture diagrams with engineers and aligning ROI trade-offs with executive stakeholders.",
    "coreCompetencies": [
      "Technical Program Management",
      "Enterprise Architecture",
      "Databricks & Cloud Data Platforms",
      "Production LLM Systems",
      "Agile & Scrum Delivery",
      "Cloud FinOps",
      "Full-Stack Prototyping",
      "Stakeholder Alignment"
    ],
    "experience": [
      {
        "id": "exp-1",
        "role": "Independent Technology Advisor & Builder",
        "company": "Advisory & Product Studio",
        "period": "Present",
        "location": "India / Global",
        "highlights": [
          "Advise leadership teams on AI rollout governance, production failure modes, and data platform FinOps.",
          "Design and ship full-stack web applications using modern zero-overhead cloud stacks.",
          "Publish technical articles, books, and video explainers for engineering leaders."
        ]
      },
      {
        "id": "exp-2",
        "role": "Senior Technical Project & Delivery Leader",
        "company": "Enterprise Technology Programs",
        "period": "Previous Experience",
        "location": "India / Global",
        "highlights": [
          "Led multi-disciplinary distributed teams delivering mission-critical enterprise analytics and software modernization.",
          "Established disciplined delivery cadences, risk registers, and architecture review boards."
        ]
      }
    ],
    "publications": [
      {
        "id": "pub-1",
        "title": "The Medallion Architecture, Ultimate Edition",
        "publisher": "Amazon KDP",
        "year": "2026",
        "url": ""
      }
    ],
    "education": [
      {
        "id": "edu-1",
        "degree": "Engineering / Technology Management",
        "institution": "Update via Admin -> Resume Editor",
        "year": ""
      }
    ]
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

INSERT INTO posts (
  type, title, slug, excerpt, content_html, category, tags, status, is_featured,
  seo_title, seo_description, reading_time_mins, published_at
)
VALUES
(
  'post',
  'Why Most Production AI Features Fail Quietly After Week Three',
  'why-production-ai-features-fail-quietly',
  'Demos look effortless. Production traffic exposes prompt drift, silent latency spikes, and missing fallback paths within twenty-one days.',
  '<h2>The Week-Three Cliff</h2><p>Every AI prototype dazzles in a boardroom review. Three curated inputs, one clean response, and everyone signs off on the roadmap.</p><p>Then real users arrive. Inputs grow messy, upstream context bloats, and token costs creep upward while accuracy quietly erodes.</p><h3>Three Guardrails That Actually Hold</h3><ul><li><strong>Structured output contracts:</strong> Never parse raw prose downstream. Enforce strict schemas and validate before persisting.</li><li><strong>Deterministic fallbacks:</strong> When model latency crosses your SLA threshold, degrade gracefully instead of hanging the request.</li><li><strong>Weekly failure audits:</strong> Review twenty random production transcripts every Friday. Dashboards hide nuance; transcripts reveal it immediately.</li></ul><blockquote><p>Treat an LLM call like an unreliable external microservice, never like a deterministic library function.</p></blockquote>',
  'AI & Architecture',
  ARRAY['AI', 'Architecture', 'Production', 'Engineering'],
  'published',
  TRUE,
  'Why Most Production AI Features Fail Quietly After Week Three',
  'Practical guardrails for keeping LLM features reliable past the demo phase: schema contracts, deterministic fallbacks, and transcript audits.',
  4,
  NOW()
),
(
  'page',
  'About',
  'about',
  'About Ashish Jain and this publication.',
  '<h2>Welcome</h2><p>This site brings together my long-form technical writing, YouTube explainers, and executive profile. Edit this page anytime from <strong>Admin -&gt; Posts &amp; Pages</strong>.</p>',
  'General',
  ARRAY['about'],
  'published',
  FALSE,
  'About Ashish Jain',
  'Background, writing focus, and ways to connect.',
  1,
  NOW()
),
(
  'page',
  'Privacy Policy',
  'privacy-policy',
  'Privacy policy, cookies, and Google AdSense disclosure.',
  '<h2>Privacy &amp; Advertising Disclosure</h2><p>We respect your privacy. Email addresses submitted through contact or newsletter forms are used strictly to respond to inquiries or deliver requested updates.</p><p>This site may display advertisements served by Google AdSense. Third-party vendors, including Google, use cookies to serve ads based on prior visits to this or other websites. You can manage ad personalization in your Google Ad Settings.</p>',
  'General',
  ARRAY['privacy'],
  'published',
  FALSE,
  'Privacy Policy',
  'Privacy policy and Google AdSense cookie disclosure.',
  2,
  NOW()
)
ON CONFLICT (slug) DO NOTHING;
