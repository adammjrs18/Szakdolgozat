import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { firstValueFrom } from 'rxjs';



export const publicGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authservice = inject(AuthService);

  return authservice.currentUser.pipe(
    take(1),
    map (user => {
      if(!user){
        return true;
      }
      console.log("Already authenticated");
      router.navigate(['/home']);
      return false;
    })
  );
};



export const roleGuard: CanActivateFn = async (route) => {
  const auth = inject(Auth);
  const firestore = inject(Firestore);
  const router = inject(Router);

  // 1. Megvárjuk, hogy van-e bejelentkezett user
  const user = await firstValueFrom(authState(auth));
  if (!user) {
    return router.createUrlTree(['/login']);
  }

  // 2. Lekérjük a szerepkörét a Firestore-ból
  const snap = await getDoc(doc(firestore, `Users/${user.uid}`));
  const userRole = snap.data()?.['role'];

  // 3. Megnézzük, benne van-e a route-nál megadott szerepkörökben
  const allowedRoles: string[] = route.data['roles'] ?? [];
  if (allowedRoles.includes(userRole)) {
    return true;
  }

  return router.createUrlTree(['/home']);
};
