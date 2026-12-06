export const PATIENT_PROFILE_AVATARS = [
  { nom: 'Homme 1', url: '/assets/avatars/patients/patient-01-homme.png' },
  { nom: 'Femme 1', url: '/assets/avatars/patients/patient-02-femme.png' },
  { nom: 'Homme 2', url: '/assets/avatars/patients/patient-03-homme.png' },
  { nom: 'Femme 2', url: '/assets/avatars/patients/patient-04-femme.png' },
  { nom: 'Femme avec hijab', url: '/assets/avatars/patients/patient-05-femme-hijab.png' },
  { nom: 'Homme 3', url: '/assets/avatars/patients/patient-06-homme.png' },
  { nom: 'Femme 3', url: '/assets/avatars/patients/patient-07-femme.png' },
  { nom: 'Homme 4', url: '/assets/avatars/patients/patient-08-homme.png' },
] as const;

export const DOCTOR_PROFILE_AVATARS = [
  { nom: 'Homme 1', url: '/assets/avatars/medecin/medecin-01-homme.png' },
  { nom: 'Femme 1', url: '/assets/avatars/medecin/medecin-02-femme.png' },
  { nom: 'Homme 2', url: '/assets/avatars/medecin/medecin-03-homme.png' },
  { nom: 'Femme 2', url: '/assets/avatars/medecin/medecin-04-femme.png' },
  { nom: 'Femme avec hijab', url: '/assets/avatars/medecin/medecin-05-femme-hijab.png' },
  { nom: 'Homme 3', url: '/assets/avatars/medecin/medecin-06-homme.png' },
  { nom: 'Femme 3', url: '/assets/avatars/medecin/medecin-07-femme.png' },
  { nom: 'Homme 4', url: '/assets/avatars/medecin/medecin-08-homme.png' },
] as const;

export function isPatientProfileAvatarUrl(value: string): boolean {
  return PATIENT_PROFILE_AVATARS.some((avatar) => avatar.url === value);
}

export function isDoctorProfileAvatarUrl(value: string): boolean {
  return DOCTOR_PROFILE_AVATARS.some((avatar) => avatar.url === value);
}
