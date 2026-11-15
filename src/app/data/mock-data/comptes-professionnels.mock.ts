import { CompteProfessionnel } from '../../models/compte-professionnel.model';

export const COMPTES_PROFESSIONNELS_MOCK: CompteProfessionnel[] = [
  {
    id: 1,
    type: 'medecin',
    nom: 'Dr Yassine Mejri',
    email: 'yassine.mejri@example.com',
    telephone: '+216 98 112 233',
    specialiteOuAnalyses: 'Endocrinologie',
    dateDemande: '2026-11-02',
    statut: 'en_attente',
  },
  {
    id: 2,
    type: 'medecin',
    nom: 'Dr Ines Baccouche',
    email: 'ines.baccouche@example.com',
    telephone: '+216 97 334 556',
    specialiteOuAnalyses: 'Rhumatologie',
    dateDemande: '2026-11-05',
    statut: 'en_attente',
  },

  {
    id: 4,
    type: 'medecin',
    nom: 'Dr Omar Fendri',
    email: 'omar.fendri@example.com',
    telephone: '+216 95 221 440',
    specialiteOuAnalyses: 'Médecine générale',
    dateDemande: '2026-11-09',
    statut: 'en_attente',
  },
];
