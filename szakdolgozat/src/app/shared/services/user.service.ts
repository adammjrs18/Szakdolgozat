import { Injectable, EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { Observable, of, switchMap } from 'rxjs';
import { User } from '@angular/fire/auth';
import { Firestore, collection, doc, docData, setDoc, updateDoc, getDoc } from '@angular/fire/firestore';
import { UserProfile } from '../../models/user';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  private authService = inject(AuthService);
  private userCache = new Map<string, UserProfile | null>();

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

  async getUserById(userId: string): Promise<UserProfile | null> {
    if (this.userCache.has(userId)) {
      return this.userCache.get(userId) ?? null;
    }

    try {
      const userDocRef = doc(this.firestore, `Users/${userId}`);
      const snap = await getDoc(userDocRef);
      const profile = snap.exists()
        ? ({ id: snap.id, ...snap.data() } as UserProfile)
        : null;
      this.userCache.set(userId, profile);
      return profile;
    } catch (error) {
      console.error('Nem sikerült lekérni a felhasználó adatait:', error);
      return null;
    }
  }
}
