export interface Appointment {
  id?: string;
  userId: string;
  hairdresserId: string;
  hairdresserName: string;
  serviceId: string;
  serviceName: string;
  price: number;
  duration: number;
  date: string; // 'YYYY-MM-DD'
  time: string; // '08:00' - '20:00'
  status: 'confirmed' | 'cancelled';
  createdAt: Date;
}


