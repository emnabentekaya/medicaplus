import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { appointmentTimestamp, ClinicDataService, dateKey } from '../../../core/data/clinic-data.service';
import { Appointment, Patient } from '../../../core/models/clinic.models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

interface CalendarDay {
  date: Date;
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  isToday: boolean;
}

@Component({
  selector: 'mp-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  private readonly data = inject(ClinicDataService);
  private readonly router = inject(Router);

  private readonly doctorId = this.auth.currentUser?.doctorId ?? '';
  readonly doctorName = this.auth.currentUser?.firstName ?? 'Docteure';
  readonly today = new Date();
  weekStart = this.startOfWeek(this.today);
  weekDays: CalendarDay[] = [];

  constructor() {
    this.refreshWeek();
  }

  get doctorAppointments(): Appointment[] {
    return this.data.appointmentsForDoctor(this.doctorId);
  }

  get todayAppointments(): Appointment[] {
    return this.data.appointmentsForDoctorOn(this.doctorId, dateKey(this.today));
  }

  get patientsCount(): number {
    return this.data.patientsForDoctor(this.doctorId).length;
  }

  get upcomingCount(): number {
    const now = Date.now();
    return this.doctorAppointments.filter((appointment) =>
      appointment.status === 'CONFIRME' && appointmentTimestamp(appointment) > now
    ).length;
  }

  get completedCount(): number {
    return this.doctorAppointments.filter((appointment) => appointment.status === 'TERMINE').length;
  }

  get nextAppointment(): Appointment | null {
    const now = Date.now();
    return this.doctorAppointments.find((appointment) =>
      appointment.status === 'CONFIRME' && appointmentTimestamp(appointment) > now
    ) ?? null;
  }

  get nextPatient(): Patient | undefined {
    return this.nextAppointment ? this.data.patientForAppointment(this.nextAppointment) : undefined;
  }

  get weekLabel(): string {
    const last = new Date(this.weekStart);
    last.setDate(last.getDate() + 6);
    const startLabel = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(this.weekStart);
    const endLabel = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(last);
    return startLabel + ' – ' + endLabel + ' ' + last.getFullYear();
  }

  patientName(appointment: Appointment): string {
    const patient = this.data.patientForAppointment(appointment);
    return patient ? patient.firstName + ' ' + patient.lastName : 'Patient';
  }

  patientInitials(appointment: Appointment): string {
    const patient = this.data.patientForAppointment(appointment);
    return patient ? patient.firstName.charAt(0) + patient.lastName.charAt(0) : 'P';
  }

  appointmentDateLabel(appointment: Appointment): string {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
      .format(new Date(appointment.date + 'T12:00:00'));
  }

  shiftWeek(amount: number): void {
    const next = new Date(this.weekStart);
    next.setDate(next.getDate() + amount * 7);
    this.weekStart = next;
    this.refreshWeek();
  }

  openDay(day: CalendarDay): void {
    void this.router.navigate(['/medecin/planning'], { queryParams: { date: day.key } });
  }

  private refreshWeek(): void {
    const todayKey = dateKey(this.today);
    this.weekDays = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(this.weekStart);
      date.setDate(date.getDate() + index);
      const key = dateKey(date);
      const count = this.data.appointmentsForDoctorOn(this.doctorId, key).length;
      return {
        date,
        key,
        label: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(date).replace('.', ''),
        shortLabel: String(date.getDate()),
        count,
        isToday: key === todayKey
      };
    });
  }

  private startOfWeek(date: Date): Date {
    const monday = new Date(date);
    const day = (monday.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - day);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }
}
