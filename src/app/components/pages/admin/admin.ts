import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DashboardSidebar } from '../../dashboard-sidebar/dashboard-sidebar';
import { SupabaseService } from '../../../services/supabase.service';

@Component({
  selector: 'app-admin',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DashboardSidebar],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);

  toggleMenu(): void {
    this.menuOpen.update((value) => !value);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  async logout(): Promise<void> {
    this.closeMenu();
    await this.supabase.client.auth.signOut();
    void this.router.navigate(['/connexion/admin']);
  }
}
