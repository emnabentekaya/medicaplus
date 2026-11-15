import { Component, OnInit, inject } from '@angular/core';
import { UtilisateurService } from '../../../../services/utilisateur.service';
import { RoleUtilisateur } from '../../../../models/utilisateur.model';

@Component({
  selector: 'app-utilisateurs',
  imports: [],
  templateUrl: './utilisateurs.html',
  styleUrl: './utilisateurs.scss',
})
export class Utilisateurs implements OnInit {
  private readonly utilisateurService = inject(UtilisateurService);

  protected readonly utilisateurs = this.utilisateurService.tousLesUtilisateurs;

  ngOnInit(): void {
    void this.utilisateurService.charger();
  }

  protected roleLabel(role: RoleUtilisateur): string {
    switch (role) {
      case 'medecin':
        return 'Médecin';
      case 'laboratoire':
        return 'Laboratoire';
      default:
        return 'Patient';
    }
  }
}
