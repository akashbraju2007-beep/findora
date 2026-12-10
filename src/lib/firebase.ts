import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.addScope('openid');
googleAuthProvider.addScope('email');
googleAuthProvider.addScope('profile');

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const OAUTH_CLIENT_ID = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string; error_description?: string }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

let cachedDomainAuthorized: boolean | null = null;

function hostnameMatchesAuthorized(hostname: string, authorizedDomains: string[]): boolean {
  const normalized = hostname.toLowerCase();
  return authorizedDomains.some((domain) => {
    const d = domain.toLowerCase();
    return normalized === d || normalized.endsWith(`.${d}`);
  });
}

// Pre-check Firebase authorized domains once so clicks on non-listed domains stay synchronous
if (typeof window !== 'undefined' && firebaseConfig.apiKey) {
  fetch(
    `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
  )
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { authorizedDomains?: string[] } | null) => {
      if (data && Array.isArray(data.authorizedDomains)) {
        cachedDomainAuthorized = hostnameMatchesAuthorized(
          window.location.hostname,
          data.authorizedDomains,
        );
      }
    })
    .catch(() => {
      cachedDomainAuthorized = null;
    });
}

function requestGoogleGisAccessToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2 || !OAUTH_CLIENT_ID) {
      reject(new Error('auth/unauthorized-domain'));
      return;
    }

    const tokenClient = oauth2.initTokenClient({
      client_id: OAUTH_CLIENT_ID,
      scope: 'openid email profile',
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google sign-in was cancelled.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (err?.type === 'popup_closed' && cachedDomainAuthorized !== false) {
          reject(new Error('Google sign-in popup was closed before completing.'));
          return;
        }
        reject(new Error('auth/unauthorized-domain'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}

export type GoogleSignInResult =
  | { mode: 'firebase' }
  | { mode: 'oauth-token'; accessToken: string };

/**
 * Attempts Firebase popup sign-in when the current domain is authorized in Firebase Auth,
 * and seamlessly falls back to Google Identity Services (using the provisioned oAuthClientId)
 * + Firebase signInWithCredential / backend token verification when running on another domain.
 */
export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  if (cachedDomainAuthorized === false && window.google?.accounts?.oauth2 && OAUTH_CLIENT_ID) {
    const accessToken = await requestGoogleGisAccessToken();
    try {
      await signInWithCredential(auth, GoogleAuthProvider.credential(null, accessToken));
      return { mode: 'firebase' };
    } catch {
      return { mode: 'oauth-token', accessToken };
    }
  }

  try {
    await signInWithPopup(auth, googleAuthProvider);
    return { mode: 'firebase' };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const isUnauthorizedDomain =
      code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain');

    if (isUnauthorizedDomain) {
      cachedDomainAuthorized = false;
      if (window.google?.accounts?.oauth2 && OAUTH_CLIENT_ID) {
        const accessToken = await requestGoogleGisAccessToken();
        try {
          await signInWithCredential(auth, GoogleAuthProvider.credential(null, accessToken));
          return { mode: 'firebase' };
        } catch {
          return { mode: 'oauth-token', accessToken };
        }
      }
      throw new Error('auth/unauthorized-domain');
    }

    throw err;
  }
}

export const logOutFirebase = () => signOut(auth);
