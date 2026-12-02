import { Service } from '@angular/core';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

const KEY = 'bearer-token';

/** Persists the bearer token in the Keychain/Keystore on devices (browser fallback: local storage). */
@Service()
export class TokenStore {
  async load(): Promise<string | null> {
    const value = await SecureStorage.get(KEY);
    return typeof value === 'string' ? value : null;
  }

  async save(token: string): Promise<void> {
    await SecureStorage.set(KEY, token);
  }

  async clear(): Promise<void> {
    await SecureStorage.remove(KEY);
  }
}
