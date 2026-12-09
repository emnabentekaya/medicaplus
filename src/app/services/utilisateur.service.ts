import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Utilisateur } from '../models/utilisateur.model';
import { SupabaseService } from './supabase.service';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

interface ProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: Utilisateur['role'];
  status: Utilisateur['statut'];
  created_at: string;
  doctors: { specialty: string } | null;
}

@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly supabase = inject(SupabaseService);
  private readonly utilisateurs = signal<Utilisateur[]>([]);

  readonly tousLesUtilisateurs = computed(() =>
    [...this.utilisateurs()].sort((a, b) => a.nom.localeCompare(b.nom)),
  );

  async charger(): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, role, status, created_at, doctors(specialty)')
      .in('status', ['actif', 'desactive'])
      .neq('role', 'admin')
      .returns<ProfileRow[]>();

    if (error || !data) {
      this.utilisateurs.set([]);
      return;
    }

    this.utilisateurs.set(
      data.map((row) => ({
        id: row.id,
        nom: `${titleCase.transform(row.firstName)} ${upperCase.transform(row.lastName)}`,
        role: row.role,
        email: row.email,
        telephone: row.phoneNumber,
        dateInscription: row.created_at.slice(0, 10),
        statut: row.status,
        specialiteOuAnalyses: row.doctors?.specialty,
      })),
    );
  }

  /** Admin: deactivate or reactivate an account (patient, doctor or lab). */
  async changerStatut(id: string, statut: Utilisateur['statut']): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({ status: statut })
      .eq('id', id)
      .neq('role', 'admin')
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Le compte n’a pas pu être mis à jour.');
    this.utilisateurs.update((liste) => liste.map((u) => (u.id === id ? { ...u, statut } : u)));
  }
}
