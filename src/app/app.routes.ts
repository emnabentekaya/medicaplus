import { Routes } from '@angular/router';
import { PublicLayout } from './components/public-layout/public-layout';
import { Home } from './components/pages/home/home';
import { Medecins } from './components/pages/medecins/medecins';
import { Admin } from './components/pages/admin/admin';
import { ComptesAValider } from './components/pages/admin/comptes-a-valider/comptes-a-valider';
import { ComptesRejetes } from './components/pages/admin/comptes-rejetes/comptes-rejetes';
import { Utilisateurs } from './components/pages/admin/utilisateurs/utilisateurs';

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
    children: [
      { path: '', redirectTo: 'comptes-a-valider', pathMatch: 'full' },
      { path: 'comptes-a-valider', component: ComptesAValider },
      { path: 'comptes-rejetes', component: ComptesRejetes },
      { path: 'utilisateurs', component: Utilisateurs },
    ],
  },
  { path: '**', redirectTo: '' },
];
