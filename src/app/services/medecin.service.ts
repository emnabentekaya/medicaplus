import { Injectable, inject } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { Medecin } from '../models/medecin.model';
import { SupabaseService } from './supabase.service';

interface ProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  doctors: { specialty: string } | null;
}

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private readonly supabase = inject(SupabaseService);

  getDoctors(): Observable<Medecin[]> {
    return from(
      this.supabase.client
        .from('profiles')
        .select('id, firstName, lastName, email, phoneNumber, doctors(specialty)')
        .eq('role', 'medecin')
        .eq('status', 'actif')
        .returns<ProfileRow[]>(),
    ).pipe(
      map(({ data, error }) => {
        if (error || !data) {
          return [];
        }

        return data.map((row) => ({
          id: row.id,
          prenom: row.firstName,
          nom: row.lastName,
          specialite: row.doctors?.specialty ?? '',
          telephone: row.phoneNumber,
          email: row.email,
        }));
      }),
    );
  }
}
