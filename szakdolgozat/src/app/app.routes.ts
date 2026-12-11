import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { ServicesComponent } from './pages/services/services.component';
import { AppointmentComponent } from './pages/appointment/appointment.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { authGuard, publicGuard } from './shared/guards/auth.guard';
import { ProfileComponent } from './pages/proflie/proflie.component';

export const routes: Routes = [
  {path: 'home', component: HomeComponent,},
  {path: 'services', component: ServicesComponent, canActivate: [publicGuard]},
  {path: 'appointment', component: AppointmentComponent, canActivate: [authGuard]},
  {path: 'login', component: LoginComponent, canActivate: [publicGuard]},
  {path: 'register', component: RegisterComponent, canActivate: [publicGuard]},
  {path: 'profile', component: ProfileComponent, canActivate: [authGuard]}
];
