/**
 * VISÃO - Sistema de Vigilância Inteligente
 * ThemeProvider - Sistema completo de temas
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
} from 'react';

// ============================================
// TIPOS
// ============================================

export type ThemeMode = 'dark' | 'light' | 'system';
export type ThemeVariant = 'default' | 'soc' | 'midnight' | 'contrast' | 'industrial';

interface ThemeState {
  mode: ThemeMode;
  variant: ThemeVariant;
}

interface ThemeContextType extends ThemeState {
  setMode: (mode: ThemeMode) => void;
  setVariant: (variant: ThemeVariant) => void;
  /** Modo daltônico: troca a escala de severidade por uma paleta legível a deuteranopia/protanopia. */
  colorBlindMode: boolean;
  setColorBlindMode: (enabled: boolean) => void;
  toggleMode: () => void;
  isDark: boolean;
  // Aliases para compatibilidade
  theme: ThemeMode;
  resolvedTheme: 'dark' | 'light';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeMode;
  defaultVariant?: ThemeVariant;
  defaultColorBlindMode?: boolean;
  storageKey?: string;
}

// ============================================
// CONSTANTES
// ============================================

const STORAGE_KEY = 'visao-theme';

/** Estado gravado no localStorage: o tema + preferências de acessibilidade. */
interface StoredThemeState extends ThemeState {
  colorBlindMode?: boolean;
}

// ============================================
// CONTEXTO
// ============================================

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** Chave de estado lida pelo script inline de `index.html` (evita flash de paleta errada). */
export const THEME_STORAGE_KEY = STORAGE_KEY;

// ============================================
// HELPERS
// ============================================

/** Retorna só o que está de fato gravado — chave ausente fica `undefined`, nunca um default. */
function getStoredTheme(): Partial<StoredThemeState> {
  if (typeof window === 'undefined') return {};

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }
  return {};
}

function getSystemDarkPreference(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getSystemContrastPreference(): boolean {
  if (typeof window === 'undefined') return false;
  // E073: 'more' e o valor padrao aceito; 'high' nao casa em navegador nenhum.
  return window.matchMedia('(prefers-contrast: more)').matches;
}

// ============================================
// PROVIDER
// ============================================

export const ThemeProvider = React.forwardRef<HTMLDivElement, ThemeProviderProps>(
  function ThemeProvider(
    {
      children,
      defaultTheme = 'dark',
      defaultVariant = 'default',
      defaultColorBlindMode = false,
      storageKey = STORAGE_KEY,
    },
    _ref
  ) {
    const [state, setState] = useState<ThemeState>(() => {
      const stored = getStoredTheme();
      return {
        mode: stored.mode || defaultTheme,
        variant:
          stored.variant ||
          (defaultVariant === 'default' && getSystemContrastPreference()
            ? 'contrast'
            : defaultVariant),
      };
    });

    const [colorBlindMode, setColorBlindMode] = useState<boolean>(() => {
      const stored = getStoredTheme();
      return stored.colorBlindMode ?? defaultColorBlindMode;
    });

    const [isDark, setIsDark] = useState(() => {
      const stored = getStoredTheme();
      return stored.mode === 'dark' || (stored.mode === 'system' && getSystemDarkPreference());
    });

    // Apply theme classes to document
    useEffect(() => {
      const root = document.documentElement;

      // Add transition class
      root.classList.add('theme-transition');

      // Determine if dark mode
      const shouldBeDark =
        state.mode === 'dark' || (state.mode === 'system' && getSystemDarkPreference());
      setIsDark(shouldBeDark);

      // Remove all theme classes
      root.classList.remove(
        'light',
        'dark',
        'theme-soc',
        'theme-midnight',
        'theme-contrast',
        'theme-industrial'
      );

      // Apply dark/light class
      root.classList.add(shouldBeDark ? 'dark' : 'light');

      // Apply variant class if not default
      if (state.variant !== 'default') {
        root.classList.add(`theme-${state.variant}`);
      }

      // Modo daltônico sobrepõe a escala de severidade de qualquer variante
      root.classList.toggle('colorblind', colorBlindMode);

      // Update meta theme-color
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        // eslint-disable-next-line visao/no-hardcoded-colors -- meta theme-color exige hex literal por especificação HTML
        metaThemeColor.setAttribute('content', shouldBeDark ? '#0f172a' : '#ffffff');
      }

      // Remove transition class after animation
      const timeout = setTimeout(() => {
        root.classList.remove('theme-transition');
      }, 300);

      return () => clearTimeout(timeout);
    }, [state.mode, state.variant, colorBlindMode]);

    // Listen for system preference changes
    useEffect(() => {
      if (state.mode !== 'system') return;

      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e: MediaQueryListEvent) => {
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(e.matches ? 'dark' : 'light');
        setIsDark(e.matches);
      };

      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }, [state.mode]);

    // Persist theme changes
    useEffect(() => {
      localStorage.setItem(storageKey, JSON.stringify({ ...state, colorBlindMode }));
    }, [state, colorBlindMode, storageKey]);

    const setMode = useCallback((mode: ThemeMode) => {
      setState((prev) => ({ ...prev, mode }));
    }, []);

    const setVariant = useCallback((variant: ThemeVariant) => {
      setState((prev) => ({ ...prev, variant }));
    }, []);

    const toggleMode = useCallback(() => {
      setState((prev) => ({
        ...prev,
        mode:
          prev.mode === 'dark' || (prev.mode === 'system' && getSystemDarkPreference())
            ? 'light'
            : 'dark',
      }));
    }, []);

    const resolvedTheme = isDark ? 'dark' : 'light';

    const value: ThemeContextType = {
      ...state,
      setMode,
      setVariant,
      colorBlindMode,
      setColorBlindMode,
      toggleMode,
      isDark,
      // Aliases para compatibilidade
      theme: state.mode,
      resolvedTheme,
      setTheme: setMode,
      toggleTheme: toggleMode,
    };

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
  }
);

// ============================================
// HOOK
// ============================================

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
}

// ============================================
// EXPORTS
// ============================================

export type { ThemeState, ThemeContextType };
