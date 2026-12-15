import type { MessageKey } from '@/i18n/dictionary';

/** THAI MARKET departments. Shown in the market hero and the market section until real photos exist. */
export const MARKET_CATEGORIES: { icon: string; k: MessageKey }[] = [
  { icon: '🍬', k: 'marketSweets' },
  { icon: '🥔', k: 'marketChips' },
  { icon: '🥢', k: 'marketSauces' },
  { icon: '🥤', k: 'marketDrinks' },
  { icon: '📦', k: 'marketOther' },
];
