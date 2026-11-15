import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { doctorRoleGuard, patientRoleGuard } from './core/guards/role.guard';
import { DoctorSignupComponent } from './features/auth/doctor-signup.component';
import { LoginComponent } from './features/auth/login.component';
import { PatientSignupComponent } from './features/auth/patient-signup.component';
import { PatientPasswordComponent } from './features/auth/patient-password.component';
import { PatientDestinationComponent } from './features/auth/patient-destination.component';
import { PendingComponent } from './features/auth/pending.component';
import { DashboardComponent } from './features/doctor/dashboard/dashboard.component';
import { DoctorLayoutComponent } from './features/doctor/layout/doctor-layout.component';
import { PatientsComponent } from './features/doctor/patients/patients.component';
import { ScheduleComponent } from './features/doctor/schedule/schedule.component';

export const routes: Routes = [
  { path: 'connexion', component: LoginComponent, title: 'Connexion · MédicaPlus' },
  { path: 'inscription-patient', component: PatientSignupComponent, title: 'Créer un compte patient · MédicaPlus' },
  { path: 'mot-de-passe-oublie', component: PatientPasswordComponent, title: 'Mot de passe oublié · MédicaPlus', data: { mode: 'request' } },
  { path: 'reinitialiser-mot-de-passe', component: PatientPasswordComponent, title: 'Nouveau mot de passe · MédicaPlus', data: { mode: 'reset' } },
  { path: 'inscription-medecin/attente', component: PendingComponent, title: 'Demande en attente · MédicaPlus' },
  { path: 'inscription-medecin', component: DoctorSignupComponent, title: 'Créer un compte médecin · MédicaPlus' },
  {
    path: 'medecin',
    component: DoctorLayoutComponent,
    canActivate: [authGuard],
    canActivateChild: [doctorRoleGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent, title: 'Tableau de bord · MédicaPlus' },
      { path: 'planning', component: ScheduleComponent, title: 'Mes rendez-vous · MédicaPlus' },
      { path: 'patients', component: PatientsComponent, title: 'Mes patients · MédicaPlus' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  {
    path: 'patient',
    canActivate: [authGuard],
    canActivateChild: [patientRoleGuard],
    children: [
      { path: 'dashboard', component: PatientDestinationComponent, title: 'Espace patient · MédicaPlus' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  { path: '', pathMatch: 'full', redirectTo: 'connexion' },
  { path: '**', redirectTo: 'connexion' }
];