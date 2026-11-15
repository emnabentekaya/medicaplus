import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthApiService } from '../../core/auth/auth-api.service';

const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmPassword')?.value;
  return password && confirmation && password !== confirmation ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'mp-patient-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patient-signup.component.html',
  styleUrl: './auth-pages.component.css'
})
export class PatientSignupComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AuthApiService);
  private readonly router = inject(Router);

  message = '';
  submitting = false;

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+().\s-]{8,22}$/)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: [passwordsMatch] });

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.message = '';
    const { confirmPassword: _confirmPassword, ...registration } = this.form.getRawValue();
    this.api.registerPatient(registration).subscribe({
      next: () => {
        void this.router.navigate(['/connexion'], {
          queryParams: { role: 'PATIENT', email: registration.email, registered: 'true' }
        });
      },
      error: (error: unknown) => {
        this.message = error instanceof HttpErrorResponse && error.status === 409
          ? 'Un compte existe déjà avec cette adresse email. Connectez-vous ou réinitialisez votre mot de passe.'
          : this.apiErrorMessage(error, 'La création du compte a échoué. Réessayez dans quelques instants.');
        this.submitting = false;
      }
    });
  }

  private apiErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Le serveur est momentanément inaccessible. Vérifiez votre connexion puis réessayez.';
    }
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }
}