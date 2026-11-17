import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RendezVousService, HoraireMedecin } from '../../../../services/rendez-vous.service';

@Component({
  selector: 'app-doctor-disponibilites',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './disponibilites.html',
  styleUrl: './disponibilites.scss'
})
export class DoctorDisponibilites implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly fb = inject(FormBuilder);

  protected readonly horaires = signal<HoraireMedecin[]>([]);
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
    { id: 4, nom: 'Jeudi' }, { id: 5, nom: 'Vendredi' }, { id: 6, nom: 'Samedi' }, { id: 7, nom: 'Dimanche' }
  ];

  protected readonly form = this.fb.nonNullable.group({
    jour_semaine: [1, Validators.required],
    heure_debut: ['08:00', Validators.required],
    heure_fin: ['17:00', Validators.required],
    duree_consultation_min: [30, [Validators.required, Validators.min(15)]]
  });

  ngOnInit(): void {
    void this.chargerHoraires();
  }

  async chargerHoraires(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      this.horaires.set(await this.rdvService.getMesHoraires());
    } catch (error) {
      console.error('Erreur lors du chargement des disponibilités', error);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isSaving()) return;

    this.submitError.set(null);
    this.successMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.submitError.set('Vérifiez les champs : la durée doit être d’au moins 15 minutes.');
      return;
    }
    const horaire = this.form.getRawValue();
    if (horaire.heure_debut >= horaire.heure_fin) {
      this.submitError.set("L'heure de fin doit être après l'heure de début.");
      return;
    }

    this.isSaving.set(true);
    try {
      await this.rdvService.ajouterHoraire(horaire);
      await this.chargerHoraires();
      this.successMessage.set(
        this.loadError()
          ? 'La plage a été ajoutée, mais la liste n’a pas pu être actualisée.'
          : 'La plage horaire a été ajoutée.',
      );
    } catch (error) {
      console.error('Erreur lors de l’ajout de la disponibilité', error);
      this.submitError.set('La plage n’a pas pu être ajoutée. Réessayez.');
    } finally {
      this.isSaving.set(false);
    }
  }

  demanderSuppression(id?: string): void {
    if (id) {
      this.deleteErrorId.set(null);
      this.deleteConfirmationId.set(id);
    }
  }

  annulerSuppression(): void {
    this.deleteConfirmationId.set(null);
  }

  async confirmerSuppression(id?: string): Promise<void> {
    if (!id || this.deletingId()) return;

    this.deleteErrorId.set(null);
    this.deletingId.set(id);
    try {
      await this.rdvService.supprimerHoraire(id);
      this.horaires.update((horaires) => horaires.filter((horaire) => horaire.id !== id));
      this.deleteConfirmationId.set(null);
    } catch (error) {
      console.error('Erreur lors de la suppression de la disponibilité', error);
      this.deleteErrorId.set(id);
    } finally {
      this.deletingId.set(null);
    }
  }
}