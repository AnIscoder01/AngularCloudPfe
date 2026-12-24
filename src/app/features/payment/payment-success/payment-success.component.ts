import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { PaymentService } from '../services/payment.service';

@Component({
  selector: 'app-payment-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-success.component.html',
  styleUrl: './payment-success.component.css'
})
export class PaymentSuccessComponent implements OnInit {

  loading = true;
  success = false;

  constructor(
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const sessionId = this.route.snapshot.queryParams['session_id'];
    if (!sessionId) { this.router.navigate(['/']); return; }

    this.paymentService.upgradeAfterPayment(sessionId).subscribe({
      next: () => {
        this.loading = false;
        this.success = true;
        localStorage.setItem('plan', 'PRO');
        setTimeout(() => this.router.navigate(['/machines']), 3000);
      },
      error: () => {
        this.loading = false;
        this.success = false;
      }
    });
  }
}
