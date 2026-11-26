'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { FONT_SCALES, type FontScale } from '@/src/lib/constants';

const HC_KEY = 'accessibility_high_contrast';
const FS_KEY = 'accessibility_font_size';

function subscribeRootClass(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

function getHighContrast() {
  return document.documentElement.classList.contains('high-contrast');
}

function getServerHighContrast() {
  return false;
}

function getFontScale(): FontScale {
  return (
    FONT_SCALES.find((scale) => document.documentElement.classList.contains(scale)) ??
    'scale-100'
  );
}

function getServerFontScale(): FontScale {
  return 'scale-100';
}

export function useAccessibility() {
  useEffect(() => {
    const root = document.documentElement;

    if (localStorage.getItem(HC_KEY) === 'true') {
      root.classList.add('high-contrast');
    }

    const savedScale = localStorage.getItem(FS_KEY);
    if (savedScale && (FONT_SCALES as readonly string[]).includes(savedScale)) {
      FONT_SCALES.forEach((scale) => {
        if (scale !== savedScale) root.classList.remove(scale);
      });
      root.classList.add(savedScale);
    }
  }, []);

  const isHighContrast = useSyncExternalStore(
    subscribeRootClass,
    getHighContrast,
    getServerHighContrast,
  );
  const currentScale = useSyncExternalStore(
    subscribeRootClass,
    getFontScale,
    getServerFontScale,
  );

  const toggleHighContrast = useCallback(() => {
    const root = document.documentElement;
    const next = !root.classList.contains('high-contrast');
    root.classList.toggle('high-contrast', next);
    localStorage.setItem(HC_KEY, String(next));
  }, []);

  const setScale = useCallback((scale: FontScale) => {
    const root = document.documentElement;
    FONT_SCALES.forEach((item) => {
      if (item !== scale) root.classList.remove(item);
    });
    root.classList.add(scale);
    localStorage.setItem(FS_KEY, scale);
  }, []);

  const increaseFontSize = useCallback(() => {
    const idx = FONT_SCALES.indexOf(currentScale);
    if (idx < FONT_SCALES.length - 1) {
      setScale(FONT_SCALES[idx + 1]);
    }
  }, [currentScale, setScale]);

  const decreaseFontSize = useCallback(() => {
    const idx = FONT_SCALES.indexOf(currentScale);
    if (idx > 0) {
      setScale(FONT_SCALES[idx - 1]);
    }
  }, [currentScale, setScale]);

  const currentScaleIndex = FONT_SCALES.indexOf(currentScale);

  return {
    isHighContrast,
    toggleHighContrast,
    currentScale,
    setScale,
    increaseFontSize,
    decreaseFontSize,
    canIncreaseFont: currentScaleIndex < FONT_SCALES.length - 1,
    canDecreaseFont: currentScaleIndex > 0,
  };
}
