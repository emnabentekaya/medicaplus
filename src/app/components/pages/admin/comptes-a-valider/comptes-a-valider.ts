import { Component, inject } from '@angular/core';
import { CompteProfessionnelService } from '../../../../services/compte-professionnel.service';
import { TypeCompteProfessionnel } from '../../../../models/compte-professionnel.model';

@Component({
  selector: 'app-comptes-a-valider',
  imports: [],
  templateUrl: './comptes-a-valider.html',
  styleUrl: './comptes-a-valider.scss',
})
export class ComptesAValider {
  private readonly compteProfessionnelService = inject(CompteProfessionnelService);

  protected readonly comptesEnAttente = this.compteProfessionnelService.comptesEnAttente;

  valider(id: number): void {
    this.compteProfessionnelService.valider(id);
  }

  refuser(id: number): void {
    this.compteProfessionnelService.refuser(id);
  }

  protected libelleType(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'Médecin' : 'Laboratoire';
  }

  protected initiale(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'M' : 'L';
  }
}
