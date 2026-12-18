import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

import { ServiceItem } from '../../models/services';
import { Appointment } from '../../models/appointments';
import { UserProfile } from '../../models/user';
import { ServicesService } from '../../shared/services/services.service';
import { AppointmentService } from '../../shared/services/appointment.service';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-appointment',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatStepperModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './appointment.component.html',
  styleUrl: './appointment.component.scss'
})
export class AppointmentComponent implements OnInit {
  private fb = inject(FormBuilder);
  private servicesService = inject(ServicesService);
  private appointmentService = inject(AppointmentService);
  private authService = inject(AuthService);

  isCompleted = false;
  isSubmitting = false;

  services: ServiceItem[] = [];
  hairdressers: UserProfile[] = [];
  bookedTimes: string[] = [];

  timeSlots: string[] = [
    '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00',
    '18:00', '19:00', '20:00'
  ];

  // Naptár határok: mától pontosan 1 évre előre
  minDate = new Date();
  maxDate = new Date(new Date().setFullYear(new Date().getFullYear() + 1));

  // Vasárnapok tiltása a naptárban
  dateFilter = (d: Date | null): boolean => {
    const day = (d || new Date()).getDay();
    return day !== 0;
  };

  serviceForm!: FormGroup;
  hairdresserForm!: FormGroup;
  dateTimeForm!: FormGroup;

  ngOnInit(): void {
    this.servicesService.getAllServices().subscribe(data => {
      this.services = data;
    });

    this.appointmentService.getHairdressers().subscribe(data => {
      this.hairdressers = data;
    });

    this.serviceForm = this.fb.group({
      service: [null, Validators.required]
    });

    this.hairdresserForm = this.fb.group({
      hairdresser: [null, Validators.required]
    });

    this.dateTimeForm = this.fb.group({
      date: [null, Validators.required],
      time: [null, Validators.required]
    });
  }

  get selectedService(): ServiceItem | null {
    return this.serviceForm.get('service')?.value;
  }

  get selectedHairdresser(): UserProfile | null {
    return this.hairdresserForm.get('hairdresser')?.value;
  }

  get selectedDate(): Date | null {
    return this.dateTimeForm.get('date')?.value;
  }

  get selectedTime(): string | null {
    return this.dateTimeForm.get('time')?.value;
  }

  selectService(service: ServiceItem): void {
    this.serviceForm.patchValue({ service });
  }

  selectHairdresser(hairdresser: UserProfile): void {
    this.hairdresserForm.patchValue({ hairdresser });
    this.dateTimeForm.reset();
    this.bookedTimes = [];
  }

  async onDateSelected(date: Date | null): Promise<void> {
    if (!date || !this.selectedHairdresser?.id) return;

    this.dateTimeForm.patchValue({ date, time: null });
    const dateStr = this.formatDate(date);
    this.bookedTimes = await this.appointmentService.getBookedTimesForDate(
      dateStr,
      this.selectedHairdresser.id
    );
  }

  isTimeBooked(time: string): boolean {
    return this.bookedTimes.includes(time);
  }

  selectTime(time: string): void {
    if (this.isTimeBooked(time)) return;
    this.dateTimeForm.patchValue({ time });
  }

  async submitBooking(): Promise<void> {
    if (
      this.serviceForm.invalid ||
      this.hairdresserForm.invalid ||
      this.dateTimeForm.invalid ||
      this.isSubmitting
    ) {
      return;
    }

    // Igazítsd a saját AuthService-edhez, ha más néven tárolod a bejelentkezett usert
    const currentUserId = this.authService.getCurrentUserId();

    if (
      !currentUserId ||
      !this.selectedService ||
      !this.selectedHairdresser?.id ||
      !this.selectedDate ||
      !this.selectedTime
    ) {
      console.error('Hiányzó felhasználói azonosító vagy foglalási adat.');
      return;
    }

    this.isSubmitting = true;

    const hairdresserFullName =
      `${this.selectedHairdresser.name.lastname} ${this.selectedHairdresser.name.firstname}`;

    const newAppointment: Appointment = {
      userId: currentUserId,
      hairdresserId: this.selectedHairdresser.id,
      hairdresserName: hairdresserFullName,
      serviceId: this.selectedService.id,
      serviceName: this.selectedService.name,
      price: this.selectedService.price,
      duration: this.selectedService.duration,
      date: this.formatDate(this.selectedDate),
      time: this.selectedTime,
      status: 'confirmed',
      createdAt: new Date()
    };

    try {
      await this.appointmentService.createAppointment(newAppointment);
      this.isCompleted = true;
    } catch (error) {
      console.error('Hiba a foglalás mentésekor:', error);
    } finally {
      this.isSubmitting = false;
    }
  }

  reset(stepper: any): void {
    this.isCompleted = false;
    this.bookedTimes = [];
    stepper.reset();
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
