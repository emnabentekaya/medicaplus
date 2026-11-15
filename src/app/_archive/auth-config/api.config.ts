export const API_BASE_URL = '/api';

export const AUTH_API_ROUTES = {
  login: '/auth/login',
  registerPatient: '/auth/patients/register',
  requestPasswordReset: '/auth/password/forgot',
  resetPassword: '/auth/password/reset',
  currentUser: '/auth/me',
  logout: '/auth/logout'
} as const;
