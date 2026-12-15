import { useStore } from '@nanostores/react';
import { $locale } from '@/stores/preferences';
import { translate, type MessageKey } from './dictionary';

export function useT() {
  const locale = useStore($locale);
  return { locale, t: (key: MessageKey) => translate(locale, key) };
}
