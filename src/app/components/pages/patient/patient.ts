
import { NgOptimizedImage, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PatientService } from '../../../services/patient.service';
import { SupabaseService } from '../../../services/supabase.service';
import { NotificationCenter } from '../../notification-center/notification-center';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

@Component({
  selector: 'app-patient',
  standalone: true,
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive, RouterOutlet, NotificationCenter],
  templateUrl: './patient.html',
  styleUrl: './patient.scss'
})
export class Patient {
  private readonly patientService = inject(PatientService);
  readonly patientImage = this.patientService.profileAvatar;
  menuOpen = signal(false);
  patientName = signal('Patient');

  constructor(
    private supabase: SupabaseService,
    private router: Router
  ) {
    this.loadPatient();
  }

  async loadPatient() {
    try {
      const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
      if (authError) throw authError;
      if (!user) return;

      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('"firstName", "lastName", image_url')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      if (data) {
        this.patientName.set(`${titleCase.transform(data.firstName)} ${upperCase.transform(data.lastName)}`);
        this.patientService.profileAvatar.set(data.image_url ?? null);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du nom du patient', error);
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

