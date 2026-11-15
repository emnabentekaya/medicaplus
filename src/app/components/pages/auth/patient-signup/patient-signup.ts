import { Component, inject } from '@angular/core';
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

const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmPassword')?.value;
  return password && confirmation && password !== confirmation ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'app-patient-signup',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './patient-signup.html',
  styleUrl: './patient-signup.scss',
})
export class PatientSignup {
  private readonly fb = inject(FormBuilder);

  protected submitted = false;

  protected readonly form = this.fb.nonNullable.group(
    {
      prenom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9+().\s-]{8,22}$/)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordsMatch] },
  );

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted = true;
  }
}
