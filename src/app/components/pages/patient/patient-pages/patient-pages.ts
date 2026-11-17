
import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { SupabaseService } from '../../../../services/supabase.service';
import { PatientService } from '../../../../services/patient.service';
import {
  RendezVousService,
  Creneau,
  JourDisponibilite
} from '../../../../services/rendez-vous.service';

// Informations du profil patient
interface MonProfil {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  image_url: string | null;
}

// Informations des médecins
interface DoctorProfileRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  doctors:
    | { specialty: string | null }
    | { specialty: string | null }[]
    | null;
}

interface DoctorOption {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string;
}

interface AvatarPatient {
  nom: string;
  url: string;
}

@Component({
  selector: 'app-patient-pages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-pages.html',
  styleUrl: './patient-pages.scss'
})
export class PatientPages implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly supabase = inject(SupabaseService);
  private readonly rdvService = inject(RendezVousService);
  private readonly patientService = inject(PatientService);

  readonly today = this.toLocalDateKey(new Date());

  // Avatars réalistes des patients
  avatarsPatients: AvatarPatient[] = [
  { nom: 'Patient homme 1', url: '/assets/avatars/patients/patient-01-homme.png' },
  { nom: 'Patiente femme 1', url: '/assets/avatars/patients/patient-02-femme.png' },
  { nom: 'Patient homme 2', url: '/assets/avatars/patients/patient-03-homme.png' },
  { nom: 'Patiente femme 2', url: '/assets/avatars/patients/patient-04-femme.png' },
  { nom: 'Patiente avec hijab', url: '/assets/avatars/patients/patient-05-femme-hijab.png' },
  { nom: 'Patient homme 3', url: '/assets/avatars/patients/patient-06-homme.png' },
  { nom: 'Patiente femme 3', url: '/assets/avatars/patients/patient-07-femme.png' },
  { nom: 'Patient homme 4', url: '/assets/avatars/patients/patient-08-homme.png' }
];
  

  showAvatarGallery = signal(false);

  // Page actuelle
  page = signal('');

  // Profil du patient
  profil = signal<MonProfil | null>(null);
  isProfilLoading = signal(false);

  // Modification du profil
  isEditing = signal(false);
  isSaving = signal(false);

  editFirstName = signal('');
  editLastName = signal('');
  editPhoneNumber = signal('');

  messageProfil = signal('');
  erreurProfil = signal('');

  // Gestion de la photo
  isUploadingPhoto = signal(false);
  photoInput: HTMLInputElement | null = null;

  // Gestion des rendez-vous
  medecins = signal<DoctorOption[]>([]);
  medecinSelectionne = signal('');
  dateSelectionnee = signal('');
  medecinRecherche = signal('');

  creneauxDisponibles = signal<Creneau[]>([]);
  planningSemaine = signal<JourDisponibilite[]>([]);

  isSearching = signal(false);
  messageSucces = signal('');

  // Filtrer les médecins
  filteredMedecins = computed(() => {
    const query = this.medecinRecherche().trim().toLowerCase();

    if (!query) {
      return this.medecins();
    }

    return this.medecins().filter(medecin => {
      const nom =
        `${medecin.firstName} ${medecin.lastName}`.toLowerCase();

      const specialite = medecin.specialty.toLowerCase();

      return nom.includes(query) || specialite.includes(query);
    });
  });

  constructor() {
    this.route.data.subscribe(data => {
      this.page.set(data['page']);
    });
  }

  // Initialisation
  ngOnInit() {
    if (this.page() === 'rendez-vous') {
      this.chargerMedecins();
    }

    if (this.page() === 'profil') {
      this.chargerProfil();
    }
  }

  // Charger le profil du patient
  async chargerProfil() {
    this.isProfilLoading.set(true);

    try {
      const data = await this.patientService.getMyProfile();
      this.profil.set(data as MonProfil);
    } catch (error) {
      console.error('Erreur lors du chargement du profil :', error);
      this.profil.set(null);
    } finally {
      this.isProfilLoading.set(false);
    }
  }

  // Charger les médecins actifs
  async chargerMedecins() {
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('id, firstName, lastName, doctors!left(specialty)')
        .eq('role', 'medecin')
        .eq('status', 'actif');

      if (error) {
        throw error;
      }

      this.medecins.set(
        ((data ?? []) as DoctorProfileRow[]).map(profile => {
          const doctor = Array.isArray(profile.doctors)
            ? profile.doctors[0]
            : profile.doctors;

          return {
            id: profile.id,
            firstName: profile.firstName ?? '',
            lastName: profile.lastName ?? '',
            specialty: doctor?.specialty ?? ''
          };
        })
      );
    } catch (error) {
      console.error('Erreur lors du chargement des médecins :', error);
      this.medecins.set([]);
    }
  }

  // Convertir une date au format YYYY-MM-DD
  private toLocalDateKey(date: Date): string {
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
  }

  // Rechercher les créneaux disponibles
  async chercherCreneaux() {
    if (!this.medecinSelectionne()) {
      this.creneauxDisponibles.set([]);
      this.planningSemaine.set([]);
      return;
    }

    const dateRecherche = this.dateSelectionnee() || this.today;

    this.dateSelectionnee.set(dateRecherche);
    this.isSearching.set(true);
    this.messageSucces.set('');

    try {
      const planning = await this.rdvService.getPlanningSemaine(
        this.medecinSelectionne(),
        dateRecherche,
        7
      );

      this.planningSemaine.set(planning);

      const jourSelectionne =
        planning.find(jour => jour.date === dateRecherche) ?? planning[0];

      this.creneauxDisponibles.set(
        (jourSelectionne?.creneaux ?? [])
          .filter(creneau => creneau.disponible)
      );
    } catch (error) {
      console.error('Erreur lors de la recherche des créneaux :', error);
      this.creneauxDisponibles.set([]);
      this.planningSemaine.set([]);
    } finally {
      this.isSearching.set(false);
    }
  }

  // Réserver un rendez-vous
  async reserver(creneau: Creneau) {
    if (!confirm(
      `Confirmer le rendez-vous de ${creneau.debut} à ${creneau.fin} ?`
    )) {
      return;
    }

    try {
      await this.rdvService.reserverCreneau(
        this.medecinSelectionne(),
        this.dateSelectionnee(),
        creneau
      );

      this.messageSucces.set(
        `Rendez-vous confirmé le ${this.dateSelectionnee()} à ${creneau.debut} !`
      );

      await this.chercherCreneaux();
    } catch (error) {
      console.error('Erreur lors de la réservation :', error);
      alert('Erreur lors de la réservation.');
    }
  }

  // Titre de la page
  get title(): string {
    return this.page() === 'rendez-vous'
      ? 'Prendre rendez-vous'
      : 'Mon espace';
  }

  // Description de la page
  get description(): string {
    return this.page() === 'rendez-vous'
      ? 'Choisissez un médecin, une date et consultez les créneaux disponibles ou indisponibles.'
      : '';
  }

  // Activer le mode modification
  commencerModification() {
    const p = this.profil();

    if (!p) {
      return;
    }

    this.editFirstName.set(p.firstName ?? '');
    this.editLastName.set(p.lastName ?? '');
    this.editPhoneNumber.set(p.phoneNumber ?? '');

    this.messageProfil.set('');
    this.erreurProfil.set('');

    this.isEditing.set(true);
  }

  // Annuler la modification
  annulerModification() {
    this.isEditing.set(false);
    this.erreurProfil.set('');
    this.messageProfil.set('');
  }

  // Enregistrer les modifications du profil
  async enregistrerProfil() {
    const firstName = this.editFirstName().trim();
    const lastName = this.editLastName().trim();
    const phoneNumber = this.editPhoneNumber().trim();

    if (!firstName || !lastName || !phoneNumber) {
      this.erreurProfil.set('Veuillez remplir tous les champs.');
      return;
    }

    this.isSaving.set(true);
    this.erreurProfil.set('');
    this.messageProfil.set('');

    try {
      const data = await this.patientService.updateMyProfile(
        firstName,
        lastName,
        phoneNumber
      );

      this.profil.set(data as MonProfil);
      this.isEditing.set(false);
      this.messageProfil.set('Votre profil a été mis à jour.');
    } catch (error: any) {
      console.error(
        'Erreur lors de la modification du profil :',
        error
      );

      console.error(
        'Détails de l’erreur :',
        JSON.stringify(error, null, 2)
      );

      this.erreurProfil.set(
        error?.message
          ? `Erreur : ${error.message}`
          : 'Erreur lors de la modification du profil.'
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  // Upload/suppression de photo personnelle désactivés (nécessitent des policies RLS Storage)
  // ouvrirSelectionPhoto(input: HTMLInputElement) {
  //   input.click();
  // }

  // async changerPhoto(event: Event) {
  //   const input = event.target as HTMLInputElement;
  //   const file = input.files?.[0];

  //   if (!file) {
  //     return;
  //   }

  //   this.isUploadingPhoto.set(true);
  //   this.erreurProfil.set('');
  //   this.messageProfil.set('');

  //   try {
  //     const imageUrl =
  //       await this.patientService.uploadProfilePhoto(file);

  //     this.profil.update(p =>
  //       p ? { ...p, image_url: imageUrl } : p
  //     );

  //     this.messageProfil.set('Photo de profil mise à jour.');
  //   } catch (error: any) {
  //     console.error('Erreur lors de l’ajout de la photo :', error);

  //     this.erreurProfil.set(
  //       error?.message || 'Erreur lors de l’ajout de la photo.'
  //     );
  //   } finally {
  //     this.isUploadingPhoto.set(false);
  //     input.value = '';
  //   }
  // }

  // async supprimerPhoto() {
  //   if (!confirm('Voulez-vous supprimer votre photo de profil ?')) {
  //     return;
  //   }

  //   this.isUploadingPhoto.set(true);
  //   this.erreurProfil.set('');
  //   this.messageProfil.set('');

  //   try {
  //     await this.patientService.deleteProfilePhoto();

  //     this.profil.update(p =>
  //       p ? { ...p, image_url: null } : p
  //     );

  //     this.messageProfil.set('Photo supprimée.');
  //   } catch (error: any) {
  //     console.error('Erreur lors de la suppression de la photo :', error);

  //     this.erreurProfil.set(
  //       error?.message || 'Erreur lors de la suppression de la photo.'
  //     );
  //   } finally {
  //     this.isUploadingPhoto.set(false);
  //   }
  // }

  // Choisir un avatar patient enregistré dans les assets
  async choisirAvatar(avatarUrl: string) {
    this.isUploadingPhoto.set(true);
    this.erreurProfil.set('');
    this.messageProfil.set('');

    try {
      await this.patientService.selectAvatar(avatarUrl);

      this.profil.update(p =>
        p ? { ...p, image_url: avatarUrl } : p
      );

      this.showAvatarGallery.set(false);
      this.messageProfil.set('Avatar sélectionné avec succès.');
    } catch (error: any) {
      console.error('Erreur lors du choix de l’avatar :', error);

      this.erreurProfil.set(
        error?.message || 'Impossible de sélectionner cet avatar.'
      );
    } finally {
      this.isUploadingPhoto.set(false);
    }
  }
}
