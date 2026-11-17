
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PatientService } from '../../../../services/patient.service';
import { RendezVousMedecin, RendezVousService } from '../../../../services/rendez-vous.service';
import { SupabaseService } from '../../../../services/supabase.service';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

@Component({
  selector: 'app-doctor-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DoctorDashboard implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly rdvService = inject(RendezVousService);
  private readonly supabase = inject(SupabaseService);
  private readonly patients = toSignal(this.patientService.getPatients(), { initialValue: [] });

  protected readonly nomMedecin = signal('Dr');
  protected readonly photoMedecin = signal<string | null>(null);

  protected readonly isDoctorLoading = signal(true);
  protected readonly isAppointmentsLoading = signal(true);

  protected readonly upcomingAppointments = signal<Array<RendezVousMedecin & { patientName: string }>>([]);

  protected readonly nextAppointment = computed(() => this.upcomingAppointments()[0] ?? null);

  protected readonly appointmentsToday = computed(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;

    return this.upcomingAppointments().filter(
      (appointment) => appointment.date_rdv === today
    ).length;
  });

  protected readonly patientsSuivis = computed(() => this.patients().length);

  ngOnInit(): void {
    void this.loadDoctorProfile();
    void this.loadUpcomingAppointments();
  }

  private async loadDoctorProfile(): Promise<void> {
    try {
      const { data: { user } } = await this.supabase.client.auth.getUser();

      if (!user) return;

      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('firstName, lastName, image_url')
        .eq('id', user.id)
        .single();

      if (error || !data) return;

      const nom = `${titleCase.transform(data.firstName ?? '')} ${upperCase.transform(data.lastName ?? '')}`.trim();

      this.nomMedecin.set(nom || 'Dr');
      this.photoMedecin.set(data.image_url || null);

    } catch (error) {
      console.error('Erreur lors du chargement du profil médecin', error);
    } finally {
      this.isDoctorLoading.set(false);
    }
  }

  private async loadUpcomingAppointments(): Promise<void> {
    this.isAppointmentsLoading.set(true);

    try {
      const appointments = await this.rdvService.getProchainsRendezVousMedecin();

      this.upcomingAppointments.set(appointments.map((appointment) => {
        const patient = appointment.patient;

        const patientName = `${titleCase.transform(patient?.firstName ?? '')} ${upperCase.transform(patient?.lastName ?? '')}`.trim();

        return {
          ...appointment,
          patientName: patientName || 'Patient',
        };
      }));

    } catch (error) {
      console.error('Erreur lors du chargement des rendez-vous du médecin', error);
      this.upcomingAppointments.set([]);

    } finally {
      this.isAppointmentsLoading.set(false);
    }
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(new Date(`${date}T00:00:00`));
  }

  formatTime(time: string): string {
    return time.slice(0, 5);
  }
}
