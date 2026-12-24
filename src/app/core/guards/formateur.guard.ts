import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

function isTokenValid(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.exp === 'number' && decoded.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export const formateurGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token  = localStorage.getItem('token');
  const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');

  if (!token || token === 'undefined' || !isTokenValid(token)) {
    localStorage.removeItem('token');
    router.navigate(['login']);
    return false;
  }

  if (!roles.includes('ROLE_FORMATEUR') && !roles.includes('ROLE_ADMIN')) {
    router.navigate(['machines']);
    return false;
  }

  return true;
};
