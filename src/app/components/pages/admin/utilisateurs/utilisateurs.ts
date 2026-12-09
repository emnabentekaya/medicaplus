import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { UtilisateurService } from '../../../../services/utilisateur.service';
import { RoleUtilisateur, StatutUtilisateur, Utilisateur } from '../../../../models/utilisateur.model';

type FiltreStatut = 'tous' | StatutUtilisateur;

@Component({
  selector: 'app-utilisateurs',
  imports: [],
  templateUrl: './utilisateurs.html',
  styleUrl: './utilisateurs.scss',
})
export class Utilisateurs implements OnInit {
  private readonly utilisateurService = inject(UtilisateurService);

  protected readonly tous = this.utilisateurService.tousLesUtilisateurs;
  protected readonly filtre = signal<FiltreStatut>('tous');
  protected readonly utilisateurs = computed(() => {
    const filtre = this.filtre();
    return filtre === 'tous' ? this.tous() : this.tous().filter((u) => u.statut === filtre);
  });
  protected readonly nbActifs = computed(() => this.tous().filter((u) => u.statut === 'actif').length);
  protected readonly nbDesactives = computed(() => this.tous().filter((u) => u.statut === 'desactive').length);

  /** Row awaiting a "confirm deactivation" click. */
  protected readonly aConfirmer = signal<string | null>(null);
  protected readonly enCours = signal<string | null>(null);
  protected readonly erreurId = signal<string | null>(null);

  ngOnInit(): void {
    void this.utilisateurService.charger();
  }

  protected demanderDesactivation(utilisateur: Utilisateur): void {
    this.erreurId.set(null);
    this.aConfirmer.set(utilisateur.id);
  }

  protected annuler(): void { this.aConfirmer.set(null); }

  protected async changerStatut(utilisateur: Utilisateur, statut: StatutUtilisateur): Promise<void> {
    if (this.enCours()) return;
    this.enCours.set(utilisateur.id);
    this.erreurId.set(null);
    try {
      await this.utilisateurService.changerStatut(utilisateur.id, statut);
      this.aConfirmer.set(null);
    } catch (error) {
      console.error('Changement de statut impossible', error);
      this.erreurId.set(utilisateur.id);
    } finally {
      this.enCours.set(null);
    }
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
