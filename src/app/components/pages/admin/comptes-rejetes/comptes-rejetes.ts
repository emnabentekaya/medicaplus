import { Component, OnInit, inject } from '@angular/core';
import { CompteProfessionnelService } from '../../../../services/compte-professionnel.service';
import { TypeCompteProfessionnel } from '../../../../models/compte-professionnel.model';

@Component({
  selector: 'app-comptes-rejetes',
  imports: [],
  templateUrl: './comptes-rejetes.html',
  styleUrl: './comptes-rejetes.scss',
})
export class ComptesRejetes implements OnInit {
  private readonly compteProfessionnelService = inject(CompteProfessionnelService);

  protected readonly comptesRejetes = this.compteProfessionnelService.comptesRejetes;

  ngOnInit(): void {
    void this.compteProfessionnelService.chargerComptesRejetes();
  }

  protected typeLabel(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'Médecin' : 'Laboratoire';
  }

  protected initial(type: TypeCompteProfessionnel): string {
    return type === 'medecin' ? 'M' : 'L';
  }
}
