import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Patient } from '../../../../models/patient.model';
import { PatientService } from '../../../../services/patient.service';
import { RendezVousMedecin, RendezVousService } from '../../../../services/rendez-vous.service';
import { SupabaseService } from '../../../../services/supabase.service';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

@Component({
  selector: 'app-doctor-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DoctorDashboard implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly rdvService = inject(RendezVousService);
  private readonly supabase = inject(SupabaseService);

  protected readonly nomMedecin = signal('');
  protected readonly photoMedecin = signal<string | null>(null);
  protected readonly isDoctorLoading = signal(true);
  protected readonly doctorProfileError = signal(false);
  protected readonly isAppointmentsLoading = signal(true);
  protected readonly appointmentsError = signal(false);
  protected readonly isPatientsLoading = signal(true);
  protected readonly patientsError = signal(false);
  protected readonly patients = signal<Patient[]>([]);
  protected readonly upcomingAppointments = signal<Array<RendezVousMedecin & { patientName: string }>>([]);
  protected readonly appointmentsToday = computed(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
    return this.upcomingAppointments().filter((appointment) => appointment.date_rdv === today).length;
  });

  protected readonly patientsSuivis = computed(() => this.patients().length);

  ngOnInit(): void {
    void this.loadDoctorProfile();
    void this.loadUpcomingAppointments();
    void this.loadPatients();
  }

  protected async loadDoctorProfile(): Promise<void> {
    this.isDoctorLoading.set(true);
    this.doctorProfileError.set(false);
    try {
      const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error('Utilisateur non connecté');

      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('firstName, lastName, image_url')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Profil médecin introuvable.');
      const nom = `${titleCase.transform(data.firstName ?? '')} ${upperCase.transform(data.lastName ?? '')}`.trim();
      this.nomMedecin.set(nom);
      this.photoMedecin.set(data.image_url ?? null);
    } catch (error) {
      console.error('Erreur lors du chargement du profil médecin', error);
      this.doctorProfileError.set(true);
    } finally {
      this.isDoctorLoading.set(false);
    }
  }

  protected async loadUpcomingAppointments(): Promise<void> {
    this.isAppointmentsLoading.set(true);
    this.appointmentsError.set(false);
    try {
      const appointments = await this.rdvService.getProchainsRendezVousMedecin();
      this.upcomingAppointments.set(appointments.map((appointment) => {
        const patient = Array.isArray(appointment.patient)
          ? appointment.patient[0]
          : appointment.patient;
        const patientName = `${titleCase.transform(patient?.firstName ?? '')} ${upperCase.transform(patient?.lastName ?? '')}`.trim();

        return {
          ...appointment,
          patientName: patientName || 'Patient',
        };
      }));
    } catch (error) {
      console.error('Erreur lors du chargement des rendez-vous du médecin', error);
      this.upcomingAppointments.set([]);
      this.appointmentsError.set(true);
    } finally {
      this.isAppointmentsLoading.set(false);
    }
  }

  protected async loadPatients(): Promise<void> {
    this.isPatientsLoading.set(true);
    this.patientsError.set(false);
    try {
      this.patients.set(await firstValueFrom(this.patientService.getPatients()));
    } catch (error) {
      console.error('Erreur lors du chargement des patients du médecin', error);
      this.patients.set([]);
      this.patientsError.set(true);
    } finally {
      this.isPatientsLoading.set(false);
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
