import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, SignInFailure } from '../../core/auth/auth.service';
import { AccountRole } from '../../core/models/clinic.models';

@Component({
  selector: 'mp-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './auth-pages.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private returnUrl = '';
  message = '';
  messageType: 'error' | 'success' = 'error';
  selectedRole: AccountRole = 'MEDECIN';
  submitting = false;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  constructor() {
    void this.auth.accounts;
    this.route.queryParamMap.subscribe((params) => {
      this.returnUrl = params.get('returnUrl') ?? '';
      if (params.get('role') === 'PATIENT' || params.get('registered') === 'true') {
        this.selectedRole = 'PATIENT';
      }
      if (params.has('email')) {
        this.form.controls.email.setValue(params.get('email') ?? '');
      }
      if (params.get('registered') === 'true') {
        this.message = 'Votre compte a été créé. Connectez-vous avec votre adresse email et votre mot de passe.';
        this.messageType = 'success';
      } else if (params.get('sessionError') === 'true') {
        this.message = 'Impossible de vérifier votre session auprès du serveur. Réessayez de vous connecter.';
        this.messageType = 'error';
      }
    });
  }

  selectRole(role: AccountRole): void {
    this.selectedRole = role;
    this.message = '';
  }

  fillDemo(): void {
    if (this.selectedRole !== 'MEDECIN') {
      return;
    }
    this.form.setValue({ email: 'ghofrane.hamdi@medicaplus.tn', password: 'Medica2026!' });
    this.message = '';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.selectedRole === 'PATIENT') {
      this.submitting = true;
      this.message = '';
      this.auth.signInPatient(this.form.controls.email.value, this.form.controls.password.value).subscribe({
        next: () => this.navigateToRole('PATIENT'),
        error: (error: unknown) => {
          this.message = error instanceof HttpErrorResponse && error.status === 0
            ? 'Le serveur est momentanément inaccessible. Vérifiez votre connexion puis réessayez.'
            : error instanceof HttpErrorResponse && error.status === 401
              ? 'Email ou mot de passe incorrect. Vérifiez vos identifiants et réessayez.'
              : error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
                ? error.error.message
                : 'La connexion a échoué. Réessayez dans quelques instants.';
          this.messageType = 'error';
          this.submitting = false;
        }
      });
      return;
    }
    const result = this.auth.signIn(
      this.form.controls.email.value,
      this.form.controls.password.value,
      this.selectedRole
    );
    if ('error' in result) {
      this.message = this.messageFor(result.error);
      this.messageType = 'error';
      return;
    }
    this.message = '';
    this.navigateToRole(result.user.role);
  }

  private navigateToRole(role: AccountRole): void {
    this.submitting = false;
    const defaultPath = role === 'MEDECIN' ? '/medecin/dashboard' : '/patient/dashboard';
    const prefix = role === 'MEDECIN' ? '/medecin/' : '/patient/';
    const destination = this.returnUrl.startsWith(prefix) ? this.returnUrl : defaultPath;
    void this.router.navigateByUrl(destination);
  }

  private messageFor(error: SignInFailure): string {
    switch (error) {
      case 'PENDING':
        return 'Votre compte médecin est en attente de validation. Vous pourrez vous connecter une fois votre dossier approuvé.';
      case 'REJECTED':
        return 'La demande de compte médecin a été refusée. Contactez le centre médical pour obtenir des informations.';
      case 'INACTIVE':
        return 'Ce compte n’est pas actif. Vérifiez son statut auprès du centre médical.';
      case 'ROLE_MISMATCH':
        return 'Ce compte ne correspond pas au profil sélectionné. Choisissez le bon profil ou vérifiez vos identifiants.';
      default:
        return 'Email ou mot de passe incorrect. Vérifiez vos identifiants et réessayez.';
    }
  }
}
