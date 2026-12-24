import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../services/admin.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  username = '';
  isAdmin = false;
  stats: any = null;
  recentLogs: any[] = [];
  loading = true;

  constructor(private adminService: AdminService, private router: Router) {}

  ngOnInit() {
    this.username = localStorage.getItem('username') ?? '';
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      this.isAdmin = roles.includes('ROLE_ADMIN');
    } catch { this.isAdmin = false; }

    if (!this.isAdmin) { this.router.navigate(['/machines']); return; }

    this.adminService.getStats().subscribe({
      next: (data) => { this.stats = data; this.loading = false; },
      error: () => { this.loading = false; }
    });

    this.adminService.getAllLogs().subscribe({
      next: (logs) => { this.recentLogs = logs.slice(0, 8); },
      error: () => {}
    });
  }

  actionColor(action: string): string {
    switch (action) {
      case 'POWER_ON':  return 'green';
      case 'POWER_OFF': return 'red';
      case 'CLONE':     return 'blue';
      case 'DELETE':    return 'orange';
      default: return 'gray';
    }
  }

  actionIcon(action: string): string {
    switch (action) {
      case 'POWER_ON':  return '▶';
      case 'POWER_OFF': return '⏹';
      case 'CLONE':     return '⧉';
      case 'DELETE':    return '🗑';
      default: return '•';
    }
  }
}
