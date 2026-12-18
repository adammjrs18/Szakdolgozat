import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  arrayUnion
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { Appointment } from '../../models/appointments';
import { UserProfile } from '../../models/user';

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {
  private firestore = inject(Firestore);

  // Fodrászok lekérése a Users kollekcióból role alapján
  getHairdressers(): Observable<UserProfile[]> {
    const usersRef = collection(this.firestore, 'Users');
    const q = query(usersRef, where('role', '==', 'hairdresser'));
    return collectionData(q, { idField: 'id' }) as Observable<UserProfile[]>;
  }

  // Adott nap és adott fodrász foglalt időpontjainak lekérése
  async getBookedTimesForDate(dateStr: string, hairdresserId: string): Promise<string[]> {
    const appointmentsRef = collection(this.firestore, 'Appointments');
    const q = query(
      appointmentsRef,
      where('date', '==', dateStr),
      where('hairdresserId', '==', hairdresserId),
      where('status', '==', 'confirmed')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data()['time'] as string);
  }

  // Foglalás mentése + ID hozzáadása a vendég és a fodrász profiljához is
  async createAppointment(appointment: Appointment): Promise<string> {
    const appointmentsRef = collection(this.firestore, 'Appointments');
    const docRef = await addDoc(appointmentsRef, appointment);

    const userRef = doc(this.firestore, `Users/${appointment.userId}`);
    await updateDoc(userRef, {
      appointments: arrayUnion(docRef.id)
    });

    const hairdresserRef = doc(this.firestore, `Users/${appointment.hairdresserId}`);
    await updateDoc(hairdresserRef, {
      appointments: arrayUnion(docRef.id)
    });

    return docRef.id;
  }

  // Vendég saját foglalásai
  getUserAppointments(userId: string): Observable<Appointment[]> {
    const ref = collection(this.firestore, 'Appointments');
    const q = query(ref, where('userId', '==', userId));
    return collectionData(q, { idField: 'id' }) as Observable<Appointment[]>;
  }

  // Fodrász saját beérkezett foglalásai
  getHairdresserAppointments(hairdresserId: string): Observable<Appointment[]> {
    const ref = collection(this.firestore, 'Appointments');
    const q = query(ref, where('hairdresserId', '==', hairdresserId));
    return collectionData(q, { idField: 'id' }) as Observable<Appointment[]>;
  }

  // Admin nézet: összes foglalás
  getAllAppointments(): Observable<Appointment[]> {
    const ref = collection(this.firestore, 'Appointments');
    return collectionData(ref, { idField: 'id' }) as Observable<Appointment[]>;
  }
}
