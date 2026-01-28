import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./components/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'home',
    loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent),
    canActivate: [authGuard]
  },
  {
    path: 'lobby/:code',
    loadComponent: () => import('./components/lobby-room/lobby-room.component').then(m => m.LobbyRoomComponent),
    canActivate: [authGuard]
  },
  {
    path: 'game/:code',
    loadComponent: () => import('./components/game-play/game-play.component').then(m => m.GamePlayComponent),
    canActivate: [authGuard]
  },
  {
    path: 'voting/:code',
    loadComponent: () => import('./components/voting/voting.component').then(m => m.VotingComponent),
    canActivate: [authGuard]
  },
  {
    path: 'results/:code',
    loadComponent: () => import('./components/results/results.component').then(m => m.ResultsComponent),
    canActivate: [authGuard]
  }
];
