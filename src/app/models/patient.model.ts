export interface Patient {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  nombreRendezVous: number;
  prochainRendezVous: string | null;
}
