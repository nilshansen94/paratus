import {Service} from '@angular/core';
import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import {Capacitor} from '@capacitor/core';
import {NATIVE_AUTH_CALLBACK_URL} from '@paratus/shared';

/** The user closed the system browser before the sign-in finished. */
export class SignInCancelledError extends Error {
  constructor() {
    super('Sign-in cancelled');
    this.name = 'SignInCancelledError';
  }
}

/** The browser closes before the deep link arrives on some platforms. */
const CANCEL_GRACE_MS = 1500;

/** Wraps `@capacitor/browser` and `@capacitor/app`: Google sign-in in the system browser, result via deep link. */
@Service()
export class NativeSignIn {
  readonly isNative = Capacitor.isNativePlatform();

  /** @returns The one-time token from the deep link the backend redirected to. */
  async authenticate(googleUrl: string): Promise<string> {
    let settled = false;
    let cancelTimer: ReturnType<typeof setTimeout> | undefined;
    let finish!: (result: {token: string} | {error: Error}) => void;
    const result = new Promise<{token: string} | {error: Error}>(
      (resolve) => (finish = resolve),
    );

    const urlListener = await App.addListener('appUrlOpen', ({url}) => {
      if (!url.startsWith(NATIVE_AUTH_CALLBACK_URL)) return;
      settled = true;
      clearTimeout(cancelTimer);
      const params = new URL(url).searchParams;
      const token = params.get('token');
      finish(
        token
          ? {token}
          : {error: new Error(`Sign-in failed: ${params.get('error')}`)},
      );
    });
    const browserListener = await Browser.addListener('browserFinished', () => {
      cancelTimer = setTimeout(() => {
        if (!settled) finish({error: new SignInCancelledError()});
      }, CANCEL_GRACE_MS);
    });

    try {
      await Browser.open({url: googleUrl});
      const outcome = await result;
      if ('error' in outcome) throw outcome.error;
      return outcome.token;
    } finally {
      clearTimeout(cancelTimer);
      await urlListener.remove();
      await browserListener.remove();
      await Browser.close().catch(() => undefined);
    }
  }
}
