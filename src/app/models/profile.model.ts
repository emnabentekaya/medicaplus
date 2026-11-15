export type Role = 'patient' | 'medecin' | 'laboratoire' | 'admin';
export type AccountStatus = 'en_attente' | 'actif' | 'refuse' | 'desactive';

export interface Profile {
  id: string;
  created_at: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  status: AccountStatus;
  role: Role;
}
