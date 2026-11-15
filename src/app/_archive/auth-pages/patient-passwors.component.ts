import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthApiService } from '../../core/auth/auth-api.service';

@Component({
  selector: 'mp-patient-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patient-password.component.html',
  styleUrl: './auth-pages.component.css'
})
export class PatientPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AuthApiService);
  private readonly route = inject(ActivatedRoute);

  readonly isReset = this.route.snapshot.data['mode'] === 'reset';
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  message = '';
  success = false;
  submitting = false;

  readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  readonly passwordForm = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmPassword: ['', [Validators.required]]
  });

  submit(): void {
    if (this.submitting) {
      return;
    }
    if (this.isReset) {
      this.submitReset();
    } else {
      this.submitRequest();
    }
  }

  private submitRequest(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    this.submitting = true;
    this.message = '';
    this.api.requestPasswordReset(this.emailForm.controls.email.value).subscribe({
      next: () => {
        this.success = true;
        this.message = 'Si un compte correspond à cette adresse, un lien de réinitialisation vient de vous être envoyé.';
        this.submitting = false;
      },
      error: (error: unknown) => this.handleError(error)
    });
  }

  private submitReset(): void {
    this.passwordForm.markAllAsTouched();
    if (!this.token) {
      this.message = 'Le lien de réinitialisation est incomplet. Demandez un nouveau lien.';
      return;
    }
    if (this.passwordForm.invalid || this.passwordForm.controls.password.value !== this.passwordForm.controls.confirmPassword.value) {
      return;
    }
    this.submitting = true;
    this.message = '';
    this.api.resetPassword(this.token, this.passwordForm.controls.password.value).subscribe({
      next: () => {
        this.success = true;
        this.message = 'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.';
        this.submitting = false;
      },
      error: (error: unknown) => this.handleError(error)
    });
  }

  private handleError(error: unknown): void {
    this.message = error instanceof HttpErrorResponse && error.status === 0
      ? 'Le serveur est momentanément inaccessible. Vérifiez votre connexion puis réessayez.'
      : error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
        ? error.error.message
        : 'La demande a échoué. Réessayez ou demandez un nouveau lien de réinitialisation.';
    this.success = false;
    this.submitting = false;
  }
}
