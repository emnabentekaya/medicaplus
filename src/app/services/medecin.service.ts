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

interface MyProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  doctors: { specialty: string; professionalId: string } | null;
}

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private readonly supabase = inject(SupabaseService);

  async getMyProfile() {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, doctors(specialty, professionalId)')
      .eq('id', user.id)
      .eq('role', 'medecin')
      .single()
      .returns<MyProfileRow>();

    if (error) {
      throw error;
    }

    return data;
  }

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
        if (error) {
          throw error;
        }

        if (!data) {
          throw new Error('La liste des médecins est indisponible.');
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
