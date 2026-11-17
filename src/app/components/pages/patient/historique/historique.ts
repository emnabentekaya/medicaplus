import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RendezVousPatient, RendezVousService } from '../../../../services/rendez-vous.service';
import {
  rendezVousEstPasse,
  rendezVousStatusClass,
  rendezVousStatusLabel,
} from '../../../../utils/rendez-vous-status';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

@Component({
  selector: 'app-patient-historique',
  imports: [RouterLink],
  templateUrl: './historique.html',
  styleUrl: './historique.scss',
})
export class PatientHistorique implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly rdvService = inject(RendezVousService);

  protected readonly medecinId = this.route.snapshot.paramMap.get('medecinId') ?? '';
  protected readonly rendezVous = signal<RendezVousPatient[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);

  ngOnInit(): void {
    void this.charger();
  }

  private async charger(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      this.rendezVous.set(await this.rdvService.getHistoriqueAvecMedecin(this.medecinId));
    } catch (error) {
      console.error('Erreur lors du chargement de l’historique', error);
      this.rendezVous.set([]);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  retry(): void {
    void this.charger();
  }

  get nomMedecin(): string {
    const profil = this.rendezVous()[0]?.medecin?.profil;
    return profil
      ? `Dr. ${titleCase.transform(profil.firstName ?? '')} ${upperCase.transform(profil.lastName ?? '')}`.trim()
      : 'Médecin';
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

  statusClass(rendezVous: RendezVousPatient): string {
    return rendezVousStatusClass(
      rendezVous.statut,
      rendezVousEstPasse(rendezVous.date_rdv, rendezVous.heure_fin),
    );
  }

  statusLabel(rendezVous: RendezVousPatient): string {
    return rendezVousStatusLabel(
      rendezVous.statut,
      rendezVousEstPasse(rendezVous.date_rdv, rendezVous.heure_fin),
    );
  }
}
