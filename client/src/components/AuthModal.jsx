import React, { useState } from 'react';
import { X, ShieldCheck, KeyRound, Github, Sparkles, CheckCircle2, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal({ onToast }) {
  const { user, providers, authModalOpen, setAuthModalOpen, loginDemo, linkSwiggyPkce } = useAuth();
  const [busy, setBusy] = useState(false);
  const [pkcePreview, setPkcePreview] = useState(null);

  if (!authModalOpen) return null;

  const handleDemoLogin = async () => {
    setBusy(true);
    try {
      await loginDemo();
      onToast('Signed in as Arjun Verma (Campus Demo OAuth)');
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSwiggyPkce = async () => {
    setBusy(true);
    try {
      const res = await linkSwiggyPkce();
      setPkcePreview(res.init);
      if (user) {
        onToast('Swiggy OAuth 2.1 + PKCE connected for MCP!');
      } else {
        onToast('PKCE S256 handshake generated — sign in first to link account.');
      }
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-slide-up">
        <div className="px-6 py-5 bg-gradient-to-r from-swiggy-500 to-orange-600 text-white flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              OAuth 2.0 & OAuth 2.1 PKCE
            </div>
            <h2 className="text-xl font-extrabold">
              {user ? 'Account & OAuth Connections' : 'Sign in to Swiggy Campus'}
            </h2>
            <p className="text-xs text-white/90 mt-0.5">
              HttpOnly JWT sessions • RFC 7636 PKCE ready for Swiggy MCP
            </p>
          </div>
          <button
            onClick={() => setAuthModalOpen(false)}
            className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {user && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-ink text-white font-bold flex items-center justify-center text-sm shrink-0">
                {user.avatar?.startsWith('http') ? (
                  <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  user.avatar || user.name.slice(0, 2)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-ink truncate">{user.name}</div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  Provider: {user.provider.toUpperCase()} • {user.hostel}
                </div>
              </div>
            </div>
          )}

          {/* Google OAuth 2.0 */}
          {providers?.google?.enabled ? (
            <a
              href="/api/auth/google"
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-sm text-ink transition"
            >
              <span className="text-base font-extrabold text-blue-600">G</span>
              Continue with Google (OAuth 2.0)
            </a>
          ) : (
            <div className="w-full flex items-center justify-between py-2.5 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
              <span className="font-semibold flex items-center gap-2">
                <span className="text-sm font-extrabold text-slate-400">G</span>
                Google OAuth 2.0
              </span>
              <span className="text-[10px] font-semibold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                Set GOOGLE_CLIENT_ID
              </span>
            </div>
          )}

          {/* GitHub OAuth 2.0 */}
          {providers?.github?.enabled ? (
            <a
              href="/api/auth/github"
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 font-semibold text-sm text-white transition"
            >
              <Github className="w-4 h-4" />
              Continue with GitHub (OAuth 2.0)
            </a>
          ) : (
            <div className="w-full flex items-center justify-between py-2.5 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
              <span className="font-semibold flex items-center gap-2">
                <Github className="w-3.5 h-3.5" />
                GitHub OAuth 2.0
              </span>
              <span className="text-[10px] font-semibold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                Set GITHUB_CLIENT_ID
              </span>
            </div>
          )}

          {/* Campus Demo OAuth */}
          {!user && (
            <button
              onClick={handleDemoLogin}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white font-bold text-sm shadow-sm transition active:scale-95 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              Continue as Campus Demo Student (Arjun)
            </button>
          )}

          {/* Swiggy OAuth 2.1 + PKCE */}
          <div className="pt-2 border-t border-slate-200">
            <button
              onClick={handleSwiggyPkce}
              disabled={busy}
              className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl border font-semibold text-xs transition ${
                user?.swiggyLinked
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-orange-200 bg-swiggy-50 text-swiggy-700 hover:bg-swiggy-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {user?.swiggyLinked ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <KeyRound className="w-4 h-4" />}
                {user?.swiggyLinked ? 'Swiggy MCP Linked (OAuth 2.1 + PKCE)' : 'Connect Swiggy MCP (OAuth 2.1 PKCE)'}
              </span>
              <ExternalLink className="w-3.5 h-3.5 opacity-60" />
            </button>

            {pkcePreview && (
              <div className="mt-2 p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] space-y-1 overflow-x-auto">
                <div className="text-slate-400">// RFC 7636 PKCE Handshake Generated</div>
                <div>method: {pkcePreview.codeChallengeMethod}</div>
                <div className="truncate">challenge: {pkcePreview.codeChallenge}</div>
                <div>scope: {pkcePreview.scope}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
