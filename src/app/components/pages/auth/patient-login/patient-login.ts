
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MESSAGE_COMPTE_DESACTIVE } from '../../../../utils/compte';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';
import { Profile } from '../../../../models/profile.model';

@Component({
  selector: 'app-patient-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './patient-login.html',
  styleUrl: './patient-login.scss',
})
export class PatientLogin {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly submitted = signal(false);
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
      const { data, error } =
        await this.supabase.client.auth.signInWithPassword({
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

      const { data: profile, error: profileError } =
        await this.supabase.client
          .from('profiles')
          .select('role, status')
          .eq('id', data.user.id)
          .single<Pick<Profile, 'role' | 'status'>>();

      if (profile?.role === 'patient' && profile.status === 'desactive') {
        await this.supabase.client.auth.signOut();
        this.errorMessage.set(MESSAGE_COMPTE_DESACTIVE);
        return;
      }

      if (
        profileError ||
        !profile ||
        profile.role !== 'patient' ||
        profile.status !== 'actif'
      ) {
        await this.supabase.client.auth.signOut();

        this.errorMessage.set(
          'Ce compte ne possède pas un accès patient actif.'
        );
        return;
      }

      await this.router.navigate(['/patient/dashboard']);
    } catch {
      this.errorMessage.set(
        'Une erreur est survenue. Vérifiez votre connexion et réessayez.'
      );
    } finally {
      this.submitting.set(false);
    }
  }
}

