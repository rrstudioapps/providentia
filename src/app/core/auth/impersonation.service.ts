import { Injectable, effect, inject, signal } from '@angular/core';
import { storage } from '../storage/local-storage';
import { AuthService } from './auth.service';

export interface ImpersonatedUser {
  id: string;
  name: string;
  email: string;
  company: string;
}

const STORAGE_KEY = 'impersonating';

/**
 * Support "view as customer" mode, shown as a banner across the app.
 * With a real backend, `start()` would also exchange the session for a scoped,
 * audited token for that customer; the demo only keeps the UI state.
 */
@Injectable({ providedIn: 'root' })
export class ImpersonationService {
  readonly target = signal<ImpersonatedUser | null>(storage.get(STORAGE_KEY, null));

  constructor() {
    const auth = inject(AuthService);
    effect(() => {
      if (!auth.isAuthenticated()) this.stop();
    });
  }

  start({ id, name, email, company }: ImpersonatedUser): void {
    const target = { id, name, email, company };
    this.target.set(target);
    storage.set(STORAGE_KEY, target);
  }

  stop(): void {
    this.target.set(null);
    storage.remove(STORAGE_KEY);
  }
}
