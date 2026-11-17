
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DashboardSidebar } from '../../dashboard-sidebar/dashboard-sidebar';
import { SupabaseService } from '../../../services/supabase.service';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

@Component({
  selector: 'app-patient',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DashboardSidebar],
  templateUrl: './patient.html',
  styleUrl: './patient.scss'
})
export class Patient {
  menuOpen = signal(false);
  patientName = signal('Patient');

  constructor(
    private supabase: SupabaseService,
    private router: Router
  ) {
    this.loadPatient();
  }

  async loadPatient() {
    const { data: { user } } = await this.supabase.client.auth.getUser();

    if (user) {
      const { data } = await this.supabase.client
        .from('profiles')
        .select('"firstName", "lastName"')
        .eq('id', user.id)
        .single();

      if (data) {
        this.patientName.set(`${titleCase.transform(data.firstName)} ${upperCase.transform(data.lastName)}`);
      }
    }
  }

  toggleMenu() {
    this.menuOpen.update(value => !value);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  async logout() {
    this.closeMenu();
    await this.supabase.client.auth.signOut();
    this.router.navigate(['/connexion/patient']);
  }
}

