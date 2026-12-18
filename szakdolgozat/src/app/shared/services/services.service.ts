import { Injectable, inject } from '@angular/core';
import { Firestore, collection, collectionData } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { ServiceItem } from '../../models/services';

@Injectable({
  providedIn: 'root'
})
export class ServicesService {

  private firestore = inject(Firestore);

  getAllServices(): Observable<ServiceItem[]> {
    const servicesRef = collection(this.firestore, 'Services');
    return collectionData(servicesRef, { idField: 'id' }) as Observable<ServiceItem[]>;
  }
}
