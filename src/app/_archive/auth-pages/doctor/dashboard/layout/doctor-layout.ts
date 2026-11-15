import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'mp-doctor-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './doctor-layout.component.html',
  styleUrl: './doctor-layout.component.css'
})
export class DoctorLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly user = this.auth.currentUser;
  mobileMenuOpen = false;

  get fullName(): string {
    return this.user ? 'Dr ' + this.user.firstName + ' ' + this.user.lastName : 'Médecin';
  }

  get initials(): string {
    if (!this.user) return 'MP';
    return (this.user.firstName.charAt(0) + this.user.lastName.charAt(0)).toLocaleUpperCase();
  }

  get todayLabel(): string {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      .format(new Date());
  }

  get pageTitle(): string {
    if (this.router.url.includes('/planning')) return 'Mes rendez-vous';
    if (this.router.url.includes('/patients')) return 'Mes patients';
    return 'Tableau de bord';
  }

  closeMenu(): void {
    this.mobileMenuOpen = false;
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/connexion']);
  }
}
