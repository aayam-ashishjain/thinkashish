import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/seo';

export default function CustomPageView() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    apiFetch(`/api/public/pages/${slug}`)
      .then((res) => {
        setPage(res.page);
        setPageMeta({ title: res.page.seo_title || res.page.title, description: res.page.seo_description || res.page.excerpt });
      })
      .catch((err) => setError(err.message));
  }, [slug]);

  if (error) return <div className="max-w-3xl mx-auto px-4 py-20 text-center text-slate-500">{error}</div>;
  if (!page) return <div className="max-w-3xl mx-auto px-4 py-20 text-slate-500">Loading...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight mb-8">{page.title}</h1>
      <div className="prose prose-lg dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: page.content_html }} />
    </div>
  );
}
