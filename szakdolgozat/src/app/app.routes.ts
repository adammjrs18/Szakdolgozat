import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { ServicesComponent } from './pages/services/services.component';
import { AppointmentComponent } from './pages/appointment/appointment.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { publicGuard,roleGuard } from './shared/guards/auth.guard';
import { ProfileComponent } from './pages/proflie/proflie.component';
import { CalendarComponent } from './pages/hairdresser/calendar/calendar.component';
import { AdminProfileComponent } from './pages/admin/admin-profile/admin-profile.component';

export const routes: Routes = [
  { path: 'home', component: HomeComponent },
  { path: 'services', component: ServicesComponent },
  { path: 'login', component: LoginComponent, canActivate: [publicGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [publicGuard] },
  {
    path: 'appointment',
    component: AppointmentComponent,
    canActivate: [roleGuard],
    data: { roles: ['user'] }
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [roleGuard],
    data: { roles: ['user', 'hairdresser'] }
  },
  {
    path: 'calendar',
    component: CalendarComponent,
    canActivate: [roleGuard],
    data: { roles: ['hairdresser'] }
  },
  {
    path: 'admin-profile',
    component: AdminProfileComponent,
    canActivate: [roleGuard],
    data: { roles: ['admin'] }
  }
];
