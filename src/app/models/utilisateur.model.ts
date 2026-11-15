export type RoleUtilisateur = 'patient' | 'medecin' | 'laboratoire';
export type StatutUtilisateur = 'actif' | 'desactive';

export interface Utilisateur {
  id: string;
  nom: string;
  role: RoleUtilisateur;
  email: string;
  telephone: string;
  dateInscription: string;
  statut: StatutUtilisateur;
  specialiteOuAnalyses?: string;
}
