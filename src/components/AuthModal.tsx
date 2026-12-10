import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Copy, Check, Loader2, X } from 'lucide-react';
import { api, setMemorySessionToken } from '../lib/api';
import { FIREBASE_PROJECT_ID, signInWithGoogle } from '../lib/firebase';
import type { UserProfile } from '../lib/types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Forgot/Reset password state
  const [resetRequested, setResetRequested] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [previewCodeHint, setPreviewCodeHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setUnauthorizedDomain(null);
    setNotice(null);
    setResetRequested(false);
    setPreviewCodeHint(null);
  };

  const handleCopyDomain = () => {
    if (!unauthorizedDomain) return;
    navigator.clipboard?.writeText(unauthorizedDomain).catch(() => {});
    setCopiedDomain(true);
    window.setTimeout(() => setCopiedDomain(false), 2000);
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setError(null);
    setUnauthorizedDomain(null);
    try {
      setMemorySessionToken(null);
      const result = await signInWithGoogle();
      if (result.mode === 'oauth-token') {
        const res = await api.googleTokenLogin(result.accessToken);
        setMemorySessionToken(res.token);
        onAuthSuccess(res.user);
      } else {
        const me = await api.getMe();
        onAuthSuccess(me.user);
      }
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const rawMsg = err instanceof Error ? err.message : '';
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
        setUnauthorizedDomain(window.location.hostname);
        setError(null);
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in window was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Allow popups for this site or sign in with email below.');
      } else {
        setError(rawMsg || 'Google sign-in could not be completed. You can also sign in with email below.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        setMemorySessionToken(res.token);
        onAuthSuccess(res.user);
        onClose();
      } else if (mode === 'register') {
        const res = await api.register(fullName, email, password);
        setMemorySessionToken(res.token);
        onAuthSuccess(res.user);
        onClose();
      } else if (mode === 'forgot') {
        if (!resetRequested) {
          const res = await api.forgotPassword(email);
          setResetRequested(true);
          setNotice(res.message);
          if (res.previewResetCode) {
            setPreviewCodeHint(res.previewResetCode);
          }
        } else {
          const res = await api.resetPassword(email, resetCode, newPassword);
          setNotice(res.message);
          setResetRequested(false);
          setResetCode('');
          setNewPassword('');
          setPreviewCodeHint(null);
          setMode('login');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/12 bg-[#12121C] p-6 sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#A78BFA]">FINDORA Account</p>
            <h2 id="auth-modal-title" className="mt-1 font-display text-2xl font-bold text-white">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Create your account'
                  : 'Reset your password'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        {mode !== 'forgot' && (
          <div className="mt-5 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#09090F] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Google Auth Button */}
        {mode !== 'forgot' && (
          <>
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-[#09090F] px-4 text-sm font-medium text-white transition-colors hover:border-white/30 hover:bg-white/[0.04] disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L2.18 7.07C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.87c-.98.66-2.23 1.06-3.58 1.06-2.86 0-5.29-1.93-6.16-4.53L2.18 16.93C3.99 20.53 7.7 23 12 23z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#71717A]">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span>or continue with email</span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>
          </>
        )}

        {unauthorizedDomain && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-100"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white">
                  Authorize this domain for Google Sign-In
                </p>
                <p className="mt-1 leading-relaxed text-amber-100/85">
                  Add{' '}
                  <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-white">
                    {unauthorizedDomain}
                  </code>{' '}
                  in Firebase Authentication → Settings → Authorized domains, or sign in with email
                  below right away.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-amber-400/35 bg-black/30 px-2.5 text-[11px] font-medium text-white hover:bg-black/50"
                  >
                    {copiedDomain ? (
                      <>
                        <Check className="h-3 w-3 text-[#22C55E]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy domain</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-7 items-center rounded-md bg-amber-500/20 px-2.5 text-[11px] font-medium text-amber-100 hover:bg-amber-500/30"
                  >
                    Open Auth Settings
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 p-3 text-xs text-[#BBF7D0]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <p>{notice}</p>
              {previewCodeHint && (
                <p className="mt-1 font-mono text-white">
                  Recovery code: <strong>{previewCodeHint}</strong>
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#D4D4D8]">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Blake"
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-3.5 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#D4D4D8]">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-3.5 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#D4D4D8]">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-[#A78BFA] hover:text-white"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-3.5 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
            </div>
          )}

          {mode === 'forgot' && resetRequested && (
            <>
              <div>
                <label htmlFor="reset-code" className="block text-xs font-medium text-[#D4D4D8]">
                  6-Digit Recovery Code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-3.5 font-mono text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
              </div>
              <div>
                <label htmlFor="new-password" className="block text-xs font-medium text-[#D4D4D8]">
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-3.5 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] text-sm font-semibold text-white transition-colors hover:bg-[#7C3AED] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : resetRequested
                    ? 'Update Password'
                    : 'Send Recovery Code'}
            </span>
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-1 text-center text-xs text-[#A1A1AA] hover:text-white"
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
