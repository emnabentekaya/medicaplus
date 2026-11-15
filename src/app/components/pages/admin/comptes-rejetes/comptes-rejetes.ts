import { Component, inject } from '@angular/core';
import { CompteProfessionnelService } from '../../../../services/compte-professionnel.service';
import { TypeCompteProfessionnel } from '../../../../models/compte-professionnel.model';

@Component({
  selector: 'app-comptes-rejetes',
  imports: [],
  templateUrl: './comptes-rejetes.html',
  styleUrl: './comptes-rejetes.scss',
})
export class ComptesRejetes {
  private readonly compteProfessionnelService = inject(CompteProfessionnelService);

  protected readonly comptesRejetes = this.compteProfessionnelService.comptesRejetes;

  protected libelleType(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'Médecin' : 'Laboratoire';
  }

  protected initiale(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'M' : 'L';
  }
}
