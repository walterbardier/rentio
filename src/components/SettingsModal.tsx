// src/components/SettingsModal.tsx
import React, { useEffect } from 'react';
import { X, Sun, Moon, ShieldCheck, LogOut, Palette } from 'lucide-react';
import type { UserProfile } from '../types/rentio';
import type { AccentTheme } from '../hooks/useAccentTheme';

export const SETTINGS_MODAL_EVENT = 'rentio:settings-modal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  isDark: boolean;
  onToggleTheme: () => void;
  accent?: AccentTheme;
  onChangeAccent?: (accent: AccentTheme) => void;
  onToggleSellerMode: (enabled: boolean) => void | Promise<void>;
  onLogout: () => void;
}

const ACCENT_CHOICES: ReadonlyArray<{
  id: AccentTheme;
  label: string;
  swatchClass: string;
}> = [
  { id: 'blue', label: 'Azul', swatchClass: 'bg-blue-600 dark:bg-sky-400' },
  {
    id: 'emerald',
    label: 'Esmeralda',
    swatchClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
  {
    id: 'violet',
    label: 'Violeta',
    swatchClass: 'bg-violet-600 dark:bg-violet-400',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  user,
  isDark,
  onToggleTheme,
  accent = 'blue',
  onChangeAccent,
  onToggleSellerMode,
  onLogout,
}) => {
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent(SETTINGS_MODAL_EVENT, { detail: { open: true } })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent(SETTINGS_MODAL_EVENT, { detail: { open: false } })
      );
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configuración"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/45 backdrop-blur-md animate-rentio-view"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-rentio-popover w-full max-w-md rounded-[30px] border border-white/60 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
              Preferencias
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Configuración
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Apariencia: Modo claro/oscuro */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-accent-soft text-accent">
              {isDark ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Apariencia
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isDark ? 'Modo oscuro activado' : 'Modo claro activado'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-accent text-accent-ink hover:bg-accent-hover active:scale-95 transition-all cursor-pointer"
          >
            Cambiar
          </button>
        </div>

        {/* Color de acento */}
        {onChangeAccent && (
          <div className="p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-800/50 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-accent-soft text-accent">
                <Palette className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Color de tema
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Personalizá el acento de toda la interfaz
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ACCENT_CHOICES.map((choice) => {
                const active = accent === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => onChangeAccent(choice.id)}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold border transition-all active:scale-95 cursor-pointer ${
                      active
                        ? 'border-accent bg-accent-soft text-accent shadow-2xs'
                        : 'border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full ${choice.swatchClass}`}
                    />
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Modo Vendedor */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-accent-soft text-accent">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Modo Vendedor
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Publicá propiedades y gestioná interesados
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={user.isSellerMode}
            onClick={() => void onToggleSellerMode(!user.isSellerMode)}
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 cursor-pointer ${
              user.isSellerMode
                ? 'bg-accent'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 mt-0.5 ${
                user.isSellerMode ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Cerrar sesión */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-rose-200/80 dark:border-rose-500/20 bg-rose-50/80 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100/80 dark:hover:bg-rose-950/50 active:scale-[0.99] transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Cerrar sesión
        </button>
      </div>
    </div>
  );
};