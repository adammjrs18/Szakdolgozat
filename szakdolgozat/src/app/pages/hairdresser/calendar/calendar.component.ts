import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Appointment } from '../../../models/appointments';
import { UserProfile } from '../../../models/user';
import { AppointmentService } from '../../../shared/services/appointment.service';
import { AuthService } from '../../../shared/services/auth.service';
import { UserService } from '../../../shared/services/user.service';

export type CalendarViewMode = 'day' | 'week' | 'month';

export interface CalendarEventView {
  appointment: Appointment;
  durationMinutes: number;
  startMinutes: number;
  endMinutes: number;
  endTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
}

export interface PositionedCalendarEvent extends CalendarEventView {
  topPx: number;
  heightPx: number;
  leftPercent: number;
  widthPercent: number;
}

export interface CalendarDay {
  date: Date;
  dateStr: string;
  dayNumber: number;
  weekdayLabel: string;
  isToday: boolean;
  isCurrentMonth: boolean;
  events: CalendarEventView[];
  positionedEvents: PositionedCalendarEvent[];
}

const HUNGARIAN_MONTHS = [
  'január', 'február', 'március', 'április', 'május', 'június',
  'július', 'augusztus', 'szeptember', 'október', 'november', 'december'
];

const HUNGARIAN_WEEKDAYS = [
  'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap'
];

@Component({
  selector: 'app-calendar',
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule
  ],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss'
})
export class CalendarComponent implements OnInit {
  private authService = inject(AuthService);
  private appointmentService = inject(AppointmentService);
  private userService = inject(UserService);
  private snackBar = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  readonly startHour = 8;
  readonly endHour = 21;
  readonly hourHeightPx = 64;
  readonly hours: number[] = Array.from(
    { length: this.endHour - this.startHour },
    (_, index) => this.startHour + index
  );
  readonly weekdayHeaders = HUNGARIAN_WEEKDAYS;

  viewMode = signal<CalendarViewMode>('week');
  currentDate = signal<Date>(this.startOfDay(new Date()));
  appointments = signal<Appointment[]>([]);
  clientProfiles = signal<Record<string, UserProfile | null>>({});

  isLoading = signal<boolean>(true);
  loadError = signal<string | null>(null);
  selectedAppointment = signal<CalendarEventView | null>(null);
  isUpdatingStatus = signal<boolean>(false);

  readonly todayStr = this.formatDate(new Date());

  readonly viewModeLabel = computed(() => {
    switch (this.viewMode()) {
      case 'day':
        return 'Napi nézet';
      case 'week':
        return 'Heti nézet';
      case 'month':
        return 'Havi nézet';
    }
  });

  readonly dateRangeLabel = computed(() => {
    const date = this.currentDate();
    const mode = this.viewMode();

    if (mode === 'day') {
      const weekday = HUNGARIAN_WEEKDAYS[this.getMondayBasedDayIndex(date)];
      return `${date.getFullYear()}. ${HUNGARIAN_MONTHS[date.getMonth()]} ${date.getDate()}., ${weekday}`;
    }

    if (mode === 'week') {
      const start = this.getStartOfWeek(date);
      const end = this.addDays(start, 6);
      return `${this.formatHungarianDate(start)} - ${this.formatHungarianDate(end)}`;
    }

    return `${date.getFullYear()}. ${HUNGARIAN_MONTHS[date.getMonth()]}`;
  });

  readonly eventViews = computed<CalendarEventView[]>(() => {
    const profiles = this.clientProfiles();

    return this.appointments()
      .map(apt => this.toEventView(apt, profiles[apt.userId] ?? null))
      .sort((a, b) => {
        const dateCmp = a.appointment.date.localeCompare(b.appointment.date);
        return dateCmp !== 0 ? dateCmp : a.startMinutes - b.startMinutes;
      });
  });

  readonly eventsByDate = computed<Map<string, CalendarEventView[]>>(() => {
    const map = new Map<string, CalendarEventView[]>();
    for (const ev of this.eventViews()) {
      const list = map.get(ev.appointment.date) ?? [];
      list.push(ev);
      map.set(ev.appointment.date, list);
    }
    return map;
  });

  readonly weekDays = computed<CalendarDay[]>(() => {
    const monday = this.getStartOfWeek(this.currentDate());
    const currentMonth = this.currentDate().getMonth();
    const byDate = this.eventsByDate();

    return Array.from({ length: 7 }, (_, i) => {
      const date = this.addDays(monday, i);
      return this.buildCalendarDay(date, currentMonth, byDate);
    });
  });

  readonly selectedDay = computed<CalendarDay>(() => {
    const date = this.currentDate();
    return this.buildCalendarDay(date, date.getMonth(), this.eventsByDate());
  });

  readonly monthWeeks = computed<CalendarDay[][]>(() => {
    const current = this.currentDate();
    const year = current.getFullYear();
    const month = current.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0);

    const gridStart = this.getStartOfWeek(firstOfMonth);
    const gridEnd = this.addDays(this.getStartOfWeek(lastOfMonth), 6);
    const byDate = this.eventsByDate();

    const weeks: CalendarDay[][] = [];
    let cursor = gridStart;

    while (cursor <= gridEnd) {
      const week: CalendarDay[] = [];
      for (let i = 0; i < 7; i++) {
        week.push(this.buildCalendarDay(cursor, month, byDate));
        cursor = this.addDays(cursor, 1);
      }
      weeks.push(week);
    }

    return weeks;
  });

  readonly totalGridHeightPx = (this.endHour - this.startHour) * this.hourHeightPx;

  readonly currentTimeOffsetPx = computed<number | null>(() => {
    const now = new Date();
    const minutesFromStart = (now.getHours() - this.startHour) * 60 + now.getMinutes();
    const totalMinutes = (this.endHour - this.startHour) * 60;
    if (minutesFromStart < 0 || minutesFromStart > totalMinutes) {
      return null;
    }
    return (minutesFromStart / 60) * this.hourHeightPx;
  });

  ngOnInit(): void {
    this.authService.currentUser
      .pipe(
        switchMap(user => {
          if (!user) {
            this.isLoading.set(false);
            return of([] as Appointment[]);
          }
          this.isLoading.set(true);
          this.loadError.set(null);
          return this.appointmentService.getHairdresserAppointments(user.uid).pipe(
            catchError(error => {
              console.error('Hiba a foglalások betöltésekor:', error);
              this.loadError.set('Nem sikerült betölteni a foglalásokat. Kérjük, próbálja újra később.');
              this.isLoading.set(false);
              return of([] as Appointment[]);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(appointments => {
        this.appointments.set(appointments);
        this.isLoading.set(false);
        void this.loadMissingClientProfiles(appointments);

        const currentSelected = this.selectedAppointment();
        if (currentSelected?.appointment.id) {
          const updated = this.eventViews().find(
            ev => ev.appointment.id === currentSelected.appointment.id
          );
          if (updated) {
            this.selectedAppointment.set(updated);
          }
        }
      });
  }

  @HostListener('document:keydown.escape')
  onEscapePressed(): void {
    if (this.selectedAppointment()) {
      this.closeAppointmentDetails();
    }
  }

  setViewMode(mode: CalendarViewMode): void {
    this.viewMode.set(mode);
  }

  previousPeriod(): void {
    const current = this.currentDate();
    switch (this.viewMode()) {
      case 'day':
        this.currentDate.set(this.addDays(current, -1));
        break;
      case 'week':
        this.currentDate.set(this.addDays(current, -7));
        break;
      case 'month':
        this.currentDate.set(new Date(current.getFullYear(), current.getMonth() - 1, 1));
        break;
    }
  }

  nextPeriod(): void {
    const current = this.currentDate();
    switch (this.viewMode()) {
      case 'day':
        this.currentDate.set(this.addDays(current, 1));
        break;
      case 'week':
        this.currentDate.set(this.addDays(current, 7));
        break;
      case 'month':
        this.currentDate.set(new Date(current.getFullYear(), current.getMonth() + 1, 1));
        break;
    }
  }

  goToToday(): void {
    this.currentDate.set(this.startOfDay(new Date()));
  }

  openDayView(date: Date): void {
    this.currentDate.set(this.startOfDay(date));
    this.viewMode.set('day');
  }

  openAppointmentDetails(eventView: CalendarEventView, domEvent?: Event): void {
    domEvent?.stopPropagation();
    this.selectedAppointment.set(eventView);
  }

  closeAppointmentDetails(): void {
    this.selectedAppointment.set(null);
  }


  formatHourLabel(hour: number): string {
    return `${hour}:00`;
  }

  formatAppointmentDate(dateStr: string): string {
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    const weekday = HUNGARIAN_WEEKDAYS[this.getMondayBasedDayIndex(date)];
    return `${year}. ${HUNGARIAN_MONTHS[month - 1]} ${day}. (${weekday})`;
  }

  private async loadMissingClientProfiles(appointments: Appointment[]): Promise<void> {
    const currentCache = this.clientProfiles();
    const missingIds = Array.from(
      new Set(
        appointments
          .map(a => a.userId)
          .filter(uid => uid && !(uid in currentCache))
      )
    );

    if (missingIds.length === 0) return;

    const entries = await Promise.all(
      missingIds.map(async uid => [uid, await this.userService.getUserById(uid)] as const)
    );

    this.clientProfiles.update(existing => {
      const next = { ...existing };
      for (const [uid, profile] of entries) {
        next[uid] = profile;
      }
      return next;
    });
  }

  private toEventView(appointment: Appointment, profile: UserProfile | null): CalendarEventView {
    const startMinutes = this.parseTimeToMinutes(appointment.time);
    const parsedDuration = Number(appointment.duration);
    const durationMinutes =
      Number.isFinite(parsedDuration) && parsedDuration > 0 ? Math.round(parsedDuration) : 60;
    const endMinutes = startMinutes + durationMinutes;

    const fullName = profile?.name
      ? `${profile.name.lastname} ${profile.name.firstname}`.trim()
      : 'Vendég';

    return {
      appointment,
      durationMinutes,
      startMinutes,
      endMinutes,
      endTime: this.minutesToTime(endMinutes),
      clientName: fullName || 'Vendég',
      clientPhone: profile?.phonenumber ?? '',
      clientEmail: profile?.email ?? ''
    };
  }

  private buildCalendarDay(
    date: Date,
    activeMonth: number,
    byDate: Map<string, CalendarEventView[]>
  ): CalendarDay {
    const dateStr = this.formatDate(date);
    const events = byDate.get(dateStr) ?? [];

    return {
      date,
      dateStr,
      dayNumber: date.getDate(),
      weekdayLabel: HUNGARIAN_WEEKDAYS[this.getMondayBasedDayIndex(date)],
      isToday: dateStr === this.todayStr,
      isCurrentMonth: date.getMonth() === activeMonth,
      events,
      positionedEvents: this.computePositionedEvents(events)
    };
  }

  private computePositionedEvents(events: CalendarEventView[]): PositionedCalendarEvent[] {
    if (events.length === 0) return [];

    const sorted = [...events].sort(
      (a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes
    );

    const clusters: CalendarEventView[][] = [];
    let currentCluster: CalendarEventView[] = [];
    let clusterEnd = -1;

    for (const ev of sorted) {
      const visualEnd = ev.startMinutes + Math.max(60, ev.durationMinutes);
      if (currentCluster.length === 0 || ev.startMinutes < clusterEnd) {
        currentCluster.push(ev);
        clusterEnd = Math.max(clusterEnd, visualEnd);
      } else {
        clusters.push(currentCluster);
        currentCluster = [ev];
        clusterEnd = visualEnd;
      }
    }
    if (currentCluster.length > 0) {
      clusters.push(currentCluster);
    }

    const startOffsetMinutes = this.startHour * 60;
    const maxGridMinutes = (this.endHour - this.startHour) * 60;
    const positioned: PositionedCalendarEvent[] = [];

    for (const cluster of clusters) {
      const columnEnds: number[] = [];
      const assignments: { ev: CalendarEventView; col: number }[] = [];

      for (const ev of cluster) {
        const visualEnd = ev.startMinutes + Math.max(60, ev.durationMinutes);
        let assignedCol = columnEnds.findIndex(endMin => endMin <= ev.startMinutes);
        if (assignedCol === -1) {
          assignedCol = columnEnds.length;
          columnEnds.push(visualEnd);
        } else {
          columnEnds[assignedCol] = visualEnd;
        }
        assignments.push({ ev, col: assignedCol });
      }

      const colCount = Math.max(columnEnds.length, 1);

      for (const { ev, col } of assignments) {
        const clampedStart = Math.max(0, ev.startMinutes - startOffsetMinutes);
        // Legalább 1 órás sávot foglal vizuálisan (pl. 35 perces 12:00-s foglalás -> 12:00-13:00 blokk)
        const visualDurationMinutes = Math.max(60, ev.durationMinutes);
        const clampedEnd = Math.min(maxGridMinutes, clampedStart + visualDurationMinutes);
        const visibleMinutes = Math.max(30, clampedEnd - clampedStart);

        positioned.push({
          ...ev,
          topPx: (clampedStart / 60) * this.hourHeightPx,
          heightPx: Math.max(34, (visibleMinutes / 60) * this.hourHeightPx - 3),
          leftPercent: (col / colCount) * 100,
          widthPercent: 100 / colCount
        });
      }
    }

    return positioned;
  }

  private parseTimeToMinutes(timeStr: string): number {
    const parts = String(timeStr || '08:00').trim().split(':');
    const hours = Number(parts[0]);
    const minutes = Number(parts[1] ?? 0);
    return (Number.isFinite(hours) ? hours : 8) * 60 + (Number.isFinite(minutes) ? minutes : 0);
  }

  private minutesToTime(totalMinutes: number): string {
    const normalized = Math.max(0, Math.round(totalMinutes));
    const hours = Math.floor(normalized / 60);
    const minutes = normalized % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private getMondayBasedDayIndex(date: Date): number {
    return (date.getDay() + 6) % 7;
  }

  private getStartOfWeek(date: Date): Date {
    const normalized = this.startOfDay(date);
    return this.addDays(normalized, -this.getMondayBasedDayIndex(normalized));
  }

  private addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatHungarianDate(date: Date): string {
    return `${date.getFullYear()}. ${HUNGARIAN_MONTHS[date.getMonth()]} ${date.getDate()}.`;
  }
}
