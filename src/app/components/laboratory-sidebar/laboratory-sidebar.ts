import { Component, inject, input, output } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-laboratory-sidebar',
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive],
  templateUrl: './laboratory-sidebar.html',
  styleUrl: './laboratory-sidebar.scss',
})
export class LaboratorySidebar {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  readonly menuOpen = input(false);
  readonly navigationSelected = output<void>();

  async logout(): Promise<void> {
    await this.supabase.client.auth.signOut();
    void this.router.navigate(['/connexion/laboratoire']);
  }
}
