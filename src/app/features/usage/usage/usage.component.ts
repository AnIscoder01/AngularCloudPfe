import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { UsageService } from '../services/usage.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-usage',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usage.component.html',
  styleUrl: './usage.component.css'
})
export class UsageComponent implements OnInit, AfterViewChecked, OnDestroy {

  @ViewChild('dailyChart')  dailyChartRef!:  ElementRef<HTMLCanvasElement>;
  @ViewChild('vmPieChart')  vmPieChartRef!:  ElementRef<HTMLCanvasElement>;

  activeTab: 'logs' | 'simulator' = 'logs';
  username = '';

  // ── Logs tab ────────────────────────────────────────────────────────
  logs: any[] = [];
  totalMinutes = 0;

  // ── Simulator tab ───────────────────────────────────────────────────
  summary: any = null;
  dailyData: any[] = [];
  prediction: any = null;
  simLoading = false;
  predLoading = false;
  selectedDays = 30;

  private dailyChart?: Chart;
  private vmPieChart?: Chart;
  private chartsInit = false;

  constructor(private usageService: UsageService, private http: HttpClient) {}

  // ── Computed: logs tab ───────────────────────────────────────────────
  get totalHours(): string {
    const h = Math.floor(this.totalMinutes / 60);
    const m = this.totalMinutes % 60;
    return `${h}h ${m}m`;
  }
  get estimatedCost(): string {
    return ((this.totalMinutes / 60) * 0.02).toFixed(2);
  }
  get poweredOnLogs(): any[] {
    return this.logs.filter(l => l.action === 'POWER_ON');
  }

  // ── Computed: simulator ──────────────────────────────────────────────
  get savingsVsProjected(): number {
    if (!this.prediction || !this.summary) return 0;
    return Math.round((this.prediction.predictedNextMonth - this.summary.projectedCost) * 100) / 100;
  }

  get efficiencyColor(): string {
    const s = this.prediction?.efficiencyScore ?? 0;
    if (s >= 75) return '#1D9E75';
    if (s >= 50) return '#f0a500';
    return '#E24B4A';
  }

  ngOnInit(): void {
    this.username = localStorage.getItem('username') ?? '';
    this.loadLogs();
  }

  ngAfterViewChecked(): void {
    if (this.activeTab === 'simulator' && !this.chartsInit && this.dailyChartRef) {
      this.chartsInit = true;
      if (this.dailyData.length) this.buildCharts();
    }
  }

  ngOnDestroy(): void {
    this.dailyChart?.destroy();
    this.vmPieChart?.destroy();
  }

  switchTab(tab: 'logs' | 'simulator'): void {
    this.activeTab = tab;
    if (tab === 'simulator' && !this.summary) {
      this.chartsInit = false;
      this.loadSimulator();
    }
  }

  // ── Loads ─────────────────────────────────────────────────────────────
  loadLogs(): void {
    this.usageService.getMyLogs().subscribe({
      next: (d) => { this.logs = d; },
      error: () => {}
    });
    this.usageService.getMyTotalMinutes().subscribe({
      next: (d) => { this.totalMinutes = d; },
      error: () => {}
    });
  }

  loadSimulator(): void {
    this.simLoading = true;
    this.http.get<any>('/api/consumption/summary').subscribe({
      next: (s) => {
        this.summary = s;
        this.loadDailyChart();
      },
      error: () => { this.simLoading = false; }
    });
  }

  loadDailyChart(): void {
    this.http.get<any[]>(`/api/consumption/daily?days=${this.selectedDays}`).subscribe({
      next: (d) => {
        this.dailyData = d;
        this.simLoading = false;
        if (this.chartsInit) this.buildCharts();
      },
      error: () => { this.simLoading = false; }
    });
  }

  loadPrediction(): void {
    this.predLoading = true;
    this.prediction = null;
    this.http.get<any>('/api/consumption/predict').subscribe({
      next: (p) => { this.prediction = p; this.predLoading = false; },
      error: () => { this.predLoading = false; }
    });
  }

  onDaysChange(): void {
    this.dailyChart?.destroy();
    this.loadDailyChart();
  }

  // ── Charts ────────────────────────────────────────────────────────────
  private buildCharts(): void {
    this.buildDailyChart();
    if (this.summary?.perVm?.length > 0) this.buildPieChart();
  }

  private buildDailyChart(): void {
    if (!this.dailyChartRef) return;
    this.dailyChart?.destroy();

    const labels = this.dailyData.map(d => d.date);
    const values = this.dailyData.map(d => d.cost);
    const maxCost = Math.max(...values);

    this.dailyChart = new Chart(this.dailyChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: values.map(v =>
            v === maxCost ? 'rgba(226,75,74,0.6)' : 'rgba(29,158,117,0.35)'
          ),
          borderColor: values.map(v =>
            v === maxCost ? '#E24B4A' : '#1D9E75'
          ),
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${(ctx.parsed.y ?? 0).toFixed(3)} €`
            }
          }
        },
        scales: {
          x: { ticks: { color: '#555', font: { size: 10 }, maxTicksLimit: 12 }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { ticks: { color: '#555', callback: (v: any) => v.toFixed(2) + '€', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' } }
        }
      }
    });
  }

  private buildPieChart(): void {
    if (!this.vmPieChartRef) return;
    this.vmPieChart?.destroy();

    const palette = ['#1D9E75','#378ADD','#f0a500','#a78bfa','#E24B4A','#9FE1CB'];
    const labels  = this.summary.perVm.map((v: any) => v.vmName);
    const values  = this.summary.perVm.map((v: any) => v.cost);

    this.vmPieChart = new Chart(this.vmPieChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: palette.slice(0, labels.length),
          borderColor: '#14181f',
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#888', font: { size: 11 }, padding: 12 } },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${(ctx.raw as number).toFixed(3)}€` } }
        },
        cutout: '65%'
      }
    });
  }

  // ── Formatters ────────────────────────────────────────────────────────
  formatDate(d: string): string {
    if (!d) return '-';
    return new Date(d).toLocaleString('fr-FR');
  }

  formatDuration(m: number): string {
    if (!m) return '< 1 min';
    return m < 60 ? `${m} min` : `${Math.floor(m/60)}h ${m%60}m`;
  }

  actionLabel(a: string): string {
    return { POWER_ON: 'Power On', POWER_OFF: 'Power Off', CLONE: 'Clone', DELETE: 'Delete' }[a] ?? a;
  }

  trendIcon(t: string): string {
    return { increasing: '↑', decreasing: '↓', stable: '→' }[t] ?? '→';
  }

  trendColor(t: string): string {
    return { increasing: '#E24B4A', decreasing: '#1D9E75', stable: '#f0a500' }[t] ?? '#888';
  }
}
