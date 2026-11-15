import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmPassword')?.value;
  return password && confirmation && password !== confirmation ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'mp-doctor-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './doctor-signup.component.html',
  styleUrl: './auth-pages.component.css'
})
export class DoctorSignupComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  emailTaken = false;

  readonly specialties = [
    'Cardiologie', 'Dermatologie', 'Médecine générale', 'Pédiatrie',
    'Gynécologie', 'Ophtalmologie', 'Orthopédie', 'Autre spécialité'
  ];

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+().\s-]{8,22}$/)]],
    specialty: ['', [Validators.required]],
    professionalId: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(40)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: [passwordsMatch] });

  submit(): void {
    this.emailTaken = this.auth.emailExists(this.form.controls.email.value);
    if (this.form.invalid || this.emailTaken) {
      this.form.markAllAsTouched();
      return;
    }
    const { confirmPassword: _confirmPassword, ...registration } = this.form.getRawValue();
    if (!this.auth.registerDoctor(registration)) {
      this.emailTaken = true;
      return;
    }
    void this.router.navigate(['/inscription-medecin/attente'], {
      queryParams: { email: registration.email }
    });
  }
}
