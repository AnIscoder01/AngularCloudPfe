import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { VmwareApiService } from '../services/vmware-api.service';
import { PaymentService } from '../../payment/services/payment.service';
import { VMParam } from '../../../shared/models/vm-param.model';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-edit-vm',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './edit-vm.component.html',
  styleUrl: './edit-vm.component.css'
})
export class EditVmComponent implements OnInit {

  id = '';
  cpu = 0;
  memory = 0;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE' = 'FREE';
  loading = true;
  redirecting = false;

  constructor(
    private route: ActivatedRoute,
    private vmApiService: VmwareApiService,
    private paymentService: PaymentService,
    private router: Router,
    private http: HttpClient
  ) {}

  get canEdit(): boolean {
    return this.plan === 'PRO' || this.plan === 'ENTERPRISE';
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.id = params?.['id'];
    });

    // load plan and VM data in parallel
    this.http.get<any>('/api/user/me').subscribe({
      next: (data) => { this.plan = data.plan; },
      error: () => { this.plan = 'FREE'; }
    });

    this.vmApiService.getVmById(this.id).subscribe({
      next: (data: VMParam) => {
        this.id = data.id;
        this.memory = data.memory;
        this.cpu = data.cpu.processors;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  showPaywall = false;

  save() {
    if (!this.canEdit) {
      this.showPaywall = true;
      return;
    }
    this.vmApiService.updateVm(this.id, this.cpu, this.memory).subscribe({
      next: () => {
        alert('Machine updated successfully!');
        this.router.navigate(['machines']);
      },
      error: () => alert('Error updating VM.')
    });
  }

  upgrade() {
    this.redirecting = true;
    this.paymentService.createCheckout().subscribe({
      next: (data: any) => { window.open(data.url, '_blank'); },
      error: () => {
        this.redirecting = false;
        alert('Error creating checkout session.');
      }
    });
  }

  goBack() {
    this.router.navigate(['machines']);
  }
}
