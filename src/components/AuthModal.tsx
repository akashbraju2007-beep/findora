import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail, Phone, User, X } from 'lucide-react';
import { api, setMemorySessionToken } from '../lib/api';
import type { UserProfile } from '../lib/types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<UserProfile | null>(null);

  if (!open) return null;

  const handleClose = () => {
    setError(null);
    if (registeredUser) {
      setFullName('');
      setEmail('');
      setPhone('');
      setRegisteredUser(null);
    }
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.register(fullName.trim(), email.trim(), phone.trim());
      setMemorySessionToken(res.token);
      setRegisteredUser(res.user);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/12 bg-[#12121C] p-6 sm:p-7">
        {registeredUser ? (
          <div className="py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22C55E]/35 bg-[#22C55E]/15">
              <CheckCircle2 className="h-7 w-7 text-[#22C55E]" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-semibold tracking-wide text-[#22C55E] uppercase">
              Registration Complete
            </p>
            <h2
              id="register-modal-title"
              className="mt-1 font-display text-3xl font-bold text-white"
            >
              Done!
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Welcome to FINDORA,{' '}
              <span className="font-semibold text-white">{registeredUser.fullName}</span>.
            </p>

            <div className="mt-5 space-y-2 rounded-xl border border-white/[0.08] bg-[#09090F] p-4 text-left text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#71717A]">Name</span>
                <span className="font-medium text-white">{registeredUser.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#71717A]">Email</span>
                <span className="truncate font-medium text-[#E4E4E7]">{registeredUser.email}</span>
              </div>
              {registeredUser.phone && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#71717A]">Phone</span>
                  <span className="font-mono font-medium text-[#E4E4E7] tabular-nums">
                    {registeredUser.phone}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-[#22C55E] text-sm font-semibold text-[#052E16] transition-colors hover:bg-[#4ADE80]"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#A78BFA]">FINDORA Registration</p>
                <h2
                  id="register-modal-title"
                  className="mt-1 font-display text-2xl font-bold text-white"
                >
                  Register
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Enter your name, email, and phone number to get started.
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close registration modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="register-name" className="block text-xs font-medium text-[#D4D4D8]">
                  Name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    id="register-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#09090F] pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="block text-xs font-medium text-[#D4D4D8]"
                >
                  Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    id="register-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#09090F] pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-phone"
                  className="block text-xs font-medium text-[#D4D4D8]"
                >
                  Phone Number
                </label>
                <div className="relative mt-1.5">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    id="register-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#09090F] pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] text-sm font-semibold text-white transition-colors hover:bg-[#7C3AED] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{loading ? 'Registering...' : 'Register'}</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
