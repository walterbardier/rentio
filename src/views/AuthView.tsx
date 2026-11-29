// src/views/AuthView.tsx
import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export interface AuthSessionUser {
  id: string;
  email: string;
  name?: string;
}

interface AuthViewProps {
  onAuthenticated: (authUser: AuthSessionUser) => void | Promise<void>;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const ensureProfileRow = async (
    userId: string,
    userEmail: string,
    displayName: string
  ) => {
    const { error: profileError } = await supabase.from('profiles').upsert(
      {
        id: userId,
        email: userEmail,
        name: displayName,
        avatar: '',
        phone: '',
        neighborhood: 'Pocitos',
        bio: '',
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );

    if (profileError) {
      console.warn('No se pudo crear la fila inicial en profiles:', profileError.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const cleanEmail = email.trim();

      if (mode === 'register') {
        const cleanUser = username.trim() || cleanEmail.split('@')[0];
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              username: cleanUser,
              full_name: cleanUser,
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.user && data.session) {
          await ensureProfileRow(data.user.id, cleanEmail, cleanUser);
          await onAuthenticated({
            id: data.user.id,
            email: data.user.email ?? cleanEmail,
            name: cleanUser,
          });
        } else if (data.user) {
          await ensureProfileRow(data.user.id, cleanEmail, cleanUser);
          setInfoMessage(
            'Cuenta creada. Confirmá tu correo y luego iniciá sesión.'
          );
          setMode('login');
        }
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
        if (signInError) throw signInError;

        if (data.user) {
          const fallbackName =
            (data.user.user_metadata?.username as string | undefined) ||
            (data.user.user_metadata?.full_name as string | undefined) ||
            cleanEmail.split('@')[0];

          await ensureProfileRow(
            data.user.id,
            data.user.email ?? cleanEmail,
            fallbackName
          );

          await onAuthenticated({
            id: data.user.id,
            email: data.user.email ?? cleanEmail,
            name: fallbackName,
          });
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error de autenticación en Supabase.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white overflow-hidden transition-colors duration-300">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-96 opacity-70 blur-3xl transition-colors duration-500"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, var(--accent-soft), transparent 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-[32px] border border-white/70 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 backdrop-blur-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgb(15,23,42,0.08)] dark:shadow-[0_24px_60px_rgb(0,0,0,0.45)] space-y-6 animate-rentio-card">
        <div className="space-y-1.5 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-[11px] font-semibold uppercase tracking-[0.12em]">
            <Sparkles className="w-3.5 h-3.5" /> Montevideo · Rentio
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Ingresá con tu correo y contraseña'
              : 'Solo necesitás tu usuario y correo para empezar'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setInfoMessage(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Registrarme
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Usuario
              </span>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Tu usuario"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Correo electrónico
            </span>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Contraseña
            </span>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
            </div>
          </label>

          {infoMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-xl">
              {infoMessage}
            </p>
          )}

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-sm font-semibold shadow-sm active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Procesando...'
              : mode === 'login'
                ? 'Entrar'
                : 'Registrarme'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};