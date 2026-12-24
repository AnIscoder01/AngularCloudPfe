import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/** Decode the JWT payload without a library (base64url → JSON) */
function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.exp === 'number' ? decoded.exp : null;
  } catch {
    return null;
  }
}

function isTokenValid(token: string): boolean {
  const exp = getTokenExpiry(token);
  if (exp === null) return false;
  // exp is in seconds, Date.now() in milliseconds
  return exp * 1000 > Date.now();
}

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('token');

  if (!token || token === 'undefined' || !isTokenValid(token)) {
    localStorage.removeItem('token');   // clean up expired token
    router.navigate(['login']);
    return false;
  }

  return true;
};
