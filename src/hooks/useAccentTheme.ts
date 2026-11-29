// src/hooks/useAccentTheme.ts
import { useEffect, useState } from 'react';

export type AccentTheme = 'blue' | 'emerald' | 'violet';

const STORAGE_KEY = 'rentio-accent-theme';

export function useAccentTheme(defaultAccent: AccentTheme = 'blue') {
  const [accent, setAccent] = useState<AccentTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as AccentTheme | null;
    return saved ?? defaultAccent;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (accent === 'blue') {
      delete root.dataset.accent;
    } else {
      root.dataset.accent = accent;
    }
    localStorage.setItem(STORAGE_KEY, accent);
  }, [accent]);

  return { accent, setAccent };
}