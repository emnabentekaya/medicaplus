import { Injectable, computed, inject, signal } from '@angular/core';
import {
  CompteProfessionnel,
  StatutCompteProfessionnel,
} from '../models/compte-professionnel.model';
import { COMPTES_PROFESSIONNELS_MOCK } from '../data/mock-data/comptes-professionnels.mock';
import { UtilisateurService } from './utilisateur.service';

@Injectable({ providedIn: 'root' })
export class CompteProfessionnelService {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly comptes = signal<CompteProfessionnel[]>(COMPTES_PROFESSIONNELS_MOCK);

  readonly comptesEnAttente = computed(() =>
    this.comptes()
      .filter((compte) => compte.statut === 'en_attente')
      .sort((a, b) => a.dateDemande.localeCompare(b.dateDemande)),
  );

  readonly comptesRejetes = computed(() =>
    this.comptes()
      .filter((compte) => compte.statut === 'refuse')
      .sort((a, b) => b.dateDemande.localeCompare(a.dateDemande)),
  );

  valider(id: number): void {
    const compte = this.comptes().find((c) => c.id === id);
    if (!compte) {
      return;
    }

    this.changerStatut(id, 'valide');
    this.utilisateurService.ajouterDepuisCompteProfessionnel(compte);
  }

  refuser(id: number): void {
    this.changerStatut(id, 'refuse');
  }

  private changerStatut(id: number, statut: StatutCompteProfessionnel): void {
    this.comptes.update((liste) =>
      liste.map((compte) => (compte.id === id ? { ...compte, statut } : compte)),
    );
  }
}
