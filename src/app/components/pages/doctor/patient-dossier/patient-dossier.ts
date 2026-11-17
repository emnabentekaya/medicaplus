import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Patient } from '../../../../models/patient.model';
import { PatientService } from '../../../../services/patient.service';
import { RendezVousMedecin, RendezVousService } from '../../../../services/rendez-vous.service';
import {
  rendezVousEstPasse,
  rendezVousStatusClass,
  rendezVousStatusLabel,
} from '../../../../utils/rendez-vous-status';

@Component({
  selector: 'app-doctor-patient-dossier',
  imports: [RouterLink, TitleCasePipe, UpperCasePipe],
  templateUrl: './patient-dossier.html',
  styleUrl: './patient-dossier.scss',
})
export class DoctorPatientDossier implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly patientService = inject(PatientService);
  private readonly rdvService = inject(RendezVousService);

  protected readonly patientId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly patient = signal<Patient | null>(null);
  protected readonly rendezVous = signal<RendezVousMedecin[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly feedbackDrafts = signal<Record<string, string>>({});
  protected readonly savingId = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly savedId = signal<string | null>(null);
  protected readonly feedbackErrorId = signal<string | null>(null);

  ngOnInit(): void {
    void this.charger();
  }

  protected async charger(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      const [patient, rendezVous] = await Promise.all([
        this.patientService.getPatientInfo(this.patientId),
        this.rdvService.getHistoriqueAvecPatient(this.patientId),
      ]);
      this.patient.set(patient);
      this.rendezVous.set(rendezVous);
      this.feedbackDrafts.set(
        Object.fromEntries(rendezVous.map((rdv) => [rdv.id ?? '', rdv.feedback ?? ''])),
      );
    } catch (error) {
      console.error('Erreur lors du chargement du dossier patient', error);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  updateDraft(id: string, value: string): void {
    this.feedbackDrafts.update((drafts) => ({ ...drafts, [id]: value }));
  }

  startEdit(id: string): void {
    this.feedbackErrorId.set(null);
    this.savedId.set(null);
    this.editingId.set(id);
  }

  cancelEdit(): void {
    const id = this.editingId();
    const rdv = this.rendezVous().find((item) => item.id === id);
    if (id) this.updateDraft(id, rdv?.feedback ?? '');
    this.editingId.set(null);
    this.feedbackErrorId.set(null);
  }

  async enregistrer(id: string): Promise<void> {
    if (this.savingId()) return;

    this.feedbackErrorId.set(null);
    this.savedId.set(null);
    this.savingId.set(id);
    try {
      const feedback = this.feedbackDrafts()[id] ?? '';
      await this.rdvService.enregistrerFeedback(id, feedback);
      this.rendezVous.update((liste) =>
        liste.map((rdv) => (rdv.id === id ? { ...rdv, feedback } : rdv)),
      );
      this.editingId.set(null);
      this.savedId.set(id);
    } catch (error) {
      console.error('Erreur lors de l’enregistrement du feedback', error);
      this.feedbackErrorId.set(id);
    } finally {
      this.savingId.set(null);
    }
  }

  statusClass(rendezVous: RendezVousMedecin): string {
    return rendezVousStatusClass(rendezVous.statut, this.isPast(rendezVous));
  }

  statusLabel(rendezVous: RendezVousMedecin): string {
    return rendezVousStatusLabel(rendezVous.statut, this.isPast(rendezVous));
  }

  isPast(rdv: RendezVousMedecin): boolean {
    return rendezVousEstPasse(rdv.date_rdv, rdv.heure_fin);
  }

  canAddNote(rdv: RendezVousMedecin): boolean {
    return this.isPast(rdv) && this.statusClass(rdv) !== 'annule';
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${date}T00:00:00`));
  }

  formatTime(time: string): string {
    return time.slice(0, 5);
  }
}
