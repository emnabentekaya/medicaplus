import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';

@Component({
  selector: 'app-patient-login',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './patient-login.html',
  styleUrl: './patient-login.scss',
})
export class PatientLogin {
  private readonly fb = inject(FormBuilder);

  protected submitted = false;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted = true;
  }
}
