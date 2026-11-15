import { Appointment, Patient, UserAccount } from '../models/clinic.models';

const dateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
};

const dateOffset = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dateKey(date);
};

export const DEMO_ACCOUNTS: UserAccount[] = [
  {
    id: 'user-doctor-ghofrane',
    email: 'ghofrane.hamdi@medicaplus.tn',
    password: 'Medica2026!',
    firstName: 'Ghofrane',
    lastName: 'Hamdi',
    phone: '+216 98 234 567',
    role: 'MEDECIN',
    status: 'ACTIVE',
    doctorId: 'doctor-ghofrane',
    specialty: 'Cardiologie',
    professionalId: 'MED-2026-0142'
  },
  {
    id: 'user-doctor-emna',
    email: 'emna.bentekaya@medicaplus.tn',
    password: 'EnAttente2026!',
    firstName: 'Emna',
    lastName: 'Ben Tekaya',
    phone: '+216 22 456 789',
    role: 'MEDECIN',
    status: 'PENDING',
    doctorId: 'doctor-emna',
    specialty: 'Dermatologie',
    professionalId: 'MED-2026-0188'
  }
];

export const DEMO_PATIENTS: Patient[] = [
  { id: 'patient-sami', firstName: 'Sami', lastName: 'Kefi', email: 'sami.kefi@medicaplus.tn', phone: '+216 55 123 456' },
  { id: 'patient-amira', firstName: 'Amira', lastName: 'Ben Salem', email: 'amira.bensalem@example.tn', phone: '+216 24 111 382' },
  { id: 'patient-youssef', firstName: 'Youssef', lastName: 'Mansour', email: 'youssef.mansour@example.tn', phone: '+216 29 445 672' },
  { id: 'patient-lina', firstName: 'Lina', lastName: 'Trabelsi', email: 'lina.trabelsi@example.tn', phone: '+216 55 672 148' },
  { id: 'patient-nour', firstName: 'Nour', lastName: 'Gharbi', email: 'nour.gharbi@example.tn', phone: '+216 20 784 331' },
  { id: 'patient-karim', firstName: 'Karim', lastName: 'Jaziri', email: 'karim.jaziri@example.tn', phone: '+216 98 221 430' },
  { id: 'patient-salma', firstName: 'Salma', lastName: 'Bouzid', email: 'salma.bouzid@example.tn', phone: '+216 23 119 805' },
  { id: 'patient-mohamed', firstName: 'Mohamed', lastName: 'Saidi', email: 'mohamed.saidi@example.tn', phone: '+216 27 607 412' }
];

const appointment = (
  id: string,
  doctorId: string,
  patientId: string,
  dayOffset: number,
  time: string,
  reason: string,
  status: Appointment['status'] = 'CONFIRME'
): Appointment => ({
  id,
  doctorId,
  patientId,
  date: dateOffset(dayOffset),
  time,
  durationMinutes: 30,
  status: status === 'CONFIRME' &&
    new Date(dateOffset(dayOffset) + 'T' + time + ':00').getTime() < Date.now()
    ? 'TERMINE'
    : status,
  reason,
  location: 'Cabinet 2 · Centre Médical MédicaPlus'
});

export const createDemoAppointments = (): Appointment[] => [
  appointment('rdv-01', 'doctor-ghofrane', 'patient-sami', -5, '09:00', 'Consultation de suivi', 'TERMINE'),
  appointment('rdv-02', 'doctor-ghofrane', 'patient-amira', -4, '10:30', 'Consultation cardiologique', 'TERMINE'),
  appointment('rdv-03', 'doctor-ghofrane', 'patient-youssef', -2, '14:00', 'Contrôle annuel', 'TERMINE'),
  appointment('rdv-04', 'doctor-ghofrane', 'patient-lina', -1, '11:15', 'Consultation de suivi', 'TERMINE'),
  appointment('rdv-05', 'doctor-ghofrane', 'patient-sami', 0, '09:30', 'Consultation cardiologique'),
  appointment('rdv-06', 'doctor-ghofrane', 'patient-nour', 0, '11:00', 'Contrôle de tension'),
  appointment('rdv-07', 'doctor-ghofrane', 'patient-karim', 0, '14:30', 'Consultation de suivi'),
  appointment('rdv-08', 'doctor-ghofrane', 'patient-amira', 1, '10:00', 'Consultation cardiologique'),
  appointment('rdv-09', 'doctor-ghofrane', 'patient-salma', 2, '09:45', 'Bilan de contrôle'),
  appointment('rdv-10', 'doctor-ghofrane', 'patient-youssef', 3, '15:00', 'Consultation de suivi'),
  appointment('rdv-11', 'doctor-ghofrane', 'patient-mohamed', 5, '11:30', 'Consultation cardiologique'),
  appointment('rdv-12', 'doctor-ghofrane', 'patient-nour', 7, '08:45', 'Contrôle annuel'),
  appointment('rdv-13', 'doctor-emna', 'patient-lina', 0, '10:00', 'Consultation dermatologique'),
  appointment('rdv-14', 'doctor-emna', 'patient-salma', 1, '13:30', 'Consultation dermatologique')
];