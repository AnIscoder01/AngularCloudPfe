import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MonitoringService } from '../services/monitoring.service';

@Component({
  selector: 'app-vm-monitoring',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './vm-monitoring.component.html',
  styleUrl: './vm-monitoring.component.css'
})
export class VmMonitoringComponent implements OnInit, OnDestroy {

  @Input() ip!: string;
  @Input() vmName!: string;

  metrics: any = null;
  status: 'loading' | 'ok' | 'unavailable' = 'loading';
  private interval: any;

  constructor(private monitoringService: MonitoringService) {}

  ngOnInit(): void {
    this.fetchMetrics();
    // refresh every 10 seconds
    this.interval = setInterval(() => this.fetchMetrics(), 10000);
  }

  ngOnDestroy(): void {
    clearInterval(this.interval);
  }

  fetchMetrics(): void {
    this.monitoringService.getMetrics(this.ip, this.vmName).subscribe({
      next: (data) => {
        this.metrics = data;
        this.status = data.status === 'ok' ? 'ok' : 'unavailable';
      },
      error: () => { this.status = 'unavailable'; }
    });
  }

  alertLevel(percent: number): string {
    if (percent >= 90) return 'critical';
    if (percent >= 75) return 'warning';
    return 'normal';
  }
}
