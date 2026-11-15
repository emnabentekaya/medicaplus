import { Injectable } from '@angular/core';
import { Appointment, Patient, PatientSummary } from '../models/clinic.models';
import { createDemoAppointments, DEMO_PATIENTS } from './demo-data';

const PATIENTS_KEY = 'medicaplus.patients.v1';
const APPOINTMENTS_KEY = 'medicaplus.appointments.v2';

export const dateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
};

export const appointmentTimestamp = (appointment: Appointment): number =>
  new Date(appointment.date + 'T' + appointment.time + ':00').getTime();

@Injectable({ providedIn: 'root' })
export class ClinicDataService {
  get patients(): Patient[] {
    return this.readData(PATIENTS_KEY, DEMO_PATIENTS);
  }

  get appointments(): Appointment[] {
    return this.readData(APPOINTMENTS_KEY, createDemoAppointments());
  }

  appointmentsForDoctor(doctorId: string): Appointment[] {
    return this.appointments
      .filter((appointment) => appointment.doctorId === doctorId && appointment.status !== 'ANNULE')
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }

  appointmentsForDoctorOn(doctorId: string, date: string): Appointment[] {
    return this.appointmentsForDoctor(doctorId).filter((appointment) => appointment.date === date);
  }

  patientForAppointment(appointment: Appointment): Patient | undefined {
    return this.patients.find((patient) => patient.id === appointment.patientId);
  }

  patientsForDoctor(doctorId: string): PatientSummary[] {
    const appointments = this.appointmentsForDoctor(doctorId);
    const now = Date.now();
    const summaries = new Map<string, PatientSummary>();
    for (const appointment of appointments) {
      const patient = this.patients.find((entry) => entry.id === appointment.patientId);
      if (!patient) {
        continue;
      }
      const summary = summaries.get(patient.id) ?? {
        patient,
        appointmentCount: 0,
        nextAppointment: null
      };
      summary.appointmentCount += 1;
      if (appointmentTimestamp(appointment) > now &&
        (!summary.nextAppointment ||
          appointmentTimestamp(appointment) < appointmentTimestamp(summary.nextAppointment))) {
        summary.nextAppointment = appointment;
      }
      summaries.set(patient.id, summary);
    }
    return [...summaries.values()].sort((a, b) =>
      a.patient.lastName.localeCompare(b.patient.lastName, 'fr')
    );
  }

  private readData<T>(key: string, seed: T[]): T[] {
    const stored = localStorage.getItem(key);
    if (!stored) {
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
    try {
      return JSON.parse(stored) as T[];
    } catch {
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
  }