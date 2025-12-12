import { useState, useEffect } from 'react';
import { ThemeType } from '@/lib/types';

/**
 * Hook to detect the current theme from the document root
 * Returns the current theme and whether it's a dark variant
 */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeType>('light');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const getCurrentTheme = (): ThemeType => {
      const root = document.documentElement;
      if (root.classList.contains('dark')) return 'dark';
      if (root.classList.contains('theme-solar-flare')) return 'solar-flare';
      if (root.classList.contains('theme-ocean-deep')) return 'ocean-deep';
      if (root.classList.contains('theme-high-contrast')) return 'high-contrast';
      return 'light';
    };

    const updateTheme = () => {
      const currentTheme = getCurrentTheme();
      setTheme(currentTheme);
      // Dark variants: dark, solar-flare, ocean-deep
      setIsDark(['dark', 'solar-flare', 'ocean-deep'].includes(currentTheme));
    };

    // Initial check
    updateTheme();

    // Observe changes to the root element's class
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  return { theme, isDark };
}

