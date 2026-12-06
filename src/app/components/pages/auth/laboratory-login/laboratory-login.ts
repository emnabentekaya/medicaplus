import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';
import { Profile } from '../../../../models/profile.model';

@Component({
  selector: 'app-laboratory-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './laboratory-login.html',
  styleUrl: './laboratory-login.scss',
})
export class LaboratoryLogin {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly passwordVisible = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const { email, password } = this.form.getRawValue();

    try {
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        this.errorMessage.set(
          error?.message === 'Email not confirmed'
            ? 'Confirmez votre adresse email avant de vous connecter (vÃ©rifiez votre boÃ®te de rÃ©ception).'
            : 'Email ou mot de passe incorrect.',
        );
        return;
      }

      const { data: profile, error: profileError } = await this.supabase.client
        .from('profiles')
        .select('role, status')
        .eq('id', data.user.id)
        .single<Pick<Profile, 'role' | 'status'>>();

      if (profileError || !profile) {
        this.errorMessage.set('Impossible de rÃ©cupÃ©rer votre profil. RÃ©essayez.');
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.role !== 'laboratoire') {
        this.errorMessage.set("Ce compte n'est pas un compte laboratoire.");
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status === 'en_attente') {
        this.errorMessage.set("Votre compte laboratoire est en attente de validation par l'administrateur.");
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status === 'refuse') {
        this.errorMessage.set('Votre demande de compte a Ã©tÃ© refusÃ©e. Contactez le centre mÃ©dical.');
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status !== 'actif') {
        this.errorMessage.set('Ce compte laboratoire n’est pas actif. Contactez le centre médical.');
        await this.supabase.client.auth.signOut();
        return;
      }

      await this.router.navigate(['/laboratoire/dashboard']);
    } catch {
      this.errorMessage.set(
        'Une erreur est survenue. VÃ©rifiez votre connexion et rÃ©essayez.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
