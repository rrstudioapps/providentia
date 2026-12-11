import { TestBed } from '@angular/core/testing';
import { CanMatchFn, Route, Router, UrlSegment, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable, of, throwError } from 'rxjs';
import { DEMO_AUTO_SIGN_IN } from '../../config/demo';
import { AuthService } from './auth.service';
import { authGuard, guestGuard } from './auth.guards';

describe('auth guards', () => {
  const signedIn = { value: false };
  const segments = (...paths: string[]) => paths.map((p) => new UrlSegment(p, {}));
  // The third argument (partial route snapshot) is unused by these guards.
  const match = (guard: CanMatchFn, segs: UrlSegment[]) =>
    TestBed.runInInjectionContext(() => guard({} as Route, segs, {} as Parameters<CanMatchFn>[2]));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { isAuthenticated: () => signedIn.value } }],
    });
  });

  it('authGuard lets signed-in users through', () => {
    signedIn.value = true;
    expect(match(authGuard, segments('users'))).toBe(true);
  });

  it('authGuard redirects to /login with the requested URL', () => {
    signedIn.value = false;
    const result = match(authGuard, segments('billing', 'invoices')) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login?returnUrl=%2Fbilling%2Finvoices');
  });

  it('authGuard omits returnUrl for the root', () => {
    signedIn.value = false;
    const result = match(authGuard, []) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login');
  });

  it('in the public demo, signs anonymous visitors in with the demo account', async () => {
    signedIn.value = false;
    const login = vi.fn(() => of({}));
    TestBed.overrideProvider(DEMO_AUTO_SIGN_IN, { useValue: true });
    TestBed.overrideProvider(AuthService, { useValue: { isAuthenticated: () => false, login } });
    const result = match(authGuard, segments('users'));
    expect(isObservable(result)).toBe(true);
    expect(await firstValueFrom(result as Observable<unknown>)).toBe(true);
    expect(login).toHaveBeenCalledWith(expect.objectContaining({ email: 'demo@providentia.app' }));
  });

  it('in the public demo, falls back to /login if the demo sign-in fails', async () => {
    TestBed.overrideProvider(DEMO_AUTO_SIGN_IN, { useValue: true });
    TestBed.overrideProvider(AuthService, {
      useValue: { isAuthenticated: () => false, login: () => throwError(() => new Error('down')) },
    });
    const result = await firstValueFrom(match(authGuard, segments('users')) as Observable<UrlTree>);
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login?returnUrl=%2Fusers');
  });

  it('guestGuard only matches anonymous visitors', () => {
    signedIn.value = false;
    expect(match(guestGuard, [])).toBe(true);
    signedIn.value = true;
    expect(match(guestGuard, [])).toBe(false);
  });
});
