// ARQUIVO: src/hooks/useColorMode.js
// ==========================================================
// theme="auto": descobre se o lugar onde o widget foi colocado é
// claro ou escuro, olhando a cor de fundo do primeiro ancestral que
// tem fundo. Sem fundo nenhum, segue a preferência do sistema.
// ==========================================================
import { useLayoutEffect, useState } from 'react';

function parseRgb(color) {
  const m = String(color).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, alpha = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
  return { r: Number(r), g: Number(g), b: Number(b), a: Number(alpha) };
}

function luminance({ r, g, b }) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function detect(node) {
  let el = node?.parentElement;
  while (el) {
    const rgb = parseRgb(getComputedStyle(el).backgroundColor);
    if (rgb && rgb.a > 0.5) return luminance(rgb) < 0.4 ? 'dark' : 'light';
    el = el.parentElement;
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}

/**
 * @param {React.RefObject<HTMLElement>} ref
 * @param {'dark'|'light'|'auto'} theme
 * @returns {'dark'|'light'}
 */
export function useColorMode(ref, theme) {
  const [auto, setAuto] = useState('light');

  useLayoutEffect(() => {
    if (theme !== 'auto') return undefined;
    setAuto(detect(ref.current));
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onChange = () => setAuto(detect(ref.current));
    mq?.addEventListener?.('change', onChange);
    return () => mq?.removeEventListener?.('change', onChange);
  }, [theme, ref]);

  return theme === 'auto' ? auto : theme === 'light' ? 'light' : 'dark';
}
