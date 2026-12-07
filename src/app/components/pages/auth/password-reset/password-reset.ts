import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';

@Component({
  selector: 'app-password-reset',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './password-reset.html',
  styleUrl: './password-reset.scss',
})
export class PasswordReset {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);

  protected readonly step = signal<'email' | 'code' | 'password' | 'done'>('email');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(8)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmation: ['', [Validators.required]],
  });

  async sendCode(): Promise<void> {
    const email = this.form.controls.email;
    email.markAsTouched();
    if (email.invalid || this.submitting()) return;

    await this.run(async () => {
      const { error } = await this.supabase.client.auth.resetPasswordForEmail(email.value.trim());
      if (error) throw error;
      this.step.set('code');
      this.successMessage.set('Si un compte correspond à cette adresse, un code de récupération va être envoyé.');
    }, 'Impossible de traiter la demande pour le moment. Réessayez plus tard.');
  }

  async verifyCode(): Promise<void> {
    const code = this.form.controls.code;
    code.markAsTouched();
    if (code.invalid || this.submitting()) return;

    await this.run(async () => {
      const { error } = await this.supabase.client.auth.verifyOtp({
        email: this.form.controls.email.value.trim(),
        token: code.value.trim(),
        type: 'recovery',
      });
      if (error) throw error;
      this.step.set('password');
      this.successMessage.set('Code vérifié. Choisissez votre nouveau mot de passe.');
    }, 'Code invalide ou expiré. Vérifiez le code reçu ou demandez-en un nouveau.');
  }

  async resendCode(): Promise<void> {
    await this.sendCode();
  }

  async updatePassword(): Promise<void> {
    const { password, confirmation } = this.form.controls;
    password.markAsTouched();
    confirmation.markAsTouched();
    if (password.invalid || confirmation.invalid || password.value !== confirmation.value || this.submitting()) return;

    await this.run(async () => {
      const { error } = await this.supabase.client.auth.updateUser({ password: password.value });
      if (error) throw error;
      await this.supabase.client.auth.signOut();
      this.step.set('done');
      this.successMessage.set('Votre mot de passe a été mis à jour. Vous pouvez vous connecter.');
    }, 'La mise à jour a échoué. Vérifiez votre connexion et réessayez.');
  }

  private async run(action: () => Promise<void>, fallback: string): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    try {
      await action();
    } catch {
      this.errorMessage.set(fallback);
    } finally {
      this.submitting.set(false);
    }
  }
}
