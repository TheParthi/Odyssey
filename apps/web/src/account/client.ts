import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  initializeAuth,
  onIdTokenChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type Auth,
  type User,
} from 'firebase/auth';
import { HAS_SERVER } from './apiBase.js';
import { ACCOUNTS } from './config.js';
import { codeOf } from './errors.js';
import type { EmailLink } from './link.js';
import { publishSession, type AccountUser } from './session.js';

/**
 * The only file that touches Firebase. It is its own download, fetched when somebody opens the
 * account page or is already signed in on this browser.
 *
 * Identity only. Nothing about learning is read here, and nothing but what the person types into
 * the account forms is sent.
 */
let auth: Auth | null = null;

function theAuth(): Auth {
  if (auth !== null) return auth;
  if (ACCOUNTS.kind !== 'on') throw new Error('Accounts are not configured.');
  const { emulator, database, ...options } = ACCOUNTS.config;
  auth = initializeAuth(initializeApp(options), {
    // localStorage rather than IndexedDB, so that session.ts can tell "nobody is signed in"
    // without this file being downloaded at all.
    persistence: browserLocalPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  if (emulator !== null) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  return auth;
}

function describe(user: User): AccountUser {
  return {
    uid: user.uid,
    email: user.email ?? '',
    name: user.displayName ?? '',
    photo: user.photoURL,
    verified: user.emailVerified,
    providers: user.providerData.map((p) => p.providerId),
    created: user.metadata.creationTime ?? null,
    lastSignIn: user.metadata.lastSignInTime ?? null,
  };
}

function publish(user: User | null): void {
  if (user === null) {
    publishSession({ kind: 'out' });
    return;
  }
  if (theAuth().currentUser?.uid === user.uid) publishSession({ kind: 'in', user: describe(user) });
}

let started: Promise<void> | null = null;

/** Resolves when the stored session, if any, has been read and published. */
export function start(): Promise<void> {
  started ??= new Promise<void>((resolve) => {
    onIdTokenChanged(theAuth(), (user) => {
      publish(user);
      resolve();
    });
  });
  return started;
}

function me(): User {
  const user = theAuth().currentUser;
  if (user === null) throw Object.assign(new Error('Signed out.'), { code: 'auth/user-token-expired' });
  return user;
}

/** Proof of who is signed in, for the admin page's own server and for a person's own shared summary. */
export async function token(fresh = false, uid?: string): Promise<string> {
  const user = me();
  if (uid !== undefined && user.uid !== uid) throw Object.assign(new Error('Somebody else is signed in now.'), { code: 'auth/user-mismatch' });
  return user.getIdToken(fresh);
}

/** Where the links in Firebase's emails come back to. The address must be an authorised domain. */
const backHere = () => ({ url: `${location.origin}${location.pathname}#/` });

/**
 * The account exists as soon as the first call succeeds, so a later failure must not read as a
 * failed registration: the answer says whether the confirmation email went out.
 */
export async function register(name: string, email: string, password: string, onMade: (uid: string) => void): Promise<{ readonly mailed: boolean }> {
  const { user } = await createUserWithEmailAndPassword(theAuth(), email, password);
  onMade(user.uid);
  if (name !== '') await updateProfile(user, { displayName: name }).catch(() => undefined);
  publish(user);
  try {
    await sendEmailVerification(user, backHere());
    return { mailed: true };
  } catch {
    return { mailed: false };
  }
}

export async function signIn(email: string, password: string): Promise<AccountUser> {
  const { user } = await signInWithEmailAndPassword(theAuth(), email, password);
  return describe(user);
}

export async function signInWithGoogle(): Promise<AccountUser> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return describe((await signInWithPopup(theAuth(), provider)).user);
}

/** Says nothing about whether the address has an account: telling strangers that is a leak. */
export async function sendReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(theAuth(), email, backHere());
  } catch (err) {
    if (codeOf(err) !== 'auth/user-not-found') throw err;
  }
}

export async function sendConfirmation(): Promise<void> {
  await sendEmailVerification(me(), backHere());
}

/** Ask Firebase again whether the address is confirmed. Returns the answer. */
export async function checkConfirmed(): Promise<boolean> {
  const user = me();
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
  publish(user);
  return user.emailVerified;
}

export async function rename(name: string): Promise<void> {
  const user = me();
  await updateProfile(user, { displayName: name });
  publish(user);
}

export async function changePassword(currentPassword: string, next: string): Promise<void> {
  const user = me();
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', currentPassword));
  await updatePassword(user, next);
}

/** Nothing changes until the link sent to the new address is opened. */
export async function changeEmail(currentPassword: string, next: string): Promise<void> {
  const user = me();
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', currentPassword));
  await verifyBeforeUpdateEmail(user, next, backHere());
}

/** Do what an emailed link asks, and answer with the address it was about. A password reset is only checked: it still needs the password. */
export async function openLink({ mode, code }: EmailLink): Promise<string> {
  if (mode === 'resetPassword') return verifyPasswordResetCode(theAuth(), code);
  const { data } = await checkActionCode(theAuth(), code);
  await applyActionCode(theAuth(), code);
  const user = theAuth().currentUser;
  if (user !== null) {
    // Changing the address ends every session; confirming it does not.
    await checkConfirmed().catch(() => (mode === 'verifyEmail' ? undefined : firebaseSignOut(theAuth())));
  }
  return data.email ?? '';
}

export async function finishReset(code: string, next: string): Promise<void> {
  await confirmPasswordReset(theAuth(), code, next);
  // A reset ends every session, so one still open here is over too.
  await firebaseSignOut(theAuth());
}

/** Signing out ends on the front page, whatever page it was pressed on (owner, 2026-12-16). */
export async function signOut(): Promise<void> {
  if (!HAS_SERVER) {
    location.hash = '#/';
    return firebaseSignOut(theAuth());
  }
  const from = location.hash;
  const { leave, stay } = await import('./cloud.js');
  await leave();
  // Saving the last work can take a moment. Somebody who has opened another page since stays on it.
  if (location.hash === from) location.hash = '#/';
  await firebaseSignOut(theAuth()).catch((err: unknown) => {
    stay();
    throw err;
  });
}
