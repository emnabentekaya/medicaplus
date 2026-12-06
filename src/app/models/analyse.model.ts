export type StatutAnalyse = 'a_venir' | 'realisee' | 'resultats_disponibles' | 'annule';

/** Who is looking at an analysis — decides what the detail page lets them do. */
export type RoleAnalyse = 'laboratoire' | 'medecin' | 'patient';

/** One row of `rendez_vous_laboratoire`, enriched with display names. */
export interface Analyse {
  id: string;
  laboratoire_id: string;
  patient_id: string;
  medecin_id: string | null;
  type_analyse: string;
  date_rdv: string;
  heure_debut: string;
  heure_fin: string;
  statut: StatutAnalyse;
  resultat_path: string | null;
  resultat_nom: string | null;
  resultat_publie_le: string | null;
  avis_medecin: string | null;
  avis_le: string | null;
  laboratoireNom: string;
  patientNom: string;
  medecinNom: string;
  medecinSpecialite: string;
}

export const ANALYSE_COLUMNS =
  'id, laboratoire_id, patient_id, medecin_id, type_analyse, date_rdv, heure_debut, heure_fin, statut, '
  + 'resultat_path, resultat_nom, resultat_publie_le, avis_medecin, avis_le';

export const STATUT_ANALYSE_LABELS: Record<StatutAnalyse, string> = {
  a_venir: 'À venir',
  realisee: 'Réalisée — résultat en attente',
  resultats_disponibles: 'Résultats disponibles',
  annule: 'Annulée',
};

export const RESULTAT_TYPES_ACCEPTES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const RESULTAT_TAILLE_MAX = 10 * 1024 * 1024;
