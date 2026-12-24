import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-formateur-dashboard',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './formateur-dashboard.component.html',
  styleUrl: './formateur-dashboard.component.css'
})
export class FormateurDashboardComponent implements OnInit {

  templates: any[] = [];
  sessions:  any[] = [];
  username = '';

  // Deploy modal
  modal = {
    open: false,
    templateId: '',
    templateName: '',
    sessionName: '',
    count: 3,
    deploying: false,
    error: '',
    result: null as any
  };

  toast = { show: false, msg: '', success: true };

  constructor(private http: HttpClient) {}

  private headers() {
    return new HttpHeaders({ Authorization: 'Bearer ' + localStorage.getItem('token') });
  }

  ngOnInit() {
    this.username = localStorage.getItem('username') || '';
    this.loadTemplates();
    this.loadSessions();
  }

  loadTemplates() {
    this.http.get<any[]>('/api/formateur/templates', { headers: this.headers() })
      .subscribe({ next: d => this.templates = d, error: () => this.templates = [] });
  }

  loadSessions() {
    this.http.get<any[]>('/api/formateur/my-sessions', { headers: this.headers() })
      .subscribe({
        next: vms => {
          this.sessions = vms.map(v => ({ ...v, powerState: 'unknown', ip: '—', loadingPower: true }));
          this.sessions.forEach(vm => this.refreshVmState(vm));
        },
        error: () => this.sessions = []
      });
  }

  refreshVmState(vm: any) {
    vm.loadingPower = true;
    const jsonHeaders = this.headers().set('Accept', 'application/json');
    this.http.get<any>(`/vmware/vms/${vm.id}/power`, { headers: jsonHeaders }).subscribe({
      next: d => { vm.powerState = d.power_state ?? d.powerState ?? 'unknown'; vm.loadingPower = false; },
      error: () => { vm.powerState = 'unknown'; vm.loadingPower = false; }
    });
    this.http.get<any>(`/vmware/vms/${vm.id}/ip`, { headers: jsonHeaders }).subscribe({
      next: d => { vm.ip = d.ip || '—'; },
      error: () => { vm.ip = '—'; }
    });
  }

  powerOn(vm: any) {
    vm.powerState = 'booting'; vm.ip = 'Booting...';
    const headers = this.headers().set('Content-Type', 'text/plain');
    this.http.put(`/vmware/vms/${vm.id}/power`, 'on', { headers }).subscribe({
      next: () => {
        this.showToast(`▶ ${vm.name} starting...`, true);
        setTimeout(() => this.refreshVmState(vm), 8000);
      },
      error: () => { vm.powerState = 'unknown'; this.showToast(`Failed to start ${vm.name}`, false); }
    });
  }

  powerOff(vm: any) {
    if (!confirm(`Power off "${vm.name}"?`)) return;
    const headers = this.headers().set('Content-Type', 'text/plain');
    this.http.put(`/vmware/vms/${vm.id}/power`, 'off', { headers }).subscribe({
      next: () => { vm.powerState = 'powered-off'; vm.ip = '—'; this.showToast(`⏹ ${vm.name} powered off`, true); },
      error: () => this.showToast(`Failed to stop ${vm.name}`, false)
    });
  }

  deleteVm(id: string, name: string) {
    if (!confirm(`Delete VM "${name}"?`)) return;
    this.http.delete(`/api/machines/${id}`, { headers: this.headers() }).subscribe({
      next: () => {
        this.sessions = this.sessions.filter(s => s.id !== id);
        this.showToast('VM deleted.', true);
      },
      error: () => this.showToast('Failed to delete VM.', false)
    });
  }

  deleteSession(sessionName: string) {
    const vms = this.sessionGroups.find(g => g.name === sessionName)?.vms || [];
    if (!vms.length) return;
    if (!confirm(`Delete all ${vms.length} VMs in session "${sessionName}"?`)) return;
    vms.forEach(vm => {
      this.http.delete(`/api/machines/${vm.id}`, { headers: this.headers() }).subscribe({
        next: () => { this.sessions = this.sessions.filter(s => s.id !== vm.id); },
        error: () => {}
      });
    });
    this.showToast(`Session "${sessionName}" deleted.`, true);
  }

  openDeploy(t: any) {
    this.modal = {
      open: true,
      templateId: t.id,
      templateName: t.name,
      sessionName: 'session-' + (t.name?.toLowerCase().replace(/\s+/g, '-') || 'training'),
      count: 3,
      deploying: false,
      error: '',
      result: null
    };
  }

  closeDeploy() { this.modal.open = false; }

  deploy() {
    if (!this.modal.sessionName.trim()) { this.modal.error = 'Please enter a session name.'; return; }
    if (this.modal.count < 1 || this.modal.count > 20) { this.modal.error = 'Count must be between 1 and 20.'; return; }

    this.modal.deploying = true;
    this.modal.error = '';
    this.modal.result = null;

    this.http.post<any>('/api/formateur/session', {
      templateId:  this.modal.templateId,
      sessionName: this.modal.sessionName.trim(),
      count:       this.modal.count
    }, { headers: this.headers() }).subscribe({
      next: res => {
        this.modal.deploying = false;
        this.modal.result = res;
        this.loadSessions();
        this.showToast(`✅ ${res.count} VM(s) deployed!`, true);
      },
      error: err => {
        this.modal.deploying = false;
        this.modal.error = err?.error?.error || 'Deployment failed.';
      }
    });
  }

  copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
  }

  private showToast(msg: string, success: boolean) {
    this.toast = { show: true, msg, success };
    setTimeout(() => this.toast.show = false, 3500);
  }

  countRunning(vms: any[]): number {
    return vms.filter(v => v.powerState === 'poweredOn').length;
  }

  // ── Computed getters ──────────────────────────────────────────────────

  get totalVms() { return this.sessions.length; }
  get runningVms() { return this.sessions.filter(v => v.powerState === 'poweredOn').length; }

  openChatbot(): void {
    const btn = document.querySelector('.fab') as HTMLElement;
    if (btn) btn.click();
  }

  get sessionGroups(): { name: string; vms: any[] }[] {
    const groups: { [key: string]: any[] } = {};
    for (const vm of this.sessions) {
      const match = vm.name?.match(/^(.+)-(\d+)$/);
      const key = match ? match[1] : (vm.name || 'ungrouped');
      if (!groups[key]) groups[key] = [];
      groups[key].push(vm);
    }
    return Object.entries(groups).map(([name, vms]) => ({
      name,
      vms: [...vms].sort((a, b) => {
        const na = parseInt(a.name?.match(/-(\d+)$/)?.[1] || '0');
        const nb = parseInt(b.name?.match(/-(\d+)$/)?.[1] || '0');
        return na - nb;
      })
    }));
  }
}
