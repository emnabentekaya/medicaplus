import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Etape {
  numero: number;
  titre: string;
  description: string;
}

interface Comparaison {
  avant: string;
  avec: string;
}

interface Espace {
  initiale: string;
  titre: string;
  description: string;
}

interface MembreEquipe {
  nom: string;
  initiales: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly etapes: Etape[] = [
    {
      numero: 1,
      titre: 'Rendez-vous médecin',
      description: 'Le patient choisit un médecin et réserve un créneau libre.',
    },
    {
      numero: 2,
      titre: 'Consultation',
      description: 'Le médecin reçoit le patient et rédige sa fiche de consultation.',
    },
    {
      numero: 3,
      titre: 'Rendez-vous laboratoire',
      description: "Si besoin, le patient réserve un créneau d'analyse au laboratoire.",
    },
    {
      numero: 4,
      titre: 'Résultats',
      description: 'Le laboratoire enregistre les résultats, consultables en ligne.',
    },
    {
      numero: 5,
      titre: 'Avis médical',
      description: 'Le médecin ajoute son avis sur les résultats pour orienter le patient.',
    },
  ];

  protected readonly comparaisons: Comparaison[] = [
    { avant: 'Appels répétés pour obtenir un rendez-vous', avec: 'Rendez-vous en ligne, en quelques clics' },
    { avant: 'Déplacements pour récupérer les résultats', avec: 'Résultats consultables à distance' },
    { avant: 'Informations dispersées et sur papier', avec: 'Données centralisées sur une seule plateforme' },
    { avant: 'Tâches administratives manuelles', avec: 'Automatisation et notifications par email' },
  ];

  protected readonly espaces: Espace[] = [
    {
      initiale: 'P',
      titre: 'Patient',
      description: 'Prend rendez-vous et consulte son historique, ses résultats et les avis médicaux.',
    },
    {
      initiale: 'M',
      titre: 'Médecin',
      description: 'Gère son planning, ses consultations et le suivi de ses patients.',
    },
    {
      initiale: 'L',
      titre: 'Laboratoire',
      description: "Organise les prélèvements et publie les résultats d'analyses.",
    },
    {
      initiale: 'A',
      titre: 'Administrateur',
      description: 'Valide les comptes professionnels et contrôle les accès à la plateforme.',
    },
  ];

  protected readonly equipe: MembreEquipe[] = [
    { nom: 'Emna Ben Tekaya', initiales: 'EBT' },
    { nom: 'Ghofrane Hamdi', initiales: 'GH' },
    { nom: 'Dhiaeddine Mbarki', initiales: 'DM' },
    { nom: 'Mohamed Aziz Trabelsi', initiales: 'MAT' },
  ];
}
