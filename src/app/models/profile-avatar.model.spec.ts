import {
  DOCTOR_PROFILE_AVATARS,
  isDoctorProfileAvatarUrl,
  isPatientProfileAvatarUrl,
  PATIENT_PROFILE_AVATARS,
} from './profile-avatar.model';

describe('profile avatars', () => {
  it('keeps eight distinct doctor and patient avatar paths', () => {
    expect(DOCTOR_PROFILE_AVATARS).toHaveLength(8);
    expect(PATIENT_PROFILE_AVATARS).toHaveLength(8);
    expect(DOCTOR_PROFILE_AVATARS.map(({ url }) => url)).not.toEqual(
      PATIENT_PROFILE_AVATARS.map(({ url }) => url),
    );
    expect(DOCTOR_PROFILE_AVATARS.every(({ url }) => url.startsWith('/assets/avatars/medecin/'))).toBe(true);
    expect(PATIENT_PROFILE_AVATARS.every(({ url }) => url.startsWith('/assets/avatars/patients/'))).toBe(true);
  });

  it('validates avatars only against the matching role gallery', () => {
    const doctorAvatar = DOCTOR_PROFILE_AVATARS[0].url;
    const patientAvatar = PATIENT_PROFILE_AVATARS[0].url;

    expect(isDoctorProfileAvatarUrl(doctorAvatar)).toBe(true);
    expect(isDoctorProfileAvatarUrl(patientAvatar)).toBe(false);
    expect(isPatientProfileAvatarUrl(patientAvatar)).toBe(true);
    expect(isPatientProfileAvatarUrl(doctorAvatar)).toBe(false);
  });
});
