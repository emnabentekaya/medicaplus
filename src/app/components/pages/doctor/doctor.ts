import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DoctorSidebar } from '../../doctor-sidebar/doctor-sidebar';

@Component({
  selector: 'app-doctor',
  imports: [RouterOutlet, DoctorSidebar],
  templateUrl: './doctor.html',
  styleUrl: './doctor.scss',
})
export class Doctor {}
