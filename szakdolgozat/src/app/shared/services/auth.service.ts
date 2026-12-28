import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { Auth,signInWithEmailAndPassword,signOut,User,UserCredential,authState, createUserWithEmailAndPassword } from '@angular/fire/auth';
import { UserProfile } from '../../models/user';
import { collection, doc, Firestore, setDoc, getDoc } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  currentUser: Observable<User|null>
  isLoggedInSignal = signal<boolean>(false);
  userRole = signal<string | null>(null);

  constructor(
    private auth: Auth,
    private fireStore: Firestore,
    private router: Router
  ) {
    this.currentUser = authState(this.auth);

    this.currentUser.subscribe(async (user) => {
      this.isLoggedInSignal.set(!!user);

      if (user) {
        try {
          const snap = await getDoc(doc(this.fireStore, `Users/${user.uid}`));
          this.userRole.set(snap.data()?.['role'] ?? null);
        } catch (error) {
          console.error('Nem sikerült lekérni a user role-t:', error);
          this.userRole.set(null);
        }
      } else {
        this.userRole.set(null);
      }
    });
   }

   signIn(email: string, password: string):Promise<UserCredential> {
    return signInWithEmailAndPassword(this.auth, email, password)
   }

   signOut(): Promise<void> {
    localStorage.setItem('isLoggedIn', 'false');
    this.isLoggedInSignal.set(false);
    this.userRole.set(null);
    return signOut(this.auth).then(() => {
      this.router.navigateByUrl('/home');
    });
   }

   async signUp(email: string, password: string, userData: Partial<UserProfile>):Promise<UserCredential>{
    try{
      const userCredential = await createUserWithEmailAndPassword(
        this.auth,
        email,
        password
      );

      const role = userData.role ?? 'user';

      await this.createUserData(userCredential.user.uid, {
        ...userData,
        id: userCredential.user.uid,
        email: email,
        role: role,
        appointments: [],
      });

      this.userRole.set(role);
      return userCredential;
    }catch(error){
      console.log('hiba a regisztráció során', error);
      throw error;
    }
   }

   private async createUserData(userId: string, userData: Partial<UserProfile>):Promise<void> {
    const userRef = doc(collection(this.fireStore, 'Users'), userId);

    return setDoc(userRef, userData);
   }

   isLoggedIn(): Observable<User|null>{
    return this.currentUser;
   }


   getCurrentUserId(): string | null {
     return this.auth.currentUser?.uid ?? null;
   }

   updateLoginStatus(isLoggedIn: boolean): void {
    localStorage.setItem('isLoggedIn', isLoggedIn ? 'true': 'false');
   }
}
