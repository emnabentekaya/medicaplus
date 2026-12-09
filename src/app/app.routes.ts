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
import { PatientPages } from './components/pages/patient/patient-pages/patient-pages';
import { roleGuard } from './guards/role.guard';
import { PatientDashboard } from './components/pages/patient/dashboard/dashboard';
import { Patient } from './components/pages/patient/patient';
import { DoctorDisponibilites } from './components/pages/doctor/disponibilites/disponibilites';
import { DoctorProfil } from './components/pages/doctor/profil/profil';
import { DoctorPatientDossier } from './components/pages/doctor/patient-dossier/patient-dossier';
import { MesMedecins } from './components/pages/patient/mes-medecins/mes-medecins';
import { PatientHistorique } from './components/pages/patient/historique/historique';
import { LaboratorySignup } from './components/pages/auth/laboratory-signup/laboratory-signup';
import { LaboratoryLogin } from './components/pages/auth/laboratory-login/laboratory-login';
import { Laboratory, LaboratoryDashboard } from './components/pages/laboratory/laboratory';
import { LaboratoireBooking } from './components/pages/patient/laboratoire-booking/laboratoire-booking';
import { LaboratoryDisponibilites } from './components/pages/laboratory/laboratory-availability';
import { Laboratoires } from './components/pages/laboratoires/laboratoires';
import { LaboratoryProfil } from './components/pages/laboratory/profil/profil';
import { AnalyseDetail } from './components/analyse-detail/analyse-detail';
import { LaboratoryAnalyses } from './components/pages/laboratory/analyses/analyses';
import { DoctorAnalyses } from './components/pages/doctor/analyses/analyses';
import { PatientAnalyses } from './components/pages/patient/analyses/analyses';
import { PasswordReset } from './components/pages/auth/password-reset/password-reset';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home },
      { path: 'nos-medecins', component: Medecins },
      { path: 'nos-laboratoires', component: Laboratoires },
    ],
  },
  {
    path: 'admin',
    component: Admin,
    canActivate: [roleGuard('admin', '/connexion/admin')],
    canActivateChild: [roleGuard('admin', '/connexion/admin')],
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
  { path: 'connexion/laboratoire', component: LaboratoryLogin },
  { path: 'connexion/admin', component: AdminLogin },
  { path: 'reinitialisation-mot-de-passe', component: PasswordReset },
  { path: 'inscription-patient', component: PatientSignup },
  { path: 'inscription-medecin', component: DoctorSignup },
  { path: 'inscription-laboratoire', component: LaboratorySignup },
  {
    path: 'medecin',
    component: Doctor,
    canActivate: [roleGuard('medecin', '/connexion/medecin')],
    canActivateChild: [roleGuard('medecin', '/connexion/medecin')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DoctorDashboard },
      { path: 'patients', component: DoctorPatients },
      { path: 'patients/:id', component: DoctorPatientDossier },
      { path: 'analyses', component: DoctorAnalyses },
      { path: 'analyses/:id', component: AnalyseDetail, data: { role: 'medecin' } },
      { path: 'disponibilites', component: DoctorDisponibilites },
      { path: 'profil', component: DoctorProfil },
    ],
  },
  {
    path: 'patient',
    component: Patient,
    canActivate: [roleGuard('patient', '/connexion/patient')],
    canActivateChild: [roleGuard('patient', '/connexion/patient')],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        component: PatientDashboard
      },
      {
        path: 'rendez-vous',
        component: PatientPages,
        data: { page: 'rendez-vous' }
      },
      {
        path: 'consultations',
        component: MesMedecins
      },
      { path: 'analyses', component: PatientAnalyses },
      { path: 'analyses/nouveau', component: LaboratoireBooking },
      { path: 'analyses/:id', component: AnalyseDetail, data: { role: 'patient' } },
      {
        path: 'historique/:medecinId',
        component: PatientHistorique
      },
      // {
      //   path: 'resultats',
      //   component: PatientPages,
      //   data: { page: 'resultats' }
      // },
      {
        path: 'profil',
        component: PatientPages,
        data: { page: 'profil' }
      }
    ]
  },
  {
    path: 'laboratoire',
    component: Laboratory,
    canActivate: [roleGuard('laboratoire', '/connexion/laboratoire')],
    canActivateChild: [roleGuard('laboratoire', '/connexion/laboratoire')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: LaboratoryDashboard },
      { path: 'analyses', component: LaboratoryAnalyses },
      { path: 'analyses/:id', component: AnalyseDetail, data: { role: 'laboratoire' } },
      { path: 'disponibilites', component: LaboratoryDisponibilites },
      { path: 'profil', component: LaboratoryProfil },
    ],
  },
  { path: '**', redirectTo: '' },
];
