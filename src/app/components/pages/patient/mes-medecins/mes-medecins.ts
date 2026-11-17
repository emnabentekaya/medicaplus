import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MedecinVu, RendezVousService } from '../../../../services/rendez-vous.service';

@Component({
  selector: 'app-patient-mes-medecins',
  imports: [RouterLink, TitleCasePipe, UpperCasePipe],
  templateUrl: './mes-medecins.html',
  styleUrl: './mes-medecins.scss',
})
export class MesMedecins implements OnInit {
  private readonly rdvService = inject(RendezVousService);

  protected readonly medecins = signal<MedecinVu[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);

  ngOnInit(): void {
    void this.charger();
  }

  private async charger(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      this.medecins.set(await this.rdvService.getMesMedecins());
    } catch (error) {
      console.error('Erreur lors du chargement des médecins consultés', error);
      this.medecins.set([]);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  retry(): void {
    void this.charger();
  }
}
