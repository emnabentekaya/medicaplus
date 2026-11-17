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

const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmPassword')?.value;
  return password && confirmation && password !== confirmation ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'app-doctor-signup',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  templateUrl: './doctor-signup.html',
  styleUrl: './doctor-signup.scss',
})
export class DoctorSignup {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService);

  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly passwordVisible = signal(false);
  protected readonly confirmPasswordVisible = signal(false);
  protected readonly confirmationRequired = signal(false);
  protected readonly registeredEmail = signal('');

  protected readonly specialites = [
    'Médecine générale',
    'Cardiologie',
    'Dermatologie',
    'Pédiatrie',
    'Gynécologie',
    'Ophtalmologie',
    'Orthopédie',
    'Urologie',
    'Oncologie',
    'Neurologie',
    'Pneumologie',
    'Rhumatologie',
    'Endocrinologie',
    'Stomatologiee',
    'Autre spécialité',
  ];

  protected readonly form = this.fb.nonNullable.group(
    {
      prenom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9+().\s-]{8,22}$/)]],
      specialite: ['', [Validators.required]],
      numeroOrdre: [
        '',
        [Validators.required, Validators.minLength(4), Validators.maxLength(40)],
      ],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordsMatch] },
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

    const { prenom, nom, email, telephone, specialite, numeroOrdre, password } =
      this.form.getRawValue();

    const { data, error } = await this.supabase.client.auth.signUp({
      email,
      password,
      options: {
        data: {
          firstName: prenom,
          lastName: nom,
          phoneNumber: telephone,
          role: 'medecin',
          specialty: specialite,
          professionalId: numeroOrdre,
        },
      },
    });

    if (error || !data.user) {
      this.errorMessage.set(
        error?.message === 'User already registered'
          ? 'Un compte existe déjà avec cette adresse email.'
          : 'La création du compte a échoué. Réessayez dans quelques instants.',
      );
      this.submitting.set(false);
      return;
    }

    this.confirmationRequired.set(!data.session);
    this.registeredEmail.set(email);

    const { error: doctorInsertError } = await this.supabase.client.from('doctors').insert([
      {
        id: data.user.id,
        specialty: specialite,
        professionalId: numeroOrdre,
      },
    ]);

    if (doctorInsertError) {
      console.error('Erreur création doctor record', doctorInsertError);
    }

    this.submitting.set(false);
    this.submitted.set(true);
  }
}
