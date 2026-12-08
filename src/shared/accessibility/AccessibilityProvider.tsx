import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { palette, themes } from '../ui/appearance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ACCESSIBILITY_KEY, defaultAccessibility, parseAccessibility, type AccessibilitySettings } from './accessibility';

const Context = createContext({
  settings: defaultAccessibility, ready: false, error: '',
  update: (_patch: Partial<AccessibilitySettings>) => {}, reset: () => {},
});
export const useAccessibility = () => useContext(Context);
export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState(defaultAccessibility);
  const current = useRef(settings);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(ACCESSIBILITY_KEY);
        if (active) { current.current = parseAccessibility(raw); setSettings(current.current); }
      } catch {
        if (active) setError('Lecture des préférences impossible. Vos changements pourront être enregistrés à nouveau.');
      } finally { if (active) setReady(true); }
    })();
    return () => { active = false; };
  }, []);
  function update(patch: Partial<AccessibilitySettings>) {
    if (!ready) return;
    const next = parseAccessibility(JSON.stringify({ ...current.current, ...patch }));
    current.current = next; setSettings(next); setError('');
    queue.current = queue.current.catch(() => {}).then(async () => {
      try { await AsyncStorage.setItem(ACCESSIBILITY_KEY, JSON.stringify(next)); setError(''); }
      catch { setError('Préférences appliquées, mais non enregistrées. Réessayez votre réglage.'); }
    });
  }
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const sheet = document.createElement('style');
    const highlight = settings.highContrast ? '#000000' : (themes[settings.theme] ?? palette).olive;
    const light = settings.highContrast || settings.theme === 'day';
    sheet.textContent = `
      :root { color-scheme: ${light ? 'light' : 'dark'}; }
      /* Controls without their own radius get soft corners, so hover and focus rings are rounded too. */
      :where(button, a, [role="button"], [role="link"], [role="tab"], [role="checkbox"]) { border-radius: 10px; }
      @media (hover: hover) and (pointer: fine) {
        :is(button, a, [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"]):not([aria-disabled="true"]):not(:disabled):not([data-hover="lift"]):hover {
          cursor: pointer;
          outline: ${settings.highContrast ? `2px solid ${highlight}` : `1px solid ${highlight}80`};
          outline-offset: 3px;
          box-shadow: ${settings.highContrast ? 'inset 0 0 0 9999px rgba(0, 0, 0, 0.08)' : `0 0 0 4px ${highlight}14, 0 0 22px ${highlight}1F, inset 0 0 0 9999px ${highlight}0D`};
        }
        :is(input, textarea):not([aria-disabled="true"]):not(:disabled):not([readonly]):hover {
          outline: ${settings.highContrast ? `2px solid ${highlight}` : `1px solid ${highlight}99`};
          outline-offset: 2px;
        }
      }
      :focus-visible { outline: 2px solid ${highlight} !important; outline-offset: 3px; box-shadow: 0 0 0 6px ${settings.highContrast ? 'transparent' : `${highlight}26`}; }
      ${settings.reduceMotion ? '*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }' : ''}`;
    document.head.appendChild(sheet);
    return () => sheet.remove();
  }, [settings.highContrast, settings.reduceMotion, settings.theme]);
  return <Context.Provider value={{ settings, ready, error, update, reset: () => update(defaultAccessibility) }}>{children}</Context.Provider>;
}
