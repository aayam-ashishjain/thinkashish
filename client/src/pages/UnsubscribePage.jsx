import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState({ loading: true, done: false, restored: false, email: '', message: '', error: '' });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, done: false, restored: false, email: '', message: '', error: 'Missing unsubscribe token.' });
      return;
    }
    apiFetch('/api/public/newsletter/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) =>
        setState({ loading: false, done: true, restored: false, email: res.email || '', message: res.message, error: '' })
      )
      .catch((err) =>
        setState({ loading: false, done: false, restored: false, email: '', message: '', error: err.message })
      );
  }, [token]);

  async function handleResubscribe() {
    try {
      const res = await apiFetch('/api/public/newsletter/resubscribe', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setState((s) => ({ ...s, restored: true, message: res.message, error: '' }));
    } catch (err) {
      setState((s) => ({ ...s, error: err.message }));
    }
  }

  return (
    <div className="fluid-shell py-16 sm:py-24 flex justify-center">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
          {state.restored ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <MailX className="w-6 h-6 text-slate-500" />}
        </div>

        {state.loading ? (
          <p className="text-slate-500">Updating your subscription preferences...</p>
        ) : state.error ? (
          <>
            <h1 className="text-2xl font-bold">Could Not Process Request</h1>
            <p className="text-sm text-rose-500">{state.error}</p>
          </>
        ) : state.restored ? (
          <>
            <h1 className="text-2xl font-bold">You Are Back In!</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{state.message}</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Unsubscribed</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {state.email ? <strong>{state.email}</strong> : 'Your email'} has been removed from future mailings.
            </p>
            {token && token !== 'test-preview' && (
              <button
                onClick={handleResubscribe}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clicked by mistake? Re-subscribe
              </button>
            )}
          </>
        )}

        <div className="pt-2">
          <Link to="/" className="text-sm font-semibold" style={{ color: 'var(--accent-color)' }}>
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
