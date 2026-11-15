export type TypeCompteProfessionnel = 'medecin' | 'laboratoire';
export type StatutCompteProfessionnel = 'en_attente' | 'actif' | 'refuse' | 'desactive';

export interface CompteProfessionnel {
  id: string;
  type: TypeCompteProfessionnel;
  nom: string;
  email: string;
  telephone: string;
  specialiteOuAnalyses: string;
  dateDemande: string;
  statut: StatutCompteProfessionnel;
}
