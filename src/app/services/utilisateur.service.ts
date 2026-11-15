import { Injectable, computed, signal } from '@angular/core';
import { Utilisateur } from '../models/utilisateur.model';
import { UTILISATEURS_MOCK } from '../data/mock-data/utilisateurs.mock';
import { CompteProfessionnel } from '../models/compte-professionnel.model';

@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly utilisateurs = signal<Utilisateur[]>(UTILISATEURS_MOCK);

  readonly tousLesUtilisateurs = computed(() =>
    [...this.utilisateurs()].sort((a, b) => a.nom.localeCompare(b.nom)),
  );

  ajouterDepuisCompteProfessionnel(compte: CompteProfessionnel): void {
    const nom = compte.type === 'medecin' ? compte.nom.replace(/^Dr\s+/, '') : compte.nom;

    const nouvelUtilisateur: Utilisateur = {
      id: this.prochainId(),
      nom,
      role: compte.type,
      email: compte.email,
      telephone: compte.telephone,
      dateInscription: new Date().toISOString().slice(0, 10),
      statut: 'actif',
      specialiteOuAnalyses: compte.specialiteOuAnalyses,
    };

    this.utilisateurs.update((liste) => [...liste, nouvelUtilisateur]);
  }

  private prochainId(): number {
    return this.utilisateurs().reduce((max, utilisateur) => Math.max(max, utilisateur.id), 0) + 1;
  }
}
