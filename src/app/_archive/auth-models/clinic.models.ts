export type AccountRole = 'MEDECIN' | 'PATIENT';
export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED';
export type AppointmentStatus = 'CONFIRME' | 'TERMINE' | 'ANNULE';

export interface UserAccount {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: AccountRole;
  status: AccountStatus;
  doctorId?: string;
  specialty?: string;
  professionalId?: string;
}

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AccountRole;
  doctorId?: string;
  specialty?: string;
}
