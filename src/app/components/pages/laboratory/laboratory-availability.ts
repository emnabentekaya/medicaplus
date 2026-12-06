import { Component, inject } from '@angular/core';
import { AvailabilityManager, AvailabilityManagerConfig } from '../../availability-manager/availability-manager';
import { LaboratoireService } from '../../../services/laboratoire.service';

@Component({
  selector: 'app-laboratory-availability',
  standalone: true,
  imports: [AvailabilityManager],
  template: '<app-availability-manager [config]="availabilityConfig" />',
})
export class LaboratoryDisponibilites {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly availabilityConfig: AvailabilityManagerConfig = {
    title: 'Mes disponibilités',
    description: 'Définissez les horaires d’accueil et la durée d’une analyse pour permettre les réservations.',
    durationLabel: 'analyse',
    minimumDuration: 5,
    load: async () => (await this.laboratoireService.getMesHoraires()).map((slot) => ({
      id: slot.id,
      jour_semaine: slot.jour_semaine,
      heure_debut: slot.heure_debut,
      heure_fin: slot.heure_fin,
      duree_min: slot.duree_analyse_min,
    })),
    add: (slot) => this.laboratoireService.ajouterHoraire({
      jour_semaine: slot.jour_semaine,
      heure_debut: slot.heure_debut,
      heure_fin: slot.heure_fin,
      duree_analyse_min: slot.duree_min,
    }),
    remove: (id) => this.laboratoireService.supprimerHoraire(id),
  };
}
