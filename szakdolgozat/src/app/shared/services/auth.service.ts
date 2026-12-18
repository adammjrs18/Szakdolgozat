import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { Auth,signInWithEmailAndPassword,signOut,User,UserCredential,authState, createUserWithEmailAndPassword } from '@angular/fire/auth';
import { UserProfile } from '../../models/user';
import { collection, doc, Firestore, setDoc } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  currentUser: Observable<User|null>

  constructor(
    private auth: Auth,
    private fireStore: Firestore,
    private router: Router
  ) {
    this.currentUser = authState(this.auth)
   }

   signIn(email: string, password: string):Promise<UserCredential> {
    return signInWithEmailAndPassword(this.auth, email, password)
   }

   signOut(): Promise<void> {
    localStorage.setItem('isLoggedIn', 'false');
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

      await this.createUserData(userCredential.user.uid, {
        ...userData,
        id: userCredential.user.uid,
        email: email,
        appointments: [],
      });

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
