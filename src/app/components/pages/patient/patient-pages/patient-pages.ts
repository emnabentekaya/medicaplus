
// import { Component, signal } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';

// @Component({
//   selector: 'app-patient-pages',
//   standalone: true,
//   templateUrl: './patient-pages.html',
//   styleUrl: './patient-pages.scss'
// })
// export class PatientPages {

//   page = signal('');

//   constructor(private route: ActivatedRoute) {
//     this.route.data.subscribe(data => {
//       this.page.set(data['page']);
//     });
//   }

//   get title(): string {
//     const titles: Record<string, string> = {
//       'rendez-vous': 'Mes rendez-vous',
//       'consultations': 'Mes consultations',
//       'resultats': 'Mes résultats médicaux',
//       'profil': 'Mon profil'
//     };

//     return titles[this.page()] || 'Mon espace';
//   }

//   get description(): string {
//     const descriptions: Record<string, string> = {
//       'rendez-vous': 'Consultez et gérez vos rendez-vous médicaux.',
//       'consultations': 'Retrouvez votre historique de consultations.',
//       'resultats': 'Consultez vos résultats d’analyses médicales.',
//       'profil': 'Consultez vos informations personnelles.'
//     };

//     return descriptions[this.page()] || '';
//   }
// }
import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../../../services/supabase.service';
import { PatientService } from '../../../../services/patient.service';
import { RendezVousService, Creneau, JourDisponibilite } from '../../../../services/rendez-vous.service';

interface MonProfil {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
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

  page = signal('');

  profil = signal<MonProfil | null>(null);
  isProfilLoading = signal(false);

  medecins = signal<DoctorOption[]>([]);
  medecinSelectionne = signal<string>('');
  dateSelectionnee = signal<string>('');
  medecinRecherche = signal<string>('');
  creneauxDisponibles = signal<Creneau[]>([]);
  planningSemaine = signal<JourDisponibilite[]>([]);
  isSearching = signal(false);
  messageSucces = signal('');

  filteredMedecins = computed(() => {
    const query = this.medecinRecherche().trim().toLowerCase();
    if (!query) {
      return this.medecins();
    }

    return this.medecins().filter((medecin) => {
      const nom = `${medecin.firstName} ${medecin.lastName}`.toLowerCase();
      const specialite = medecin.specialty.toLowerCase();
      return nom.includes(query) || specialite.includes(query);
    });
  });

  constructor() {
    this.route.data.subscribe(data => this.page.set(data['page']));
  }

  ngOnInit() {
    if (this.page() === 'rendez-vous') {
      this.chargerMedecins();
    }
    if (this.page() === 'profil') {
      this.chargerProfil();
    }
  }

  async chargerProfil() {
    this.isProfilLoading.set(true);
    try {
      const data = await this.patientService.getMyProfile();
      this.profil.set(data as MonProfil);
    } catch (error) {
      console.error('Erreur lors du chargement du profil', error);
      this.profil.set(null);
    } finally {
      this.isProfilLoading.set(false);
    }
  }

  async chargerMedecins() {
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('id, firstName, lastName, doctors!left(specialty)')
        .eq('role', 'medecin')
        .eq('status', 'actif');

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
    } catch (error) {
      console.error('Erreur lors du chargement des médecins', error);
      this.medecins.set([]);
    }
  }

  private toLocalDateKey(date: Date): string {
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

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
      const planning = await this.rdvService.getPlanningSemaine(this.medecinSelectionne(), dateRecherche, 7);
      this.planningSemaine.set(planning);

      const jourSelectionne = planning.find((jour) => jour.date === dateRecherche) ?? planning[0];
      this.creneauxDisponibles.set((jourSelectionne?.creneaux ?? []).filter((creneau) => creneau.disponible));
    } catch (e) {
      console.error(e);
      this.creneauxDisponibles.set([]);
      this.planningSemaine.set([]);
    } finally {
      this.isSearching.set(false);
    }
  }

  async reserver(creneau: Creneau) {
    if (!confirm(`Confirmer le rendez-vous de ${creneau.debut} à ${creneau.fin} ?`)) return;

    try {
      await this.rdvService.reserverCreneau(this.medecinSelectionne(), this.dateSelectionnee(), creneau);
      this.messageSucces.set(`Rendez-vous confirmé le ${this.dateSelectionnee()} à ${creneau.debut} !`);
      await this.chercherCreneaux();
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la réservation.');
    }
  }

  get title(): string { return this.page() === 'rendez-vous' ? 'Prendre rendez-vous' : 'Mon espace'; }
  get description(): string { return this.page() === 'rendez-vous' ? 'Choisissez un médecin, une date et consultez les créneaux disponibles ou indisponibles.' : ''; }
}