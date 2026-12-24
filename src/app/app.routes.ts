import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'brasilia' },
  {
    path: 'brasilia',
    title: 'Horário de Brasília · Clock Basic',
    loadComponent: () => import('./features/brasilia/brasilia-page').then((m) => m.BrasiliaPage),
  },
  {
    path: 'mundo',
    title: 'Relógios mundiais · Clock Basic',
    loadComponent: () => import('./features/world/world-page').then((m) => m.WorldPage),
  },
  {
    path: 'cronometro',
    title: 'Cronômetro · Clock Basic',
    loadComponent: () => import('./features/stopwatch/stopwatch-page').then((m) => m.StopwatchPage),
  },
  {
    path: 'temporizador',
    title: 'Temporizador · Clock Basic',
    loadComponent: () => import('./features/timer/timer-page').then((m) => m.TimerPage),
  },
  {
    path: 'alarmes',
    title: 'Alarmes · Clock Basic',
    loadComponent: () => import('./features/alarms/alarms-page').then((m) => m.AlarmsPage),
  },
  { path: '**', redirectTo: 'brasilia' },
];
