
import { Component, signal, inject, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../../../services/supabase.service';
import { PatientService } from '../../../../services/patient.service';
import { PATIENT_PROFILE_AVATARS } from '../../../../models/profile-avatar.model';
import { RendezVousService, Creneau, JourDisponibilite } from '../../../../services/rendez-vous.service';
import { distinctUntilChanged, map } from 'rxjs';

interface MonProfil {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  image_url: string | null;
}

interface DoctorProfileRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  doctors: { specialty: string | null } | { specialty: string | null }[] | null;
}

interface DoctorOption {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');
}

@Component({
  selector: 'app-patient-pages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-pages.html',
  styleUrl: './patient-pages.scss'
})
export class PatientPages {
  private readonly route = inject(ActivatedRoute);
  private readonly supabase = inject(SupabaseService);
  private readonly rdvService = inject(RendezVousService);
  private readonly patientService = inject(PatientService);
  readonly today = this.toLocalDateKey(new Date());

  page = signal('');

  profil = signal<MonProfil | null>(null);
  isProfilLoading = signal(false);
  profilError = signal(false);
  isEditingProfile = signal(false);
  isSavingProfile = signal(false);
  isSavingAvatar = signal(false);
  showAvatarGallery = signal(false);
  editFirstName = signal('');
  editLastName = signal('');
  editPhoneNumber = signal('');
  profileSaveError = signal('');
  profileSaveMessage = signal('');
  readonly avatars = PATIENT_PROFILE_AVATARS;

  medecins = signal<DoctorOption[]>([]);
  medecinSelectionne = signal<string>('');
  dateSelectionnee = signal<string>(this.today);
  medecinRecherche = signal<string>('');
  creneauxDisponibles = signal<Creneau[]>([]);
  planningSemaine = signal<JourDisponibilite[]>([]);
  isSearching = signal(false);
  planningError = signal(false);
  doctorLoadState = signal<'loading' | 'ready' | 'error'>('loading');
  creneauAConfirmer = signal<Creneau | null>(null);
  isBooking = signal(false);
  bookingError = signal('');
  messageSucces = signal('');
  private planningRequestId = 0;

  filteredMedecins = computed(() => {
    const query = normalizeSearch(this.medecinRecherche().trim());
    if (!query) {
      return this.medecins();
    }

    return this.medecins().filter((medecin) => {
      const nom = normalizeSearch(`${medecin.firstName} ${medecin.lastName}`);
      const specialite = normalizeSearch(medecin.specialty);
      return nom.includes(query) || specialite.includes(query);
    });
  });

  constructor() {
    this.route.data
      .pipe(
        map((data) => String(data['page'] ?? '')),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.page.set(page);
        if (page === 'rendez-vous') {
          void this.chargerMedecins();
        } else if (page === 'profil') {
          this.planningRequestId += 1;
          this.isSearching.set(false);
          void this.chargerProfil();
        } else {
          this.planningRequestId += 1;
          this.isSearching.set(false);
        }
      });
  }

  async chargerProfil() {
    this.isProfilLoading.set(true);
    this.profilError.set(false);
    try {
      const data = await this.patientService.getMyProfile();
      this.profil.set(data as MonProfil);
    } catch (error) {
      console.error('Erreur lors du chargement du profil', error);
      this.profil.set(null);
      this.profilError.set(true);
    } finally {
      this.isProfilLoading.set(false);
    }
  }

  commencerModificationProfil(): void {
    const profile = this.profil();
    if (!profile) return;

    this.editFirstName.set(profile.firstName ?? '');
    this.editLastName.set(profile.lastName ?? '');
    this.editPhoneNumber.set(profile.phoneNumber ?? '');
    this.profileSaveError.set('');
    this.profileSaveMessage.set('');
    this.isEditingProfile.set(true);
  }

  annulerModificationProfil(): void {
    this.isEditingProfile.set(false);
    this.profileSaveError.set('');
  }

  async enregistrerProfil(): Promise<void> {
    const firstName = this.editFirstName().trim();
    const lastName = this.editLastName().trim();
    const phoneNumber = this.editPhoneNumber().trim();

    if (!firstName || !lastName || !phoneNumber) {
      this.profileSaveError.set('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    this.isSavingProfile.set(true);
    this.profileSaveError.set('');
    this.profileSaveMessage.set('');
    try {
      const updated = await this.patientService.updateMyProfile(firstName, lastName, phoneNumber);
      this.profil.set(updated as MonProfil);
      this.isEditingProfile.set(false);
      this.profileSaveMessage.set('Votre profil a été mis à jour.');
    } catch (error) {
      console.error('Erreur lors de la modification du profil patient', error);
      this.profileSaveError.set('La modification du profil a échoué. Réessayez.');
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  async choisirAvatar(avatarUrl: string): Promise<void> {
    this.isSavingAvatar.set(true);
    this.profileSaveError.set('');
    this.profileSaveMessage.set('');
    try {
      await this.patientService.selectAvatar(avatarUrl);
      this.profil.update((profile) => profile ? { ...profile, image_url: avatarUrl } : profile);
      this.showAvatarGallery.set(false);
      this.profileSaveMessage.set('Votre avatar a été enregistré.');
    } catch (error) {
      console.error('Erreur lors de la sélection de l’avatar patient', error);
      this.profileSaveError.set('La sélection de l’avatar a échoué. Réessayez.');
    } finally {
      this.isSavingAvatar.set(false);
    }
  }

  async chargerMedecins() {
    if (this.doctorLoadState() === 'ready') {
      return;
    }

    this.doctorLoadState.set('loading');
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('id, firstName, lastName, doctors!left(specialty)')
        .eq('role', 'medecin')
        .eq('status', 'actif')
        .order('firstName', { ascending: true });

      if (error) throw error;
      this.medecins.set(((data ?? []) as DoctorProfileRow[]).map((profile) => {
        const doctor = Array.isArray(profile.doctors) ? profile.doctors[0] : profile.doctors;
        return {
          id: profile.id,
          firstName: profile.firstName ?? '',
          lastName: profile.lastName ?? '',
          specialty: doctor?.specialty ?? '',
        };
      }));
      this.doctorLoadState.set('ready');
    } catch (error) {
      console.error('Erreur lors du chargement des médecins', error);
      this.medecins.set([]);
      this.doctorLoadState.set('error');
    }
  }

  planningInputChanged(): void {
    this.messageSucces.set('');
    this.bookingError.set('');
    this.creneauAConfirmer.set(null);
    void this.chercherCreneaux();
  }

  private toLocalDateKey(date: Date): string {
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  async chercherCreneaux() {
    const requestId = ++this.planningRequestId;
    if (!this.medecinSelectionne()) {
      this.creneauxDisponibles.set([]);
      this.planningSemaine.set([]);
      this.planningError.set(false);
      this.isSearching.set(false);
      return;
    }

    const dateRecherche = this.dateSelectionnee() || this.today;
    this.dateSelectionnee.set(dateRecherche);
    this.isSearching.set(true);
    this.planningError.set(false);

    try {
      const planning = await this.rdvService.getPlanningSemaine(this.medecinSelectionne(), dateRecherche, 7);
      if (requestId !== this.planningRequestId) return;
      this.planningSemaine.set(planning);

      const jourSelectionne = planning.find((jour) => jour.date === dateRecherche) ?? planning[0];
      this.creneauxDisponibles.set((jourSelectionne?.creneaux ?? []).filter((creneau) => creneau.disponible));
    } catch (error) {
      if (requestId !== this.planningRequestId) return;
      console.error('Erreur lors du chargement des disponibilités', error);
      this.creneauxDisponibles.set([]);
      this.planningSemaine.set([]);
      this.planningError.set(true);
    } finally {
      if (requestId === this.planningRequestId) {
        this.isSearching.set(false);
      }
    }
  }

  choisirCreneau(creneau: Creneau): void {
    this.creneauAConfirmer.set(creneau);
    this.bookingError.set('');
  }

  annulerChoixCreneau(): void {
    if (this.isBooking()) return;
    this.creneauAConfirmer.set(null);
  }

  async confirmerReservation(): Promise<void> {
    const creneau = this.creneauAConfirmer();
    if (!creneau || this.isBooking()) return;

    this.isBooking.set(true);
    this.bookingError.set('');
    try {
      await this.rdvService.reserverCreneau(this.medecinSelectionne(), this.dateSelectionnee(), creneau);
      this.messageSucces.set(
        `Votre rendez-vous du ${this.formatDateKey(this.dateSelectionnee())} à ${creneau.debut} est confirmé.`,
      );
      this.creneauAConfirmer.set(null);
      await this.chercherCreneaux();
    } catch (error) {
      console.error('Erreur lors de la réservation', error);
      // 23P01 = exclusion constraint: someone booked an overlapping slot first.
      const taken = (error as { code?: string } | null)?.code === '23P01';
      this.bookingError.set(taken
        ? 'Ce créneau vient d’être réservé par un autre patient. Choisissez un autre horaire.'
        : 'La réservation n’a pas abouti. Le créneau a peut-être déjà été pris. Réessayez.');
      if (taken) {
        this.creneauAConfirmer.set(null);
        await this.chercherCreneaux();
      }
    } finally {
      this.isBooking.set(false);
    }
  }

  formatDateKey(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${value}T00:00:00`));
  }

  get title(): string {
    switch (this.page()) {
      case 'rendez-vous':
        return 'Prendre rendez-vous';
      case 'profil':
        return 'Mon profil';
      default:
        return 'Mon espace';
    }
  }

  get description(): string {
    switch (this.page()) {
      case 'rendez-vous':
        return 'Choisissez un médecin, une date et un horaire qui vous conviennent.';
      case 'profil':
        return 'Consultez les coordonnées associées à votre compte.';
      default:
        return '';
    }
  }
}
