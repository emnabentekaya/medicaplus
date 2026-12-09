import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../auth-layout/auth-layout';
import { SupabaseService } from '../../../../services/supabase.service';
import { AnalysesInput, auMoinsUneAnalyse } from '../../../analyses-input/analyses-input';

@Component({
  selector: 'app-laboratory-signup',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, AnalysesInput],
  templateUrl: './laboratory-signup.html',
  styleUrl: '../doctor-signup/doctor-signup.scss',
})
export class LaboratorySignup {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly confirmationRequired = signal(false);
  protected readonly registeredEmail = signal('');

  protected readonly form = this.fb.nonNullable.group({
    nomLaboratoire: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    prenom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    telephone: ['', [Validators.required, Validators.pattern(/^[0-9+().\s-]{8,22}$/)]],
    analyses: [[] as string[], [auMoinsUneAnalyse]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    const value = this.form.getRawValue();
    const analysesProposees = [...new Set(value.analyses.map((item) => item.trim()).filter(Boolean))];
    const { data, error } = await this.supabase.client.auth.signUp({
      email: value.email.trim(),
      password: value.password,
      options: { data: {
        role: 'laboratoire', firstName: value.prenom.trim(), lastName: value.nom.trim(),
        phoneNumber: value.telephone.trim(), nomLaboratoire: value.nomLaboratoire.trim(), analysesProposees,
      } },
    });
    this.submitting.set(false);
    if (error || !data.user) {
      this.errorMessage.set(error?.message === 'User already registered'
        ? 'Un compte existe déjà avec cette adresse email.'
        : 'La création de la demande a échoué. Vérifiez les informations et réessayez.');
      return;
    }
    if (data.session) {
      await this.supabase.client.auth.signOut();
    }
    this.confirmationRequired.set(!data.session);
    this.registeredEmail.set(value.email.trim());
    this.submitted.set(true);
  }
}
