import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL, AUTH_API_ROUTES } from '../config/api.config';
import { SessionUser } from '../models/clinic.models';

export interface PatientRegistration {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthResponse {
  user: SessionUser;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = API_BASE_URL;

  loginPatient(email: string, password: string): Observable<SessionUser> {
    return this.http.post<AuthResponse>(
      this.url(AUTH_API_ROUTES.login),
      { email, password, role: 'PATIENT' },
      { withCredentials: true }
    ).pipe(map((response) => this.patientFrom(response)));
  }

  registerPatient(registration: PatientRegistration): Observable<void> {
    return this.http.post<void>(
      this.url(AUTH_API_ROUTES.registerPatient),
      registration,
      { withCredentials: true }
    );
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(
      this.url(AUTH_API_ROUTES.requestPasswordReset),
      { email },
      { withCredentials: true }
    );
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(
      this.url(AUTH_API_ROUTES.resetPassword),
      { token, newPassword },
      { withCredentials: true }
    );
  }

  currentUser(): Observable<SessionUser> {
    return this.http.get<AuthResponse>(
      this.url(AUTH_API_ROUTES.currentUser),
      { withCredentials: true }
    ).pipe(map((response) => this.patientFrom(response)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(
      this.url(AUTH_API_ROUTES.logout),
      {},
      { withCredentials: true }
    );
  }

  private patientFrom(response: AuthResponse): SessionUser {
    const user = response?.user;
    if (
      !user?.id ||
      !user.email ||
      !user.firstName ||
      !user.lastName ||
      user.role !== 'PATIENT'
    ) {
      throw new Error('Réponse de session patient invalide reçue de l’API.');
    }
    return user;
  }

  private url(path: string): string {
    return this.baseUrl + path;
  }
}