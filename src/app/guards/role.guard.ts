import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';
import { Profile, Role } from '../models/profile.model';

export function roleGuard(role: Role, loginPath: string): CanActivateFn {
  return async () => {
    const supabase = inject(SupabaseService);
    const router = inject(Router);

    const {
      data: { session },
    } = await supabase.client.auth.getSession();

    if (!session) {
      return router.createUrlTree([loginPath]);
    }

    const { data: profile } = await supabase.client
      .from('profiles')
      .select('role, status')
      .eq('id', session.user.id)
      .single<Pick<Profile, 'role' | 'status'>>();

    if (profile?.status === 'desactive') {
      // Deactivated by the admin while logged in: end the session.
      await supabase.client.auth.signOut();
      return router.createUrlTree([loginPath], { queryParams: { compte: 'desactive' } });
    }

    if (!profile || profile.role !== role || profile.status !== 'actif') {
      return router.createUrlTree([loginPath]);
    }

    return true;
  };
}
