import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface HoraireMedecin {
  id?: string;
  medecin_id?: string;
  jour_semaine: number;
  heure_debut: string;
  heure_fin: string;
  duree_consultation_min: number;
}

export interface Creneau {
  debut: string;
  fin: string;
  disponible?: boolean;
  statut?: 'disponible' | 'reserve' | 'ferme';
}

export interface RendezVous {
  id?: string;
  medecin_id?: string;
  patient_id?: string;
  date_rdv: string;
  heure_debut: string;
  heure_fin: string;
  statut?: 'confirme' | 'annule' | 'termine';
  feedback?: string | null;
  created_at?: string;
}

export interface MedecinVu {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string;
}

export interface ProfileRendezVous {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface RendezVousMedecin extends RendezVous {
  patient?: ProfileRendezVous | ProfileRendezVous[] | null;
}

export interface RendezVousPatient extends RendezVous {
  medecin?: {
    id?: string;
    profil?: ProfileRendezVous | null;
  } | null;
}

export interface JourDisponibilite {
  date: string;
  libelle: string;
  creneaux: Creneau[];
  disponible: boolean;
}

@Injectable({ providedIn: 'root' })
export class RendezVousService {
  private readonly supabase = inject(SupabaseService);

  // --- CÔTÉ MÉDECIN ---
  async getMesHoraires(): Promise<HoraireMedecin[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('horaires_medecin')
      .select('*')
      .eq('medecin_id', user.id)
      .order('jour_semaine', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async ajouterHoraire(horaire: Omit<HoraireMedecin, 'id' | 'medecin_id'>): Promise<void> {
    const { data: { user } } = await this.supabase.client.auth.getUser();
    if (!user) throw new Error('Non connecté');

    const { error } = await this.supabase.client
      .from('horaires_medecin')
      .insert([{ ...horaire, medecin_id: user.id }]);

    if (error) throw error;
  }

  async supprimerHoraire(id: string): Promise<void> {
    const { error } = await this.supabase.client.from('horaires_medecin').delete().eq('id', id);
    if (error) throw error;
  }

  // --- CÔTÉ PATIENT ---
  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private getJourSemaine(date: Date): number {
    const jour = date.getDay();
    return jour === 0 ? 7 : jour;
  }

  private toTimeString(date: Date): string {
    return date.toTimeString().substring(0, 5);
  }

  private isToday(dateKey: string): boolean {
    const now = new Date();
    return dateKey === this.toDateKey(now);
  }

  private formatJour(date: Date): string {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(date);
  }

  private isConfirmedStatus(value?: string | null): boolean {
    return ['confirme', 'CONFIRME', 'confirmed', 'CONFIRMED'].includes(String(value ?? '').trim().toLowerCase());
  }

  private normalizeStatus(value?: string | null): string {
    return String(value ?? '').trim().toLowerCase();
  }

  private isCancelledStatus(value?: string | null): boolean {
    return ['annule', 'ANNULE', 'cancelled', 'CANCELLED'].includes(String(value ?? '').trim().toLowerCase());
  }

  private isRendezVousUpcoming(rendezVous: RendezVous): boolean {
    const time = String(rendezVous.heure_debut).slice(0, 8);
    const normalizedTime = time.length === 5 ? `${time}:00` : time;
    const appointmentTime = new Date(`${rendezVous.date_rdv}T${normalizedTime}`).getTime();

    return Number.isFinite(appointmentTime)
      && appointmentTime >= Date.now()
      && !this.isCancelledStatus(rendezVous.statut);
  }

  async getProchainsRendezVousPatient(): Promise<RendezVousPatient[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('id, date_rdv, heure_debut, heure_fin, statut, medecin:doctors!rendez_vous_medecin_id_fkey(id, profil:profiles!doctors_id_fkey(id, firstName, lastName))')
      .eq('patient_id', user.id)
      .gte('date_rdv', this.toDateKey(new Date()))
      .order('date_rdv', { ascending: true })
      .order('heure_debut', { ascending: true });

    if (error) throw error;
    return (data || [])
      .filter((rdv: any) => this.isConfirmedStatus(rdv.statut))
      .filter((rdv) => this.isRendezVousUpcoming(rdv as RendezVous)) as RendezVousPatient[];
  }

  async getProchainsRendezVousMedecin(): Promise<RendezVousMedecin[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('*, patient:profiles!rendez_vous_patient_id_fkey(id, firstName, lastName)')
      .eq('medecin_id', user.id)
      .order('date_rdv', { ascending: true })
      .order('heure_debut', { ascending: true });

    if (error) throw error;
    return (data || [])
      .filter((rdv: any) => this.isConfirmedStatus(rdv.statut))
      .filter((rdv) => this.isRendezVousUpcoming(rdv as RendezVous)) as RendezVousMedecin[];
  }

  async getHistoriqueAvecPatient(patientId: string): Promise<RendezVousMedecin[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('*, patient:profiles!rendez_vous_patient_id_fkey(id, firstName, lastName)')
      .eq('medecin_id', user.id)
      .eq('patient_id', patientId)
      .order('date_rdv', { ascending: false })
      .order('heure_debut', { ascending: false });

    if (error) throw error;
    return (data || []) as RendezVousMedecin[];
  }

  async enregistrerFeedback(id: string, feedback: string): Promise<void> {
    const { data: { user } } = await this.supabase.client.auth.getUser();
    if (!user) throw new Error('Non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .update({ feedback })
      .eq('id', id)
      .eq('medecin_id', user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Aucun rendez-vous mis à jour. Vérifiez que ce rendez-vous vous appartient.');
    }
  }

  async getMesMedecins(): Promise<MedecinVu[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('medecin:doctors!rendez_vous_medecin_id_fkey(id, specialty, profil:profiles!doctors_id_fkey(id, firstName, lastName))')
      .eq('patient_id', user.id);

    if (error) throw error;

    const medecins = new Map<string, MedecinVu>();
    for (const rdv of (data || []) as any[]) {
      const medecin = rdv.medecin;
      const profil = medecin?.profil;
      if (!medecin || !profil || medecins.has(medecin.id)) continue;

      medecins.set(medecin.id, {
        id: medecin.id,
        firstName: profil.firstName ?? '',
        lastName: profil.lastName ?? '',
        specialty: medecin.specialty ?? '',
      });
    }

    return Array.from(medecins.values());
  }

  async getHistoriqueAvecMedecin(medecinId: string): Promise<RendezVousPatient[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('id, medecin_id, patient_id, date_rdv, heure_debut, heure_fin, statut, feedback, medecin:doctors!rendez_vous_medecin_id_fkey(id, profil:profiles!doctors_id_fkey(id, firstName, lastName))')
      .eq('patient_id', user.id)
      .eq('medecin_id', medecinId)
      .order('date_rdv', { ascending: false })
      .order('heure_debut', { ascending: false });

    if (error) throw error;
    return (data || []) as RendezVousPatient[];
  }

  async annulerRendezVous(id: string): Promise<void> {
    const { data: { user } } = await this.supabase.client.auth.getUser();
    if (!user) throw new Error('Non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .update({ statut: 'annule' })
      .eq('id', id)
      .eq('patient_id', user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Aucune réservation mise à jour. Vérifiez que cette réservation appartient au patient connecté et que la politique RLS autorise son annulation.');
    }
  }

  async getPlanningSemaine(medecinId: string, dateReference: string, jours = 7): Promise<JourDisponibilite[]> {
    const dateBase = new Date(`${dateReference}T00:00:00`);
    const dateFin = new Date(dateBase);
    dateFin.setDate(dateFin.getDate() + jours);
    const result: JourDisponibilite[] = [];

    const [horairesResult, rdvResult] = await Promise.all([
      this.supabase.client
        .from('horaires_medecin')
        .select('jour_semaine, heure_debut, heure_fin, duree_consultation_min')
        .eq('medecin_id', medecinId),
      this.getCreneauxOccupes(medecinId, dateReference, this.toDateKey(dateFin)),
    ]);

    if (horairesResult.error) throw horairesResult.error;

    const horaires = horairesResult.data ?? [];
    const minutes = (time: string): number => {
      const [h, m] = time.split(':').map(Number);
      return h * 60 + m;
    };
    // Taken ranges per day, in minutes, so overlaps are caught even when the
    // doctor's consultation duration changed after the booking.
    const reservationsParDate = new Map<string, { debut: number; fin: number }[]>();
    for (const rdv of rdvResult) {
      const dateKey = String(rdv.date_rdv);
      if (!reservationsParDate.has(dateKey)) reservationsParDate.set(dateKey, []);
      reservationsParDate.get(dateKey)!.push({ debut: minutes(rdv.heure_debut), fin: minutes(rdv.heure_fin) });
    }

    for (let i = 0; i < jours; i++) {
      const currentDate = new Date(dateBase);
      currentDate.setDate(dateBase.getDate() + i);
      const dateKey = this.toDateKey(currentDate);
      const jourSemaine = this.getJourSemaine(currentDate);
      const slotsDuJour = horaires.filter((horaire: any) => Number(horaire.jour_semaine) === jourSemaine);

      const creneaux: Creneau[] = [];

      if (slotsDuJour.length > 0) {
        const isToday = this.isToday(dateKey);
        const now = new Date();

        for (const horaire of slotsDuJour) {
          let heureActuelle = new Date(`1970-01-01T${horaire.heure_debut}`);
          const heureFin = new Date(`1970-01-01T${horaire.heure_fin}`);
          const duree = Number(horaire.duree_consultation_min);
          const plagesPrises = reservationsParDate.get(dateKey) ?? [];

          while (heureActuelle < heureFin) {
            const debutStr = this.toTimeString(heureActuelle);
            const finCreneau = new Date(heureActuelle.getTime() + duree * 60000);
            const finStr = this.toTimeString(finCreneau);
            const debutMin = minutes(debutStr);
            const finMin = debutMin + duree;
            const estPris = plagesPrises.some((plage) => plage.debut < finMin && plage.fin > debutMin);
            const slotEstPasse = isToday && finCreneau <= now;
            const slotEnCours = isToday && heureActuelle <= now && finCreneau > now;

            if (!slotEstPasse && !slotEnCours && !estPris) {
              creneaux.push({
                debut: debutStr,
                fin: finStr,
                disponible: true,
                statut: 'disponible',
              });
            }

            heureActuelle = finCreneau;
          }
        }
      }

      result.push({
        date: dateKey,
        libelle: this.formatJour(currentDate),
        creneaux,
        disponible: creneaux.some((creneau) => creneau.disponible),
      });
    }

    return result;
  }

  /**
   * Taken (non-cancelled) time ranges of a doctor. Uses a SECURITY DEFINER RPC
   * because RLS hides other patients' appointments; falls back to a direct
   * query if the function has not been created yet.
   */
  private async getCreneauxOccupes(medecinId: string, debut: string, fin: string)
    : Promise<{ date_rdv: string; heure_debut: string; heure_fin: string }[]> {
    const rpc = await this.supabase.client.rpc('creneaux_occupes_medecin', {
      p_medecin_id: medecinId, p_date_debut: debut, p_date_fin: fin,
    });
    if (!rpc.error) return rpc.data ?? [];
    if (rpc.error.code !== 'PGRST202') throw rpc.error;

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('date_rdv, heure_debut, heure_fin, statut')
      .eq('medecin_id', medecinId)
      .gte('date_rdv', debut)
      .lt('date_rdv', fin);
    if (error) throw error;
    return (data ?? []).filter((rdv: any) => !this.isCancelledStatus(rdv.statut));
  }

  async getCreneauxDisponibles(medecinId: string, dateRecherche: string): Promise<Creneau[]> {
    const planning = await this.getPlanningSemaine(medecinId, dateRecherche, 1);
    const jour = planning[0];
    if (!jour) return [];

    return (jour.creneaux || []).filter((creneau) => creneau.disponible).map((creneau) => ({
      debut: creneau.debut,
      fin: creneau.fin,
      disponible: true,
      statut: 'disponible',
    }));
  }

  async reserverCreneau(medecinId: string, dateRdv: string, creneau: Creneau): Promise<void> {
    const { data: { user } } = await this.supabase.client.auth.getUser();
    if (!user) throw new Error('Non connecté');

    const { error } = await this.supabase.client.from('rendez_vous').insert([{
      medecin_id: medecinId,
      patient_id: user.id,
      date_rdv: dateRdv,
      heure_debut: creneau.debut,
      heure_fin: creneau.fin,
      statut: 'confirme',
    }]);

    if (error) throw error;
  }
}