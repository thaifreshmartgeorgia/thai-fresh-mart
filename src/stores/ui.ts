import { atom } from 'nanostores';

export const $cartOpen = atom(false);
/** Key of the product whose description dialog is open. */
export const $descriptionKey = atom<string | null>(null);

export const openCart = () => $cartOpen.set(true);
export const closeCart = () => $cartOpen.set(false);
