import { Routes } from '@angular/router';
import { Home } from './components/pages/home/home';
import { Medecins } from './components/pages/medecins/medecins';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'nos-medecins', component: Medecins },
  { path: '**', redirectTo: '' },
];
