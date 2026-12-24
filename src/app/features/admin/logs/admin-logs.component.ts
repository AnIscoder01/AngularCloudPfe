import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../services/admin.service';

@Component({
  selector: 'app-admin-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin-logs.component.html',
  styleUrl: './admin-logs.component.css'
})
export class AdminLogsComponent implements OnInit {

  allLogs: any[] = [];
  filtered: any[] = [];
  isAdmin = false;
  loading = true;

  filterAction = '';
  filterUser   = '';

  constructor(private adminService: AdminService, private router: Router) {}

  ngOnInit(): void {
    const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
    this.isAdmin = roles.includes('ROLE_ADMIN');
    if (!this.isAdmin) { this.router.navigate(['/machines']); return; }

    this.adminService.getAllLogs().subscribe({
      next: (logs) => { this.allLogs = logs; this.filtered = logs; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  applyFilters(): void {
    this.filtered = this.allLogs.filter(log => {
      const matchAction = !this.filterAction || log.action === this.filterAction;
      const matchUser   = !this.filterUser   ||
        (log.user?.username ?? '').toLowerCase().includes(this.filterUser.toLowerCase());
      return matchAction && matchUser;
    });
  }

  clearFilters(): void {
    this.filterAction = '';
    this.filterUser   = '';
    this.filtered = this.allLogs;
  }

  get powerOnCount()  { return this.allLogs.filter(l => l.action === 'POWER_ON').length;  }
  get powerOffCount() { return this.allLogs.filter(l => l.action === 'POWER_OFF').length; }
  get cloneCount()    { return this.allLogs.filter(l => l.action === 'CLONE').length;      }
  get deleteCount()   { return this.allLogs.filter(l => l.action === 'DELETE').length;     }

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
