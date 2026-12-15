const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a site-relative path with the deploy base (/thai-fresh-mart). */
export const withBase = (path: string) => `${BASE}/${path.replace(/^\//, '')}`;
