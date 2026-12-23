import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./ui/paginas/inicio/inicio').then((m) => m.Inicio) },
  { path: '**', redirectTo: '' },
];
