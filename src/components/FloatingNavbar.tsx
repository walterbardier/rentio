// src/components/FloatingNavbar.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Search, MapPin, MessageCircle, User } from 'lucide-react';
import type { NavTab } from '../types/rentio';
import { SETTINGS_MODAL_EVENT } from './SettingsModal';

interface FloatingNavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unreadMessages: number;
}

interface PointerAura {
  x: number;
  y: number;
  visible: boolean;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'search', label: 'Buscar', icon: Search },
  { id: 'map', label: 'Mapa', icon: MapPin },
  { id: 'messages', label: 'Chats', icon: MessageCircle },
  { id: 'profile', label: 'Perfil', icon: User },
];

const NAVBAR_VISIBILITY_EVENT = 'rentio-navbar-visibility';
const IOS_SLIDE_BOUNCE = 'cubic-bezier(0.34, 1.48, 0.64, 1)';
const IOS_SMOOTH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const FloatingNavbar: React.FC<FloatingNavbarProps> = ({
  activeTab,
  onSelectTab,
  unreadMessages,
}) => {
  const navRef = useRef<HTMLElement | null>(null);
  const [hiddenBySettings, setHiddenBySettings] = useState(false);
  const [hiddenByFilters, setHiddenByFilters] = useState(false);
  const [aura, setAura] = useState<PointerAura>({
    x: 0,
    y: 0,
    visible: false,
  });

  const hiddenByModal = hiddenBySettings || hiddenByFilters;

  useEffect(() => {
    const handleSettingsToggle = (event: Event) => {
      const custom = event as CustomEvent<{ open?: boolean }>;
      setHiddenBySettings(Boolean(custom.detail?.open));
    };

    const handleVisibilityToggle = (event: Event) => {
      const custom = event as CustomEvent<{ hidden?: boolean }>;
      setHiddenByFilters(Boolean(custom.detail?.hidden));
    };

    window.addEventListener(SETTINGS_MODAL_EVENT, handleSettingsToggle);
    window.addEventListener(NAVBAR_VISIBILITY_EVENT, handleVisibilityToggle);
    return () => {
      window.removeEventListener(SETTINGS_MODAL_EVENT, handleSettingsToggle);
      window.removeEventListener(NAVBAR_VISIBILITY_EVENT, handleVisibilityToggle);
    };
  }, []);

  useEffect(() => {
    if (hiddenByModal) {
      setAura((prev) => ({ ...prev, visible: false }));
    }
  }, [hiddenByModal]);

  const activeIndex = useMemo(() => {
    const idx = NAV_ITEMS.findIndex((item) => item.id === activeTab);
    return idx >= 0 ? idx : 0;
  }, [activeTab]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (hiddenByModal || e.pointerType !== 'mouse' || !navRef.current) return;
      const rect = navRef.current.getBoundingClientRect();
      setAura({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        visible: true,
      });
    },
    [hiddenByModal]
  );

  const handlePointerLeave = useCallback(() => {
    setAura((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Navegación principal"
      aria-hidden={hiddenByModal}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`fixed bottom-4 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[86%] max-w-[340px] md:max-w-[430px] overflow-hidden rounded-full border border-white/75 dark:border-white/12 bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl shadow-[0_14px_38px_rgb(15,23,42,0.12),inset_0_1px_0_rgb(255,255,255,0.75)] dark:shadow-[0_18px_44px_rgb(0,0,0,0.5),inset_0_1px_0_rgb(255,255,255,0.08)] p-1.5 md:p-2 transition-[opacity,transform,background-color,border-color] duration-300 ${
        hiddenByModal
          ? 'opacity-0 translate-y-3 scale-[0.97] pointer-events-none'
          : 'opacity-100 translate-y-0 scale-100'
      }`}
      style={{ transitionTimingFunction: IOS_SMOOTH_EASE }}
    >
      {/* Reflejo superior sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/90 dark:via-white/25 to-transparent"
      />

      {/* Aura de luz leve que sigue al cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: !hiddenByModal && aura.visible ? 1 : 0,
          background: `radial-gradient(130px circle at ${aura.x}px ${aura.y}px, var(--accent-soft), transparent 72%)`,
        }}
      />

      <div className="relative z-10 grid grid-cols-5 items-center gap-0.5 md:gap-1">
        {/* Pastilla activa deslizante con leve rebote y 20% blanco */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-full bg-white/20 will-change-transform"
          style={{
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            transition: `transform 420ms ${IOS_SLIDE_BOUNCE}`,
          }}
        />

        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              tabIndex={hiddenByModal ? -1 : 0}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`group/btn relative z-10 w-full h-11 md:h-12 flex items-center justify-center rounded-full select-none cursor-pointer active:scale-[0.9] transition-all duration-200 ${
                isActive
                  ? 'text-accent'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
              style={{ transitionTimingFunction: IOS_SMOOTH_EASE }}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 md:w-[22px] md:h-[22px] transition-transform duration-300 group-hover/btn:scale-110 ${
                    isActive ? 'scale-[1.06] stroke-[2.2]' : 'stroke-[1.85]'
                  }`}
                />
                {id === 'messages' && unreadMessages > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-accent-ink text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                    {unreadMessages}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};