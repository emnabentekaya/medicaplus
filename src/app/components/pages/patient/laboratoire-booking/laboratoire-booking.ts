import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LaboratoirePublic, LaboratoireService, MedecinOption } from '../../../../services/laboratoire.service';
import { CreneauLaboratoire } from '../../../../utils/laboratoire';

type Slot = CreneauLaboratoire;

@Component({
  selector: 'app-laboratoire-booking',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="booking">
      <header><span>Rendez-vous</span><h1>Réserver une analyse</h1><p>Choisissez un laboratoire, une analyse et un créneau disponible.</p></header>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="success" role="status">{{ success() }} <a routerLink="/patient/analyses">Voir mes analyses</a></p> }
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
        <label>Médecin prescripteur <small class="optional">(facultatif)</small>
          <select [(ngModel)]="medecinId" (ngModelChange)="success.set('')">
            <option value="">Aucun médecin — je consulterai seul(e) le résultat</option>
            @for (doctor of medecins(); track doctor.id) {
              <option [value]="doctor.id">{{ doctor.nom }}{{ doctor.specialite ? ' — ' + doctor.specialite : '' }}</option>
            }
          </select>
          <span class="hint">Le médecin choisi pourra consulter le résultat et y ajouter son avis médical.</span>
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
  styles: [`.booking{max-width:48rem;margin:1rem auto;background:#fff;border:1px solid #e1ebe7;border-radius:1rem;padding:clamp(1rem,4vw,2.5rem);display:grid;gap:1rem;color:#183c35}.booking header span{color:#07806b;font-weight:700}.booking h1{margin:.35rem 0}.booking header p{color:#617b73}.booking label{display:grid;gap:.45rem;font-weight:600}.booking select,.booking input{width:100%;padding:.8rem;border:1px solid #cbdad5;border-radius:.55rem;background:#fff;font:inherit}.booking fieldset{border:1px solid #dce8e3;border-radius:.7rem;padding:1rem}.slots{display:flex;flex-wrap:wrap;gap:.6rem}.slots button{padding:.65rem .85rem;border:1px solid #bdd1ca;border-radius:.5rem;background:#f8fbfa;cursor:pointer}.slots button.selected,.submit{background:#087f69;color:white;border-color:#087f69}.submit{border:0;border-radius:.6rem;padding:.85rem;font-weight:700;cursor:pointer}.submit:disabled{opacity:.55;cursor:not-allowed}.optional{font-weight:400;color:#617b73}.hint{font-weight:400;font-size:.85rem;color:#617b73}.success a{color:inherit;font-weight:700;margin-left:.35rem}.error{color:#a21d27}.success{color:#176b43}`],
})
export class LaboratoireBooking {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly labs = signal<LaboratoirePublic[]>([]);
  protected readonly medecins = signal<MedecinOption[]>([]);
  protected readonly slots = signal<Slot[]>([]);
  protected readonly loadingLabs = signal(true);
  protected readonly loadingSlots = signal(false);
  protected readonly booking = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly today = this.dateKey(new Date());
  protected labId = '';
  protected analysis = '';
  protected medecinId = '';
  protected date = this.today;
  protected chosen = signal<Slot | null>(null);
  private slotRequestId = 0;

  constructor() { void this.loadLabs(); void this.loadMedecins(); }
  protected selectedLab(): LaboratoirePublic | undefined { return this.labs().find((lab) => lab.id === this.labId); }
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
      this.labs.set(await this.laboratoireService.getLaboratoiresPublics());
    } catch (error) { console.error('Chargement laboratoires impossible', error); this.error.set('Impossible de charger les laboratoires.'); }
    finally { this.loadingLabs.set(false); }
  }

  private async loadMedecins(): Promise<void> {
    // Optional field: a failure only hides the choice, booking still works.
    try { this.medecins.set(await this.laboratoireService.getMedecinsActifs()); }
    catch (error) { console.error('Chargement médecins impossible', error); }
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
      const slots = await this.laboratoireService.getCreneauxDisponibles(this.labId, this.date);
      if (requestId !== this.slotRequestId) return;
      this.slots.set(slots);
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
      await this.laboratoireService.reserverCreneau(this.labId, this.analysis, this.date, slot, this.medecinId || null);
      this.success.set('Votre rendez-vous d’analyse est confirmé.');
      await this.loadSlots();
    } catch (error) {
      console.error('Réservation analyse impossible', error);
      const detail = (error as { message?: string } | null)?.message;
      this.error.set(`La réservation a échoué.${detail ? ` (${detail})` : ''} Le créneau a peut-être été pris : actualisez les disponibilités et réessayez.`);
      await this.loadSlots();
    } finally { this.booking.set(false); }
  }
  private dateKey(value: Date): string { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
}
