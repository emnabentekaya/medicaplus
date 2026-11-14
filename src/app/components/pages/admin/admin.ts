import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminSidebar } from '../../admin-sidebar/admin-sidebar';

@Component({
  selector: 'app-admin',
  imports: [RouterOutlet, AdminSidebar],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {}
