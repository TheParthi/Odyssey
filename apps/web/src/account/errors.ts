/** Firebase's error codes, in plain words that say what to do next. */
export function codeOf(err: unknown): string {
  const code = typeof err === 'object' && err !== null ? (err as { code?: unknown }).code : undefined;
  return typeof code === 'string' ? code : '';
}

/** Below this the form says so without asking the server. Firebase's own floor is 6. */
export const PASSWORD_MIN = 8;

const NO_MATCH = 'That email and password do not match an account. Check both, or reset your password.';
const ENDED = 'Your session has ended. Sign in again.';
const CLOSED = 'The Google window closed before you finished. Try again when you are ready.';
const NOT_LISTED = 'This web address is not on the site’s list of allowed addresses yet.';

const OLD_LINK = 'It has been used already, or it is too old. If you opened it before, what it was for is done. If not, ask for a new one.';

const WORDS: Readonly<Record<string, string>> = {
  'auth/invalid-credential': NO_MATCH,
  'auth/wrong-password': NO_MATCH,
  'auth/user-not-found': NO_MATCH,
  'auth/invalid-login-credentials': NO_MATCH,
  'auth/email-already-in-use': 'This email already has an account. Sign in instead, or reset the password.',
  'auth/invalid-email': 'That does not look like an email address. Check it and try again.',
  'auth/missing-email': 'Enter your email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/weak-password': 'That password is too easy to guess. Choose a longer one.',
  'auth/password-does-not-meet-requirements':
    'That password does not meet this site’s rules. Choose a longer one that mixes letters, numbers and symbols.',
  'auth/user-disabled': 'This account has been disabled. Contact the person who runs this site.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/quota-exceeded': 'The limit for today has been reached. Try again tomorrow.',
  'auth/network-request-failed': 'The sign-in service could not be reached. Check your connection and try again.',
  'auth/popup-blocked': 'The browser blocked the Google window. Allow pop-ups for this site, then try again.',
  'auth/popup-closed-by-user': CLOSED,
  'auth/cancelled-popup-request': CLOSED,
  'auth/account-exists-with-different-credential': 'This email already signs in another way. Use the way you used before.',
  'auth/user-token-expired': ENDED,
  'auth/invalid-user-token': ENDED,
  'auth/requires-recent-login': 'For this change, sign out and sign in again first.',
  'auth/operation-not-allowed': 'This way of signing in is not switched on for this site yet.',
  'auth/invalid-action-code': OLD_LINK,
  'auth/expired-action-code': OLD_LINK,
  'odyssey/not-kept': 'This browser is not letting Odyssey keep anything. Allow storage for this site, then try again.',
  'auth/unauthorized-domain': NOT_LISTED,
  'auth/unauthorized-continue-uri': NOT_LISTED,
};

export function explain(err: unknown): string {
  const code = codeOf(err);
  // A key that is wrong or restricted arrives as a longer code with the server's text in it.
  if (code.startsWith('auth/api-key-not-valid') || code === 'auth/invalid-api-key') {
    return 'Sign-in is not set up correctly on this site. The person who runs it needs to check the Firebase settings.';
  }
  return WORDS[code] ?? 'Something went wrong. Try again in a moment.';
}

/** The same failure while already signed in is about the current password, not about an email. */
export function explainPasswordChange(err: unknown): string {
  return WORDS[codeOf(err)] === NO_MATCH ? 'The current password is not right. Nothing was changed.' : explain(err);
}
