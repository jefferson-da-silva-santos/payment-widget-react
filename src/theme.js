// ARQUIVO: src/theme.js
// ==========================================================
// Fábrica de tema do MUI. Cria um tema ISOLADO (não usamos
// <CssBaseline>, de propósito - isso resetaria estilos globais de
// html/body do app hospedeiro, o que uma biblioteca embutida nunca
// deve fazer).
//
// Desde a 2.1 o tema nasce da "aparência" (appearance): um punhado de
// cores e medidas que o sistema hospedeiro passa para o widget ficar
// com a cara dele. Tudo que não for passado sai de um padrão neutro
// para claro ou escuro.
// ==========================================================
import { createTheme } from '@mui/material/styles';

const BASE = {
  dark: {
    primary: '#6d5ef8',
    background: 'transparent',
    surface: 'rgba(255, 255, 255, 0.06)',
    text: '#f2f3f7',
    mutedText: '#9aa1b5',
    border: 'rgba(255, 255, 255, 0.10)',
    danger: '#f2545b',
    success: '#22c58b',
    warning: '#f5a623',
  },
  light: {
    primary: '#6d5ef8',
    background: 'transparent',
    surface: 'rgba(17, 20, 32, 0.045)',
    text: '#14161c',
    mutedText: '#5d6273',
    border: 'rgba(17, 20, 32, 0.10)',
    danger: '#d13438',
    success: '#0f9d58',
    warning: '#b6790a',
  },
};

/**
 * Junta a aparência pedida com o padrão do modo (claro/escuro).
 * @param {'dark'|'light'} mode
 * @param {object} [appearance]
 * @param {string} [accentColor] - atalho antigo para appearance.primary
 */
export function resolveAppearance(mode = 'dark', appearance = {}, accentColor) {
  const base = BASE[mode === 'light' ? 'light' : 'dark'];
  return {
    ...base,
    radius: 12,
    fontFamily: 'inherit',
    ...Object.fromEntries(Object.entries(appearance || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')),
    primary: appearance?.primary || accentColor || base.primary,
  };
}

/** Variáveis CSS que o arquivo de estilos usa (prefixo --pw-). */
export function appearanceToCssVars(a) {
  return {
    '--pw-accent': a.primary,
    '--pw-bg': a.background,
    '--pw-surface': a.surface,
    '--pw-text': a.text,
    '--pw-muted': a.mutedText,
    '--pw-border': a.border,
    '--pw-danger': a.danger,
    '--pw-success': a.success,
    '--pw-warning': a.warning,
    '--pw-radius': `${a.radius}px`,
    '--pw-font': a.fontFamily,
  };
}

/**
 * @param {'dark'|'light'} [mode='dark']
 * @param {string} [accentColor]
 * @param {object} [appearance]
 */
export function createWidgetTheme(mode = 'dark', accentColor, appearance) {
  const isDark = mode !== 'light';
  const a = resolveAppearance(mode, appearance, accentColor);
  const radius = Number(a.radius) || 0;
  const fontFamily = a.fontFamily === 'inherit' ? 'inherit' : a.fontFamily;

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: { main: a.primary },
      success: { main: a.success },
      error: { main: a.danger },
      warning: { main: a.warning },
      background: {
        default: a.background,
        paper: isDark ? '#1c202c' : '#ffffff',
      },
      text: { primary: a.text, secondary: a.mutedText },
      divider: a.border,
    },
    shape: { borderRadius: radius },
    typography: {
      fontFamily,
      h5: { fontWeight: 800, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 700, letterSpacing: '-0.01em' },
      button: { textTransform: 'none', fontWeight: 650, fontFamily },
    },
    components: {
      MuiTextField: { defaultProps: { variant: 'filled', size: 'small', fullWidth: true, InputProps: { disableUnderline: true } } },
      MuiFilledInput: { defaultProps: { disableUnderline: true } },
      MuiFormControl: { defaultProps: { variant: 'filled' } },
      MuiSelect: { defaultProps: { variant: 'filled', disableUnderline: true } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: radius, fontWeight: 650, boxShadow: 'none' } },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiAlert: {
        styleOverrides: { root: { borderRadius: radius } },
      },
    },
  });
}
