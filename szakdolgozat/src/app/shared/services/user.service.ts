import { Injectable, EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { Observable, of, switchMap } from 'rxjs';
import { User } from '@angular/fire/auth';
import { Firestore, collection, doc, docData, setDoc, updateDoc } from '@angular/fire/firestore';
import { UserProfile } from '../../models/user';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  private authService = inject(AuthService);

  getCurrentUserProfile(): Observable<UserProfile | null> {
    return this.authService.currentUser.pipe(
      switchMap((user: User | null) => {
        if (!user) {
          return of(null);
        }

        return runInInjectionContext(this.injector, () => {
          const userDocRef = doc(collection(this.firestore, 'Users'), user.uid);
          return docData(userDocRef, { idField: 'id' }) as Observable<UserProfile | undefined>;
        }).pipe(
          switchMap((profile) => of(profile ?? null))
        );
      })
    );
  }
}
