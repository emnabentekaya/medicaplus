import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DoctorSidebar } from '../../doctor-sidebar/doctor-sidebar';

@Component({
  selector: 'app-doctor',
  imports: [RouterOutlet, DoctorSidebar],
  templateUrl: './doctor.html',
  styleUrl: './doctor.scss',
})
export class Doctor {
  protected readonly menuOpen = signal(false);

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
