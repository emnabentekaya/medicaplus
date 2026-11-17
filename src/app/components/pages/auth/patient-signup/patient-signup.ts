
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';

const passwordsMatch: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmPassword')?.value;

  return password && confirmation && password !== confirmation
    ? { passwordMismatch: true }
    : null;
};

@Component({
  selector: 'app-patient-signup',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './patient-signup.html',
  styleUrl: './patient-signup.scss',
})
export class PatientSignup {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);

  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly passwordVisible = signal(false);
  protected readonly confirmPasswordVisible = signal(false);
  protected readonly confirmationRequired = signal(false);
  protected readonly registeredEmail = signal('');

  protected readonly form = this.fb.nonNullable.group(
    {
      prenom: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(60),
      ]],
      nom: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(60),
      ]],
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.maxLength(120),
      ]],
      telephone: ['', [
        Validators.required,
        Validators.pattern(/^[0-9+().\s-]{8,22}$/),
      ]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72),
      ]],
      confirmPassword: ['', Validators.required],
    },
    { validators: [passwordsMatch] }
  );

  togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  toggleConfirmPasswordVisibility(): void {
    this.confirmPasswordVisible.update((visible) => !visible);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const {
      prenom,
      nom,
      email,
      telephone,
      password,
    } = this.form.getRawValue();

    try {
      const { data, error } =
        await this.supabase.client.auth.signUp({
          email,
          password,
          options: {
            data: {
              firstName: prenom,
              lastName: nom,
              phoneNumber: telephone,
              role: 'patient',
            },
          },
        });

      if (error || !data.user) {
        this.errorMessage.set(
          error?.message === 'User already registered'
            ? 'Un compte existe déjà avec cette adresse email.'
            : 'La création du compte a échoué. Réessayez.'
        );
        return;
      }

      this.registeredEmail.set(email);
      this.confirmationRequired.set(!data.session);
      this.submitted.set(true);
    } catch {
      this.errorMessage.set(
        'Une erreur est survenue. Vérifiez votre connexion et réessayez.'
      );
    } finally {
      this.submitting.set(false);
    }
  }
}

