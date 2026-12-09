import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminSidebar } from '../../admin-sidebar/admin-sidebar';
import { NotificationCenter } from '../../notification-center/notification-center';

@Component({
  selector: 'app-admin',
  imports: [RouterOutlet, AdminSidebar, NotificationCenter],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {
  protected readonly menuOpen = signal(false);

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
