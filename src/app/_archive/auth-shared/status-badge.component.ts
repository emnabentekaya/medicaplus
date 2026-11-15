import { Component, Input } from '@angular/core';
import { AppointmentStatus } from '../../core/models/clinic.models';

@Component({
  selector: 'mp-status-badge',
  standalone: true,
  template: '<span class="status-badge" [class]="statusClass">{{ label }}</span>'
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: AppointmentStatus;

  get statusClass(): string {
    return 'status-badge status-' + this.status.toLocaleLowerCase();
  }

  get label(): string {
    switch (this.status) {
      case 'TERMINE': return 'Terminé';
      case 'ANNULE': return 'Annulé';
      default: return 'Confirmé';
    }
  }
}