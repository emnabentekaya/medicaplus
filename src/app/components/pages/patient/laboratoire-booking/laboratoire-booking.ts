import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../../../services/supabase.service';
import { calculerCreneauxLaboratoire, CreneauLaboratoire, HoraireLaboratoire } from '../../../../utils/laboratoire';

interface LaboratoireOption { id: string; nom: string; analyses_proposees: string[] }
type Slot = CreneauLaboratoire;

@Component({
  selector: 'app-laboratoire-booking',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="booking">
      <header><span>Rendez-vous</span><h1>Réserver une analyse</h1><p>Choisissez un laboratoire, une analyse et un créneau disponible.</p></header>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="success" role="status">{{ success() }}</p> }
      @if (loadingLabs()) { <p role="status">Chargement des laboratoires…</p> }
      @else if (!labs().length) { <p>Aucun laboratoire validé n’est disponible pour le moment.</p> }
      @else {
        <label>Laboratoire
          <select [(ngModel)]="labId" (ngModelChange)="laboratoryChanged()">
            <option value="">Choisir un laboratoire</option>
            @for (lab of labs(); track lab.id) { <option [value]="lab.id">{{ lab.nom }}</option> }
          </select>
        </label>
        <label>Analyse
          <select [(ngModel)]="analysis" (ngModelChange)="selectionChanged()">
            <option value="">Choisir une analyse</option>
            @for (item of selectedLab()?.analyses_proposees ?? []; track item) { <option [value]="item">{{ item }}</option> }
          </select>
        </label>
        <label>Date souhaitée
          <input type="date" [min]="today" [(ngModel)]="date" (ngModelChange)="dateChanged()" />
        </label>
        @if (loadingSlots()) { <p role="status">Recherche des créneaux…</p> }
        @else if (labId && analysis && date && !error() && !slots().length) { <p>Aucun créneau disponible à cette date. Essayez un autre jour.</p> }
        @if (slots().length) {
          <fieldset><legend>Créneaux disponibles</legend><div class="slots">
            @for (slot of slots(); track slot.debut) {
              <button type="button" [class.selected]="slot.debut === chosen()?.debut" (click)="choose(slot)">{{ slot.debut }} – {{ slot.fin }}</button>
            }
          </div></fieldset>
          <button type="button" class="submit" [disabled]="!chosen() || booking()" (click)="book()">{{ booking() ? 'Réservation…' : 'Confirmer le rendez-vous' }}</button>
        }
      }
    </section>`,
  styles: [`.booking{max-width:48rem;margin:1rem auto;background:#fff;border:1px solid #e1ebe7;border-radius:1rem;padding:clamp(1rem,4vw,2.5rem);display:grid;gap:1rem;color:#183c35}.booking header span{color:#07806b;font-weight:700}.booking h1{margin:.35rem 0}.booking header p{color:#617b73}.booking label{display:grid;gap:.45rem;font-weight:600}.booking select,.booking input{width:100%;padding:.8rem;border:1px solid #cbdad5;border-radius:.55rem;background:#fff;font:inherit}.booking fieldset{border:1px solid #dce8e3;border-radius:.7rem;padding:1rem}.slots{display:flex;flex-wrap:wrap;gap:.6rem}.slots button{padding:.65rem .85rem;border:1px solid #bdd1ca;border-radius:.5rem;background:#f8fbfa;cursor:pointer}.slots button.selected,.submit{background:#087f69;color:white;border-color:#087f69}.submit{border:0;border-radius:.6rem;padding:.85rem;font-weight:700;cursor:pointer}.submit:disabled{opacity:.55;cursor:not-allowed}.error{color:#a21d27}.success{color:#176b43}`],
})
export class LaboratoireBooking {
  private readonly supabase = inject(SupabaseService);
  protected readonly labs = signal<LaboratoireOption[]>([]);
  protected readonly slots = signal<Slot[]>([]);
  protected readonly loadingLabs = signal(true);
  protected readonly loadingSlots = signal(false);
  protected readonly booking = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly today = this.dateKey(new Date());
  protected labId = '';
  protected analysis = '';
  protected date = this.today;
  protected chosen = signal<Slot | null>(null);
  private slotRequestId = 0;

  constructor() { void this.loadLabs(); }
  protected selectedLab(): LaboratoireOption | undefined { return this.labs().find((lab) => lab.id === this.labId); }
  protected laboratoryChanged(): void {
    this.analysis = '';
    this.success.set('');
    void this.loadSlots();
  }
  protected dateChanged(): void {
    this.success.set('');
    void this.loadSlots();
  }
  protected selectionChanged(): void { this.chosen.set(null); this.success.set(''); void this.loadSlots(); }

  private async loadLabs(): Promise<void> {
    try {
      const { data, error } = await this.supabase.client.from('laboratoires_public')
        .select('id, nom, analyses_proposees')
        .order('nom');
      if (error) throw error;
      this.labs.set((data ?? []) as unknown as LaboratoireOption[]);
    } catch (error) { console.error('Chargement laboratoires impossible', error); this.error.set('Impossible de charger les laboratoires.'); }
    finally { this.loadingLabs.set(false); }
  }

  protected async loadSlots(): Promise<void> {
    const requestId = ++this.slotRequestId;
    this.slots.set([]); this.chosen.set(null); this.error.set('');
    if (!this.labId || !this.analysis || !this.date) {
      this.loadingSlots.set(false);
      return;
    }
    if (this.date < this.today) {
      this.loadingSlots.set(false);
      this.error.set('Choisissez une date à partir d’aujourd’hui.');
      return;
    }
    this.loadingSlots.set(true);
    try {
      const day = new Date(`${this.date}T12:00:00`).getDay() || 7;
      const [hours, bookings] = await Promise.all([
        this.supabase.client.from('horaires_laboratoire').select('heure_debut, heure_fin, duree_analyse_min').eq('laboratoire_id', this.labId).eq('jour_semaine', day),
        this.supabase.client.from('rendez_vous_laboratoire').select('heure_debut, heure_fin').eq('laboratoire_id', this.labId).eq('date_rdv', this.date).neq('statut', 'annule'),
      ]);
      if (requestId !== this.slotRequestId) return;
      if (hours.error) throw hours.error;
      if (bookings.error) throw bookings.error;
      const now = new Date();
      this.slots.set(calculerCreneauxLaboratoire(
        (hours.data ?? []) as HoraireLaboratoire[],
        bookings.data ?? [],
        this.date,
        this.today,
        now.getHours() * 60 + now.getMinutes(),
      ));
    } catch (error) {
      if (requestId !== this.slotRequestId) return;
      console.error('Chargement créneaux laboratoire impossible', error);
      this.error.set('Impossible de charger les créneaux.');
    } finally {
      if (requestId === this.slotRequestId) this.loadingSlots.set(false);
    }
  }

  protected choose(slot: Slot): void { this.chosen.set(slot); this.success.set(''); }
  protected async book(): Promise<void> {
    const slot = this.chosen();
    if (!slot || !this.labId || !this.analysis) return;
    this.booking.set(true); this.error.set(''); this.success.set('');
    try {
      const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        this.error.set('Connectez-vous pour réserver une analyse.');
        return;
      }
      const { error } = await this.supabase.client.from('rendez_vous_laboratoire').insert({
        laboratoire_id: this.labId, patient_id: user.id, type_analyse: this.analysis,
        date_rdv: this.date, heure_debut: slot.debut, heure_fin: slot.fin,
      });
      if (error) throw error;
      this.success.set('Votre rendez-vous d’analyse est confirmé.');
      await this.loadSlots();
    } catch (error) {
      console.error('Réservation analyse impossible', error);
      this.error.set('La réservation a échoué. Le créneau a peut-être été pris : actualisez les disponibilités et réessayez.');
      await this.loadSlots();
    } finally { this.booking.set(false); }
  }
  private dateKey(value: Date): string { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
}
