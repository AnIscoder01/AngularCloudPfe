import {
  Component, Input, OnInit, OnDestroy,
  ViewChild, ElementRef, AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-vm-benchmarking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vm-benchmarking.component.html',
  styleUrl: './vm-benchmarking.component.css'
})
export class VmBenchmarkingComponent implements OnInit, AfterViewInit, OnDestroy {

  @Input() vmIp!: string;
  @Input() vmName!: string;

  @ViewChild('cpuCanvas')  cpuCanvas!:  ElementRef<HTMLCanvasElement>;
  @ViewChild('ramCanvas')  ramCanvas!:  ElementRef<HTMLCanvasElement>;
  @ViewChild('diskCanvas') diskCanvas!: ElementRef<HTMLCanvasElement>;

  selectedHours = 24;
  loading = false;
  records: any[] = [];

  private cpuChart?:  Chart;
  private ramChart?:  Chart;
  private diskChart?: Chart;
  private chartsReady = false;

  constructor(private http: HttpClient) {}

  ngOnInit(): void { this.load(); }

  ngAfterViewInit(): void {
    this.chartsReady = true;
    if (this.records.length) this.buildCharts();
  }

  ngOnDestroy(): void {
    this.cpuChart?.destroy();
    this.ramChart?.destroy();
    this.diskChart?.destroy();
  }

  load(): void {
    this.loading = true;
    this.http.get<any[]>(`/api/metrics/history?ip=${this.vmIp}&hours=${this.selectedHours}`)
      .subscribe({
        next: (data) => {
          this.records = data;
          this.loading = false;
          if (this.chartsReady) this.buildCharts();
        },
        error: () => { this.loading = false; }
      });
  }

  get avgCpu():  number { return this.avg('cpuPercent');  }
  get avgRam():  number { return this.avg('ramPercent');  }
  get avgDisk(): number { return this.avg('diskPercent'); }
  get maxCpu():  number { return this.max('cpuPercent');  }
  get maxRam():  number { return this.max('ramPercent');  }

  private avg(key: string): number {
    if (!this.records.length) return 0;
    return Math.round(this.records.reduce((s, r) => s + r[key], 0) / this.records.length * 10) / 10;
  }
  private max(key: string): number {
    if (!this.records.length) return 0;
    return Math.round(Math.max(...this.records.map(r => r[key])) * 10) / 10;
  }

  private buildCharts(): void {
    const labels = this.records.map(r =>
      new Date(r.recordedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    );

    const gridColor  = 'rgba(255,255,255,0.06)';
    const tickColor  = '#555';
    const pointRadius = this.records.length > 60 ? 0 : 2;

    const baseOptions: any = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      plugins: { legend: { display: false } },
      scales: {
        x: {
          ticks: { color: tickColor, maxTicksLimit: 8, font: { size: 10 } },
          grid:  { color: gridColor }
        },
        y: {
          min: 0, max: 100,
          ticks: { color: tickColor, callback: (v: any) => v + '%', font: { size: 10 } },
          grid:  { color: gridColor }
        }
      }
    };

    this.cpuChart?.destroy();
    this.ramChart?.destroy();
    this.diskChart?.destroy();

    const makeDataset = (values: number[], color: string) => ({
      data: values,
      borderColor: color,
      backgroundColor: color.replace(')', ', 0.08)').replace('rgb', 'rgba'),
      borderWidth: 1.5,
      pointRadius,
      pointHoverRadius: 4,
      fill: true,
      tension: 0.3
    });

    this.cpuChart = new Chart(this.cpuCanvas.nativeElement, {
      type: 'line',
      data: { labels, datasets: [makeDataset(this.records.map(r => r.cpuPercent), 'rgb(55,138,221)')] },
      options: baseOptions
    });

    this.ramChart = new Chart(this.ramCanvas.nativeElement, {
      type: 'line',
      data: { labels, datasets: [makeDataset(this.records.map(r => r.ramPercent), 'rgb(29,158,117)')] },
      options: baseOptions
    });

    this.diskChart = new Chart(this.diskCanvas.nativeElement, {
      type: 'line',
      data: { labels, datasets: [makeDataset(this.records.map(r => r.diskPercent), 'rgb(240,165,0)')] },
      options: baseOptions
    });
  }
}
