import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard-sidebar',
  imports: [RouterLink],
  templateUrl: './dashboard-sidebar.html',
  styleUrl: './dashboard-sidebar.scss',
})
export class DashboardSidebar {
  @Input() label = '';
  @Input() isOpen = false;
  @Output() readonly linkClick = new EventEmitter<void>();
  @Output() readonly logoutClick = new EventEmitter<void>();
}
