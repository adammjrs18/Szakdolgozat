import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { UserProfile } from '../../models/user';
import { AuthService } from '../../shared/services/auth.service';
import { UserService } from '../../shared/services/user.service';

@Component({
  selector: 'app-proflie',
  imports: [
    CommonModule,
    MatCardModule,
  ],
  templateUrl: './proflie.component.html',
  styleUrl: './proflie.component.scss'
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private userService = inject(UserService);

  userProfile$!: Observable<UserProfile | null>;

  ngOnInit(): void {
    this.userProfile$ = this.userService.getCurrentUserProfile();
  }

  logout(): void {
    this.authService.signOut();
  }
}
