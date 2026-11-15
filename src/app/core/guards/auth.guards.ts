import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.restoreRemoteSession().pipe(
    map((user) => user
      ? true
      : router.createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } })),
    catchError(() => of(router.createUrlTree(['/connexion'], {
      queryParams: { returnUrl: state.url, sessionError: 'true' }
    })))
  );
};