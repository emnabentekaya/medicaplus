import { Routes } from '@angular/router';
import { PublicLayout } from './components/public-layout/public-layout';
import { Home } from './components/pages/home/home';
import { Medecins } from './components/pages/medecins/medecins';
import { Admin } from './components/pages/admin/admin';
import { ComptesAValider } from './components/pages/admin/comptes-a-valider/comptes-a-valider';
import { ComptesRejetes } from './components/pages/admin/comptes-rejetes/comptes-rejetes';
import { Utilisateurs } from './components/pages/admin/utilisateurs/utilisateurs';
import { RoleChoice } from './components/pages/auth/role-choice/role-choice';
import { PatientLogin } from './components/pages/auth/patient-login/patient-login';
import { DoctorLogin } from './components/pages/auth/doctor-login/doctor-login';
import { AdminLogin } from './components/pages/auth/admin-login/admin-login';
import { PatientSignup } from './components/pages/auth/patient-signup/patient-signup';
import { DoctorSignup } from './components/pages/auth/doctor-signup/doctor-signup';
import { Doctor } from './components/pages/doctor/doctor';
import { DoctorDashboard } from './components/pages/doctor/dashboard/dashboard';
import { DoctorPatients } from './components/pages/doctor/patients/patients';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home },
      { path: 'nos-medecins', component: Medecins },
    ],
  },
  {
    path: 'admin',
    component: Admin,
    canActivate: [roleGuard('admin', '/connexion/admin')],
    children: [
      { path: '', redirectTo: 'comptes-a-valider', pathMatch: 'full' },
      { path: 'comptes-a-valider', component: ComptesAValider },
      { path: 'comptes-rejetes', component: ComptesRejetes },
      { path: 'utilisateurs', component: Utilisateurs },
    ],
  },
  { path: 'connexion', component: RoleChoice },
  { path: 'connexion/patient', component: PatientLogin },
  { path: 'connexion/medecin', component: DoctorLogin },
  { path: 'connexion/admin', component: AdminLogin },
  { path: 'inscription-patient', component: PatientSignup },
  { path: 'inscription-medecin', component: DoctorSignup },
  {
    path: 'medecin',
    component: Doctor,
    canActivate: [roleGuard('medecin', '/connexion/medecin')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DoctorDashboard },
      { path: 'patients', component: DoctorPatients },
    ],
  },
  { path: '**', redirectTo: '' },
];
