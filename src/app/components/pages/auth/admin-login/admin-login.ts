import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';
import { Profile } from '../../../../models/profile.model';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.scss',
})
export class AdminLogin {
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
        this.errorMessage.set('Email ou mot de passe incorrect.');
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

      if (profile.role !== 'admin') {
        this.errorMessage.set("Ce compte n'est pas un compte administrateur.");
        await this.supabase.client.auth.signOut();
        return;
      }

      if (profile.status !== 'actif') {
        this.errorMessage.set("Ce compte administrateur n'est pas actif.");
        await this.supabase.client.auth.signOut();
        return;
      }

      await this.router.navigate(['/admin']);
    } catch {
      this.errorMessage.set(
        'Une erreur est survenue. Vérifiez votre connexion et réessayez.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
