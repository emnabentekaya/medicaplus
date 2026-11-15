import { Component, OnInit, inject } from '@angular/core';
import { CompteProfessionnelService } from '../../../../services/compte-professionnel.service';
import { TypeCompteProfessionnel } from '../../../../models/compte-professionnel.model';

@Component({
  selector: 'app-comptes-a-valider',
  imports: [],
  templateUrl: './comptes-a-valider.html',
  styleUrl: './comptes-a-valider.scss',
})
export class ComptesAValider implements OnInit {
  private readonly compteProfessionnelService = inject(CompteProfessionnelService);

  protected readonly comptesEnAttente = this.compteProfessionnelService.comptesEnAttente;

  ngOnInit(): void {
    void this.compteProfessionnelService.chargerComptesEnAttente();
  }

  async approve(id: string): Promise<void> {
    await this.compteProfessionnelService.approve(id);
  }

  async reject(id: string): Promise<void> {
    await this.compteProfessionnelService.reject(id);
  }

  protected typeLabel(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'Médecin' : 'Laboratoire';
  }

  protected initial(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'M' : 'L';
  }
}
