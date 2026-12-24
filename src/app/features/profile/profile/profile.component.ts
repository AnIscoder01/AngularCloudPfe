import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { MachineService } from '../../vms/services/machine.service';
import { UsageService } from '../../usage/services/usage.service';
import { PaymentService } from '../../payment/services/payment.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {

  username = '';
  plan = 'FREE';
  vmCount = 0;
  totalMinutes = 0;
  isAdmin = false;
  upgradeLoading = false;
  upgradeMessage = '';

  constructor(
    private machineService: MachineService,
    private usageService: UsageService,
    private paymentService: PaymentService,
    private router: Router
  ) {}

  get totalHours(): string {
    const h = Math.floor(this.totalMinutes / 60);
    const m = this.totalMinutes % 60;
    return `${h}h ${m}m`;
  }

  get estimatedCost(): string {
    return ((this.totalMinutes / 60) * 0.05).toFixed(2);
  }

  get maxVms(): number {
    return this.isAdmin ? 999 : this.plan === 'PRO' ? 5 : 1;
  }

  get planColor(): string {
    if (this.isAdmin) return 'admin';
    return this.plan === 'PRO' ? 'pro' : 'free';
  }

  ngOnInit(): void {
    const u = localStorage.getItem('username');
    if (!u) { this.router.navigate(['login']); return; }
    this.username = u;

    const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
    this.isAdmin = roles.includes('ROLE_ADMIN');
    this.plan = this.isAdmin ? 'ADMIN' : 'FREE';

    this.machineService.getMyMachines().subscribe({
      next: (machines) => { this.vmCount = machines.length; },
      error: () => {}
    });

    this.usageService.getMyTotalMinutes().subscribe({
      next: (minutes) => { this.totalMinutes = minutes; },
      error: () => {}
    });
  }

  upgradeToPro(): void {
    this.upgradeLoading = true;
    this.upgradeMessage = '';
    this.paymentService.upgradeFree().subscribe({
      next: (res: any) => {
        this.plan = 'PRO';
        localStorage.setItem('plan', 'PRO');
        this.upgradeLoading = false;
        this.upgradeMessage = 'Your account is now PRO!';
      },
      error: () => {
        this.upgradeLoading = false;
        this.upgradeMessage = 'Upgrade failed. Please try again.';
      }
    });
  }

  downgradeToFree(): void {
    this.upgradeLoading = true;
    this.upgradeMessage = '';
    this.paymentService.downgradeFree().subscribe({
      next: () => {
        this.plan = 'FREE';
        localStorage.setItem('plan', 'FREE');
        this.upgradeLoading = false;
        this.upgradeMessage = 'Account downgraded to FREE.';
      },
      error: () => {
        this.upgradeLoading = false;
        this.upgradeMessage = 'Downgrade failed.';
      }
    });
  }
}
