export interface Patient {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  nombreRendezVous: number;
  prochainRendezVous: string | null;
}
