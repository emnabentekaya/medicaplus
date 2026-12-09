import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MESSAGE_COMPTE_DESACTIVE } from '../../../../utils/compte';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';
import { Profile } from '../../../../models/profile.model';

@Component({
  selector: 'app-doctor-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './doctor-login.html',
  styleUrl: './doctor-login.scss',
})
export class DoctorLogin {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('compte') === 'desactive' ? MESSAGE_COMPTE_DESACTIVE : '',
  );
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
            ? 'Confirmez votre adresse email avant de vous connecter (vérifiez votre boîte de réception).'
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
        this.errorMessage.set('Impossible de récupérer votre profil. Réessayez.');
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.role !== 'medecin') {
        this.errorMessage.set("Ce compte n'est pas un compte médecin.");
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status === 'en_attente') {
        this.errorMessage.set("Votre compte médecin est en attente de validation par l'administrateur.");
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status === 'refuse') {
        this.errorMessage.set('Votre demande de compte a été refusée. Contactez le centre médical.');
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status === 'desactive') {
        this.errorMessage.set(MESSAGE_COMPTE_DESACTIVE);
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status !== 'actif') {
        this.errorMessage.set('Ce compte médecin n’est pas actif. Contactez le centre médical.');
        await this.supabase.client.auth.signOut();
        return;
      }

      await this.router.navigate(['/medecin/dashboard']);
    } catch {
      this.errorMessage.set(
        'Une erreur est survenue. Vérifiez votre connexion et réessayez.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
