import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Observable } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { ServicesService } from '../../shared/services/services.service';
import { ServiceItem } from '../../models/services';

@Component({
  selector: 'app-services',
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
  ],
  templateUrl: './services.component.html',
  styleUrl: './services.component.scss'
})
export class ServicesComponent {
  private servicesService = inject(ServicesService);
  private router = inject(Router);

  services$: Observable<ServiceItem[]> = this.servicesService.getAllServices();

}
