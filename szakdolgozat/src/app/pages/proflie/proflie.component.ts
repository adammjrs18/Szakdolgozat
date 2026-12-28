import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Appointment } from '../../models/appointments';
import { UserProfile, UserRole } from '../../models/user';
import { AppointmentService } from '../../shared/services/appointment.service';
import { UserService } from '../../shared/services/user.service';

@Component({
  selector: 'app-proflie',
  imports: [
    CommonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './proflie.component.html',
  styleUrl: './proflie.component.scss'
})
export class ProfileComponent implements OnInit {
  private userService = inject(UserService);
  private appointmentService = inject(AppointmentService);
  private destroyRef = inject(DestroyRef);

  userProfile = signal<UserProfile | null>(null);
  appointments = signal<Appointment[]>([]);
  isLoadingProfile = signal<boolean>(true);
  isLoadingAppointments = signal<boolean>(false);

  readonly fullName = computed(() => {
    const profile = this.userProfile();
    if (!profile?.name) return '';
    return `${profile.name.lastname} ${profile.name.firstname}`.trim();
  });

  readonly initials = computed(() => {
    const profile = this.userProfile();
    const last = profile?.name?.lastname?.trim()?.charAt(0) ?? '';
    const first = profile?.name?.firstname?.trim()?.charAt(0) ?? '';
    return (last + first).toUpperCase() || '?';
  });

  readonly roleLabel = computed(() => this.formatRole(this.userProfile()?.role));

  ngOnInit(): void {
    this.userService
      .getCurrentUserProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(profile => {
        this.userProfile.set(profile);
        this.isLoadingProfile.set(false);
        void this.loadAppointments(profile?.appointments ?? []);
      });
  }


  private async loadAppointments(appointmentIds: string[]): Promise<void> {
    if (!appointmentIds || appointmentIds.length === 0) {
      this.appointments.set([]);
      this.isLoadingAppointments.set(false);
      return;
    }

    this.isLoadingAppointments.set(true);
    try {
      const items = await this.appointmentService.getAppointmentsByIds(appointmentIds);
      items.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
      this.appointments.set(items);
    } catch (error) {
      console.error('Nem sikerült betölteni a foglalásokat:', error);
      this.appointments.set([]);
    } finally {
      this.isLoadingAppointments.set(false);
    }
  }

  private formatRole(role?: UserRole): string {
    switch (role) {
      case 'hairdresser':
        return 'Fodrász';
      case 'admin':
        return 'Adminisztrátor';
      case 'user':
        return 'Vendég';
      default:
        return '';
    }
  }
}
