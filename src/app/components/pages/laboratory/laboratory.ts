import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { SupabaseService } from '../../../services/supabase.service';

interface DemandeAnalyse {
  id: string;
  date_rdv: string;
  heure_debut: string;
  heure_fin: string;
  type_analyse: string;
  statut: 'a_venir' | 'realisee' | 'resultats_disponibles' | 'annule';
  firstName: string;
  lastName: string;
}

@Component({
  selector: 'app-laboratory',
  imports: [CommonModule, RouterOutlet],
  template: `
    <main class="laboratory-shell">
      <header class="laboratory-header">
        <div><span>Espace professionnel</span><h1>Laboratoire</h1></div>
        <button type="button" (click)="logout()">Déconnexion</button>
      </header>
      <router-outlet />
    </main>`,
  styles: [`.laboratory-shell{min-height:100vh;background:#f5f8f7;padding:2rem clamp(1rem,4vw,4rem);color:#173c35}.laboratory-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce8e4;padding-bottom:1rem}.laboratory-header span{color:#5b7c74}.laboratory-header h1{margin:.25rem 0}.laboratory-header button{border:1px solid #b7ccc5;border-radius:.6rem;background:white;padding:.7rem 1rem;cursor:pointer}`],
})
export class Laboratory {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  async logout(): Promise<void> {
    await this.supabase.client.auth.signOut();
    await this.router.navigate(['/connexion/laboratoire']);
  }
}

@Component({
  selector: 'app-laboratory-dashboard',
  imports: [CommonModule],
  template: `
    <section class="requests">
      <header><div><h2>Demandes d’analyses du jour</h2><p>Les rendez-vous réservés auprès de votre laboratoire.</p></div><button type="button" (click)="load()">Actualiser</button></header>
      @if (loading()) { <p role="status">Chargement des demandes…</p> }
      @else if (error()) { <p role="alert">Impossible de charger les demandes. Vérifiez la configuration Supabase puis réessayez.</p> }
      @else if (!requests().length) { <p>Aucun rendez-vous d’analyse prévu aujourd’hui.</p> }
      @else { <div class="request-list">@for (request of requests(); track request.id) {
        <article><div><strong>{{ request.heure_debut.slice(0, 5) }} – {{ request.heure_fin.slice(0, 5) }}</strong><h3>{{ request.firstName }} {{ request.lastName }}</h3><p>{{ request.type_analyse }}</p></div><span>{{ status(request.statut) }}</span></article>
      }</div> }
    </section>`,
  styles: [`.requests{max-width:70rem;margin:2rem auto;background:white;border:1px solid #e0eae6;border-radius:1rem;padding:clamp(1rem,3vw,2rem)}.requests>header{display:flex;justify-content:space-between;align-items:center;gap:1rem}.requests h2{margin:.2rem 0}.requests p{color:#647c75}.requests button{background:#087f69;color:white;border:0;border-radius:.6rem;padding:.7rem 1rem;cursor:pointer}.request-list{display:grid;gap:.75rem;margin-top:1.5rem}.request-list article{display:flex;justify-content:space-between;align-items:center;gap:1rem;border:1px solid #e4eeea;border-radius:.75rem;padding:1rem}.request-list h3{margin:.4rem 0}.request-list p{margin:.2rem 0}.request-list article>span{background:#eef5f2;border-radius:1rem;padding:.4rem .75rem}`],
})
export class LaboratoryDashboard {
  private readonly supabase = inject(SupabaseService);
  protected readonly requests = signal<DemandeAnalyse[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  constructor() { void this.load(); }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    const today = new Date();
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    try {
      const { data, error } = await this.supabase.client.from('demandes_laboratoire')
        .select('id, date_rdv, heure_debut, heure_fin, type_analyse, statut, firstName, lastName')
        .eq('date_rdv', dateKey).neq('statut', 'annule').order('heure_debut');
      if (error) throw error;
      this.requests.set((data ?? []) as unknown as DemandeAnalyse[]);
    } catch (err) {
      console.error('Échec du chargement des demandes laboratoire', err);
      this.error.set(true);
      this.requests.set([]);
    } finally { this.loading.set(false); }
  }
  protected status(value: DemandeAnalyse['statut']): string {
    return ({ a_venir: 'À venir', realisee: 'Réalisée', resultats_disponibles: 'Résultats disponibles', annule: 'Annulée' })[value];
  }
}
