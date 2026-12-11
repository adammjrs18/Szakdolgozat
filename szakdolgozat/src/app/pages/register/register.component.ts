import { Component } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UserProfile } from '../../models/user';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
        signUpForm = new FormGroup({
          email: new FormControl('', [Validators.required, Validators.email]),
          password: new FormControl('', [Validators.required, Validators.minLength(6)]),
          rePassword: new FormControl('', [Validators.required,]),
          name: new FormGroup({
              firstname: new FormControl('', [Validators.required, Validators.minLength(2)]),
              lastname: new FormControl('', [Validators.required, Validators.minLength(2)])
          }),
          birthdate: new FormControl('',[Validators.required]),
          phonenumber: new FormControl('',[Validators.required])
        });

        isLoading = false;
        showForm = true;
        signUpError = '';

        constructor(
          private router: Router,
          private authService: AuthService
        ){}

        signUp(): void{

          if(this.signUpForm.invalid){
            this.signUpError='Please correct any errors on the form before submiting';
            return;
          }

          const password = this.signUpForm.get('password')?.value;
          const rePassword = this.signUpForm.get('rePassword')?.value;

          if(password !== rePassword){
            this.signUpError='The passwords do not match';
            return;
          }

          this.isLoading = true;
          this.showForm = false;

          const userData: Partial<UserProfile> = {
            name: {
              firstname: this.signUpForm.value.name?.firstname || '',
              lastname: this.signUpForm.value.name?.lastname || ''
            },
            email: this.signUpForm.value.email || '',
            birthdate: this.signUpForm.value.birthdate || '',
            phonenumber: this.signUpForm.value.phonenumber || '',
            role: 'user',
            appointments: []
          };

          const email = this.signUpForm.value.email || '';
          const pw = this.signUpForm.value.password || '';

          this.authService.signUp(email, pw, userData)
          .then(userCrenential => {
            console.log('Registration succesfull: ', userCrenential.user);
            this.authService.updateLoginStatus(true);
            this.router.navigateByUrl('/home');
          })
          .catch(error => {
              console.log('Regisztrációs hiba', error);
              this.isLoading = false;
              this.showForm = true;

              switch(error.code){
                case 'auth/email-already-in-use':
                  this.signUpError = 'This email already in use';
                  break;
                case 'auth/invalid-email':
                  this.signUpError = 'Invalid email';
                  break;
                case 'auth/weak-password':
                  this.signUpError = 'The password is too weak. Use at least 6 characters';
                  break;
                default:
                  this.signUpError = 'An error has occured please try again later';
              }
          });
        }
}
