import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';

export const appConfig: ApplicationConfig = {
  providers: [provideZoneChangeDetection({ eventCoalescing: true }),
     provideRouter(routes),
     provideFirebaseApp(() => initializeApp({
      projectId: "szakdolgozat-4d741",
        appId: "1:565912722355:web:351d0f9c4bca1acc0249c6",
        storageBucket: "szakdolgozat-4d741.firebasestorage.app",
        apiKey: "AIzaSyCKDt-m2W0BX-8GC7w89CWUoFJWfqVb51c",
        authDomain: "szakdolgozat-4d741.firebaseapp.com",
        messagingSenderId: "565912722355",
       })), provideAuth(() => getAuth()), provideFirestore(() => getFirestore())]
};
