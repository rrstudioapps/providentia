import { InjectionToken } from '@angular/core';

/** Defined only by the `demo` build configuration (angular.json → configurations.demo.define). */
declare const PROVIDENTIA_DEMO: boolean | undefined;

/**
 * Public demo mode: visitors who open an app page without a session are signed in with the
 * demo account instead of being sent to /login, so every page can be shared and indexed.
 * Off in normal builds; the live demo is built with `ng build --configuration production,demo`.
 */
export const DEMO_AUTO_SIGN_IN = new InjectionToken<boolean>('DEMO_AUTO_SIGN_IN', {
  factory: () => typeof PROVIDENTIA_DEMO !== 'undefined' && PROVIDENTIA_DEMO === true,
});
