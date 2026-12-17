import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const { user, loginWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (user) return <Navigate to="/admin" replace />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold">ThinkPress Admin</h1>
        <p className="mt-2 text-sm text-slate-400">
          Restricted access. Sign in with the authorized Google account (<span className="text-slate-200 font-mono">ashishjain76@gmail.com</span>).
        </p>

        <div className="mt-8 flex justify-center">
          <GoogleLogin
            theme="filled_black"
            size="large"
            onSuccess={async (cred) => {
              setError('');
              try {
                await loginWithGoogle(cred.credential);
                navigate('/admin');
              } catch (err) {
                setError(err.message);
              }
            }}
            onError={() => setError('Google Sign-In failed. Check your VITE_GOOGLE_CLIENT_ID and authorized origins.')}
          />
        </div>

        {error && (
          <div className="mt-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
