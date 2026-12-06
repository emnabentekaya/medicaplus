import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LaboratoireService } from '../../../../services/laboratoire.service';
import { parseAnalysesProposees } from '../../../../utils/laboratoire';

@Component({
  selector: 'app-laboratory-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class LaboratoryProfil implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    analyses: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const profile = await this.laboratoireService.getMonProfil();
      this.form.setValue({ nom: profile.nom, analyses: profile.analyses_proposees.join('\n') });
    } catch (error) {
      console.error('Chargement du profil laboratoire impossible', error);
      this.error.set('Impossible de charger le profil du laboratoire.');
    } finally { this.loading.set(false); }
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.error.set('');
    this.success.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Vérifiez le nom du laboratoire et les analyses proposées.');
      return;
    }
    const value = this.form.getRawValue();
    const analyses = parseAnalysesProposees(value.analyses);
    if (!analyses.length) {
      this.error.set('Indiquez au moins une analyse proposée.');
      return;
    }
    this.saving.set(true);
    try {
      await this.laboratoireService.updateMonProfil(value.nom.trim(), analyses);
      this.success.set('Le profil du laboratoire a été mis à jour.');
    } catch (error) {
      console.error('Mise à jour du profil laboratoire impossible', error);
      this.error.set('La mise à jour a échoué. Réessayez.');
    } finally { this.saving.set(false); }
  }
}
