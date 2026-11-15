import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
  protected readonly errorMessage = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const { email, password } = this.form.getRawValue();

    const { data, error } = await this.supabase.client.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      this.errorMessage.set(
        error?.message === 'Email not confirmed'
          ? 'Confirmez votre adresse email avant de vous connecter (vérifiez votre boîte de réception).'
          : 'Email ou mot de passe incorrect.',
      );
      this.submitting.set(false);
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
      this.submitting.set(false);
      return;
    }

    if (profile.role !== 'medecin') {
      this.errorMessage.set("Ce compte n'est pas un compte médecin.");
      await this.supabase.client.auth.signOut();
      this.submitting.set(false);
      return;
    }

    if (profile.status === 'en_attente') {
      this.errorMessage.set("Votre compte médecin est en attente de validation par l'administrateur.");
      await this.supabase.client.auth.signOut();
      this.submitting.set(false);
      return;
    }

    if (profile.status === 'refuse') {
      this.errorMessage.set('Votre demande de compte a été refusée. Contactez le centre médical.');
      await this.supabase.client.auth.signOut();
      this.submitting.set(false);
      return;
    }

    if (profile.status === 'desactive') {
      this.errorMessage.set('Ce compte a été désactivé. Contactez le centre médical.');
      await this.supabase.client.auth.signOut();
      this.submitting.set(false);
      return;
    }

    this.submitting.set(false);
    void this.router.navigate(['/medecin/dashboard']);
  }
}
