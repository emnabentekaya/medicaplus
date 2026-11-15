import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

export const doctorRoleGuard: CanActivateChildFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.currentUser?.role === 'MEDECIN'
    ? true
    : router.createUrlTree(['/connexion']);
};

export const patientRoleGuard: CanActivateChildFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.currentUser?.role === 'PATIENT'
    ? true
    : router.createUrlTree(['/connexion']);
};