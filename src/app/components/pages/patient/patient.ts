
import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SupabaseService } from '../../../services/supabase.service';

@Component({
  selector: 'app-patient',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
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
        this.patientName.set(`${data.firstName} ${data.lastName}`);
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
    await this.supabase.client.auth.signOut();
    this.router.navigate(['/connexion/patient']);
  }
}

