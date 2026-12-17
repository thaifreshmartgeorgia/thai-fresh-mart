export const SITE = {
  name: 'THAI FRESH MART',
  /** Google Apps Script web app: GET = product catalogue, POST = order request. */
  backendUrl:
    'https://script.google.com/macros/s/AKfycbwW-fpZksfTJi7XUNVYrDkQ-gEEhI_vBIVtE11UJUR8iwViNM6Lco_fUFY3qAhReVrdiQ/exec',
  /** OAuth client used by the admin sign-in. Public by design; access is checked by the backend. */
  googleClientId: '509706176623-7rnv6ndp8bjcgql4pfekj5qrc2ebqm9d.apps.googleusercontent.com',
  catalogTimeoutMs: 9000,
} as const;
