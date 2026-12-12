'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const retryAfter = res.headers.get('Retry-After');
        const msg =
          payload?.error?.message ||
          'Authentication failed. Please check your credentials.';
        setErrorMsg(
          retryAfter ? `${msg} Retry after ~${Math.ceil(Number(retryAfter) / 60)} min.` : msg
        );
        return;
      }

      setPassword('');
      router.replace('/admin');
      router.refresh();
    } catch {
      setErrorMsg('Network error while contacting LookTop authentication service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <Link href="/" className="relative h-8 w-40 block">
            <Image
              src="/images/logo/looktop-header-dark.png"
              alt="LookTop"
              fill
              priority
              className="object-contain"
            />
          </Link>
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-looktop-orange/15 border border-looktop-orange/40 text-looktop-orange text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Control Access</span>
            </span>
            <h1 className="text-xl font-display font-bold text-white mt-3">
              LookTop Store Administration
            </h1>
            <p className="text-xs text-stone-400 mt-1">
              Sign in with your authorized LookTop staff credentials.
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#111114] border border-stone-800 rounded-2xl p-6 space-y-4 shadow-2xl"
        >
          {errorMsg && (
            <div
              role="alert"
              data-testid="admin-login-error"
              className="bg-red-950/50 border border-red-700/70 rounded-xl p-3 text-xs text-red-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-stone-300"
            >
              Staff Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@looktop.in"
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-stone-300"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-stone-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="admin-login-submit"
            className="w-full bg-looktop-orange hover:bg-looktop-orange-hover disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors min-h-[44px]"
          >
            {submitting ? 'Verifying Credentials...' : 'Sign In to Admin Panel'}
          </button>

          <div className="pt-2 border-t border-stone-800/80 text-[11px] text-stone-500 space-y-1">
            <p>
              Protected by HttpOnly signed sessions, CSRF validation, and attempt rate
              limiting. All sign-in activity is audited.
            </p>
          </div>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-looktop-orange transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to LookTop Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
