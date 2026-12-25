import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState({ loading: true, ok: false, email: '', message: '' });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, ok: false, email: '', message: 'Missing unsubscribe token.' });
      return;
    }
    apiFetch('/api/public/newsletter/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => setState({ loading: false, ok: true, email: res.email || '', message: res.message }))
      .catch((err) => setState({ loading: false, ok: false, email: '', message: err.message }));
  }, [token]);

  return (
    <div className="fluid-container py-16 sm:py-24">
      <div className="max-w-lg mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${state.ok ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
          {state.ok ? <CheckCircle2 className="w-6 h-6" /> : <MailX className="w-6 h-6" />}
        </div>
        <h1 className="text-2xl font-bold">
          {state.loading ? 'Updating preferences...' : state.ok ? 'Unsubscribed' : 'Unsubscribe Link Issue'}
        </h1>
        {state.email && <p className="text-xs font-mono text-slate-500">{state.email}</p>}
        <p className="text-sm text-slate-600 dark:text-slate-400">{state.message}</p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
