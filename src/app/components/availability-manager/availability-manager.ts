import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

export interface PlageHoraireSemaine {
  id?: string;
  jour_semaine: number;
  heure_debut: string;
  heure_fin: string;
  duree_min: number;
}

export interface AvailabilityManagerConfig {
  title: string;
  description: string;
  durationLabel: string;
  minimumDuration: number;
  load: () => Promise<PlageHoraireSemaine[]>;
  add: (plage: PlageHoraireSemaine) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

@Component({
  selector: 'app-availability-manager',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './availability-manager.html',
  styleUrl: './availability-manager.scss',
})
export class AvailabilityManager implements OnInit {
  readonly config = input.required<AvailabilityManagerConfig>();
  private readonly fb = inject(FormBuilder);
  protected readonly horaires = signal<PlageHoraireSemaine[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly deleteConfirmationId = signal<string | null>(null);
  protected readonly deleteErrorId = signal<string | null>(null);
  protected readonly submitError = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly jours = [
    { id: 1, nom: 'Lundi' }, { id: 2, nom: 'Mardi' }, { id: 3, nom: 'Mercredi' },
    { id: 4, nom: 'Jeudi' }, { id: 5, nom: 'Vendredi' }, { id: 6, nom: 'Samedi' },
    { id: 7, nom: 'Dimanche' },
  ];
  protected readonly form = this.fb.nonNullable.group({
    jour_semaine: [1, Validators.required],
    heure_debut: ['08:00', Validators.required],
    heure_fin: ['17:00', Validators.required],
    duree_min: [30, [Validators.required, Validators.min(5)]],
  });

  ngOnInit(): void { void this.chargerHoraires(); }

  async chargerHoraires(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try { this.horaires.set(await this.config().load()); }
    catch (error) {
      console.error('Erreur lors du chargement des disponibilités', error);
      this.loadError.set(true);
    } finally { this.isLoading.set(false); }
  }

  async onSubmit(): Promise<void> {
    if (this.isSaving()) return;
    this.submitError.set(null);
    this.successMessage.set(null);
    const { jour_semaine, heure_debut, heure_fin, duree_min } = this.form.getRawValue();
    if (this.form.invalid || duree_min < this.config().minimumDuration) {
      this.form.markAllAsTouched();
      this.submitError.set(`La durée minimale est de ${this.config().minimumDuration} minutes.`);
      return;
    }
    if (heure_debut >= heure_fin) {
      this.submitError.set('L’heure de fin doit être après l’heure de début.');
      return;
    }

    this.isSaving.set(true);
    try {
      await this.config().add({ jour_semaine, heure_debut, heure_fin, duree_min });
      await this.chargerHoraires();
      this.successMessage.set(this.loadError()
        ? 'La plage a été ajoutée, mais la liste n’a pas pu être actualisée.'
        : 'La plage horaire a été ajoutée.');
    } catch (error) {
      console.error('Erreur lors de l’ajout de la disponibilité', error);
      this.submitError.set('La plage n’a pas pu être ajoutée. Réessayez.');
    } finally { this.isSaving.set(false); }
  }

  protected demanderSuppression(id?: string): void {
    if (!id) return;
    this.deleteErrorId.set(null);
    this.deleteConfirmationId.set(id);
  }

  protected annulerSuppression(): void { this.deleteConfirmationId.set(null); }

  protected async confirmerSuppression(id?: string): Promise<void> {
    if (!id || this.deletingId()) return;
    this.deleteErrorId.set(null);
    this.deletingId.set(id);
    try {
      await this.config().remove(id);
      this.horaires.update((items) => items.filter((item) => item.id !== id));
      this.deleteConfirmationId.set(null);
    } catch (error) {
      console.error('Erreur lors de la suppression de la disponibilité', error);
      this.deleteErrorId.set(id);
    } finally { this.deletingId.set(null); }
  }
}
