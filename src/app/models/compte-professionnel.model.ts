export type TypeCompteProfessionnel = 'medecin' | 'laboratoire';
export type StatutCompteProfessionnel = 'en_attente' | 'valide' | 'refuse';

export interface CompteProfessionnel {
  id: number;
  type: TypeCompteProfessionnel;
  nom: string;
  email: string;
  telephone: string;
  specialiteOuAnalyses: string;
  dateDemande: string;
  statut: StatutCompteProfessionnel;
}
