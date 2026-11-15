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

  approve(id: number): void {
    this.compteProfessionnelService.approve(id);
  }

  reject(id: number): void {
    this.compteProfessionnelService.reject(id);
  }

  protected typeLabel(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'Médecin' : 'Laboratoire';
  }

  protected initial(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'M' : 'L';
  }
}
