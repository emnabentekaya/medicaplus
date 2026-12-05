export interface Patient {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  image_url: string | null;
  nombreRendezVous: number;
  prochainRendezVous: string | null;
}
