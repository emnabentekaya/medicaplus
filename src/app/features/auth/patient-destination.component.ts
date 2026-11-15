import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthApiService } from '../../core/auth/auth-api.service';

@Component({
  selector: 'mp-patient-destination',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './patient-destination.component.html',
  styleUrl: './patient-destination.component.css'
})
export class PatientDestinationComponent {
  readonly auth = inject(AuthService);
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  logoutMessage = '';
  submitting = false;

  logout(): void {
    if (this.submitting) {
      return;
    }
    this.submitting = true;
    this.logoutMessage = '';
    this.authApi.logout().subscribe({
      next: () => {
        this.auth.logout();
        void this.router.navigate(['/connexion'], { queryParams: { role: 'PATIENT' } });
      },
      error: () => {
        this.logoutMessage = 'La déconnexion n’a pas pu être confirmée par le serveur. Réessayez.';
        this.submitting = false;
      }
    });
  }
}
