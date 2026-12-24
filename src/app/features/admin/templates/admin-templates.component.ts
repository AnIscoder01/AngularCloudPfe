import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin-templates.component.html',
  styleUrl: './admin-templates.component.css'
})
export class AdminTemplatesComponent implements OnInit {

  templates: any[] = [];
  vmwareVms: any[] = [];

  loading = false;
  loadingVms = false;

  showAddModal = false;

  form = {
    id: '',
    name: '',
    description: '',
    os: '',
    sshUser: '',
    sshPassword: '',
    forFormateurs: false,
    tags: ''
  };

  toast: { show: boolean; msg: string; type: 'success' | 'error' } =
    { show: false, msg: '', type: 'success' };

  OS_OPTIONS = ['Ubuntu', 'CentOS', 'Debian', 'Kali Linux', 'Windows Server', 'Fedora', 'Rocky Linux', 'Other'];

  get activeCount(): number { return this.templates.filter(t => t.active).length; }
  get formateurCount(): number { return this.templates.filter(t => t.forFormateurs).length; }

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.loading = true;
    // admin sees all templates (including inactive), use a dedicated admin endpoint
    this.http.get<any[]>('/api/templates/admin/all').subscribe({
      next: (data) => { this.templates = data; this.loading = false; },
      error: () => { this.loading = false; this.showToast('Failed to load templates', 'error'); }
    });
  }

  openAddModal(): void {
    this.form = { id: '', name: '', description: '', os: '', sshUser: '', sshPassword: '', forFormateurs: false, tags: '' };
    this.showAddModal = true;
    this.loadVmwareVms();
  }

  loadVmwareVms(): void {
    this.loadingVms = true;
    this.http.get<any[]>('/vmware/vms').subscribe({
      next: (vms) => { this.vmwareVms = vms; this.loadingVms = false; },
      error: () => { this.loadingVms = false; }
    });
  }

  selectVm(vm: any): void {
    this.form.id = vm.id;
    if (!this.form.name) {
      this.form.name = this.vmName(vm.path);
    }
  }

  vmName(path: string): string {
    if (!path) return '';
    return path.replace(/\\/g, '/').split('/').pop()?.replace('.vmx', '') ?? '';
  }

  onSubmit(): void {
    if (!this.form.id || !this.form.name || !this.form.os) {
      this.showToast('VMware ID, name and OS are required', 'error');
      return;
    }
    this.http.post('/api/templates', this.form).subscribe({
      next: () => {
        this.showAddModal = false;
        this.showToast(`Template "${this.form.name}" added successfully`, 'success');
        this.loadTemplates();
      },
      error: () => this.showToast('Failed to add template', 'error')
    });
  }

  toggleActive(t: any): void {
    const action = t.active ? 'deactivate' : 'reactivate';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} template "${t.name}"?`)) return;

    if (t.active) {
      this.http.delete(`/api/templates/${t.id}`).subscribe({
        next: () => {
          t.active = false;
          this.showToast(`"${t.name}" deactivated`, 'success');
        },
        error: () => this.showToast('Failed to deactivate', 'error')
      });
    } else {
      this.http.put(`/api/templates/${t.id}/reactivate`, {}).subscribe({
        next: () => {
          t.active = true;
          this.showToast(`"${t.name}" reactivated`, 'success');
        },
        error: () => this.showToast('Failed to reactivate', 'error')
      });
    }
  }

  private showToast(msg: string, type: 'success' | 'error'): void {
    this.toast = { show: true, msg, type };
    setTimeout(() => { this.toast.show = false; }, 3500);
  }
}
