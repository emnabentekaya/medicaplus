import { Component, inject } from '@angular/core';
import { AvailabilityManager, AvailabilityManagerConfig } from '../../../../components/availability-manager/availability-manager';
import { RendezVousService } from '../../../../services/rendez-vous.service';

@Component({
  selector: 'app-doctor-disponibilites',
  standalone: true,
  imports: [AvailabilityManager],
  templateUrl: './disponibilites.html',
  styleUrl: './disponibilites.scss',
})
export class DoctorDisponibilites {
  private readonly rdvService = inject(RendezVousService);
  protected readonly availabilityConfig: AvailabilityManagerConfig = {
    title: 'Mes disponibilités',
    description: 'Définissez votre semaine type. Les patients verront ces créneaux lors de leur réservation.',
    durationLabel: 'consultation',
    minimumDuration: 15,
    load: async () => (await this.rdvService.getMesHoraires()).map((slot) => ({
      id: slot.id,
      jour_semaine: slot.jour_semaine,
      heure_debut: slot.heure_debut,
      heure_fin: slot.heure_fin,
      duree_min: slot.duree_consultation_min,
    })),
    add: (slot) => this.rdvService.ajouterHoraire({
      jour_semaine: slot.jour_semaine,
      heure_debut: slot.heure_debut,
      heure_fin: slot.heure_fin,
      duree_consultation_min: slot.duree_min,
    }),
    remove: (id) => this.rdvService.supprimerHoraire(id),
  };
}
