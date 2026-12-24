import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../services/admin.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css'
})
export class AdminUsersComponent implements OnInit {

  users: any[] = [];
  pendingFormateurs: any[] = [];
  isAdmin = false;

  // Modal: VMs of a user
  vmModal: { open: boolean; user: any; vms: any[]; loading: boolean } =
    { open: false, user: null, vms: [], loading: false };

  // Modal: send message
  msgModal: { open: boolean; user: any; subject: string; body: string; sending: boolean } =
    { open: false, user: null, subject: '', body: '', sending: false };

  toast: { show: boolean; msg: string; type: 'success' | 'error' } =
    { show: false, msg: '', type: 'success' };

  constructor(
    private adminService: AdminService,
    private http: HttpClient,
    private router: Router
  ) {}

  get totalUsers(): number { return this.users.length; }
  get proUsers():   number { return this.users.filter(u => u.plan === 'PRO').length; }
  get freeUsers():  number { return this.users.filter(u => u.plan === 'FREE' || !u.plan).length; }

  ngOnInit(): void {
    const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
    this.isAdmin = roles.includes('ROLE_ADMIN');
    if (!this.isAdmin) { this.router.navigate(['/machines']); return; }
    this.loadUsers();
  }

  loadUsers(): void {
    this.adminService.getUserList().subscribe({
      next: (data) => { this.users = data; },
      error: () => this.showToast('Failed to load users', 'error')
    });
    this.loadPendingFormateurs();
  }

  loadPendingFormateurs(): void {
    this.http.get<any[]>('/api/admin/users/pending-formateurs').subscribe({
      next: (data) => { this.pendingFormateurs = data; },
      error: () => {}
    });
  }

  onApproveFormateur(user: any): void {
    if (!confirm(`Approve Formateur role for "${user.username}"?`)) return;
    this.http.post(`/api/admin/users/${user.id}/approve-formateur`, {}).subscribe({
      next: () => {
        this.pendingFormateurs = this.pendingFormateurs.filter(u => u.id !== user.id);
        this.loadUsers();
        this.showToast(`${user.username} approved as Formateur`, 'success');
      },
      error: () => this.showToast('Failed to approve', 'error')
    });
  }

  onRejectFormateur(user: any): void {
    if (!confirm(`Reject Formateur request for "${user.username}"?`)) return;
    this.http.post(`/api/admin/users/${user.id}/reject-formateur`, {}).subscribe({
      next: () => {
        this.pendingFormateurs = this.pendingFormateurs.filter(u => u.id !== user.id);
        this.loadUsers();
        this.showToast(`${user.username}'s request rejected`, 'success');
      },
      error: () => this.showToast('Failed to reject', 'error')
    });
  }

  // 1 — Change plan
  onChangePlan(user: any, plan: string): void {
    if (!confirm(`Change "${user.username}" plan to ${plan}?`)) return;
    this.http.put(`/api/admin/users/${user.id}/plan`, { plan }).subscribe({
      next: () => {
        user.plan = plan;
        user.maxVms = plan === 'PRO' ? 5 : plan === 'ENTERPRISE' ? 999 : 1;
        this.showToast(`${user.username} is now on ${plan} plan`, 'success');
      },
      error: () => this.showToast('Failed to change plan', 'error')
    });
  }

  // 2 — Change role
  onChangeRole(user: any, role: string): void {
    if (!confirm(`Assign role ${role} to "${user.username}"?`)) return;
    this.http.put(`/api/admin/users/${user.id}/role`, { role }).subscribe({
      next: (res: any) => {
        user.roles = [res.role];
        this.showToast(`${user.username} is now ${res.role}`, 'success');
      },
      error: () => this.showToast('Failed to change role', 'error')
    });
  }

  // 3 — View VMs
  onViewVms(user: any): void {
    this.vmModal = { open: true, user, vms: [], loading: true };
    this.http.get<any[]>(`/api/admin/users/${user.id}/vms`).subscribe({
      next: (vms) => { this.vmModal.vms = vms; this.vmModal.loading = false; },
      error: () => { this.vmModal.loading = false; this.showToast('Failed to load VMs', 'error'); }
    });
  }

  // 3 — Force power off
  onForceOff(vm: any): void {
    if (!confirm(`Force power off "${vm.name}"?`)) return;
    this.http.put(`/api/admin/vms/${vm.id}/poweroff`, {}).subscribe({
      next: () => { vm.status = 'off'; this.showToast(`${vm.name} powered off`, 'success'); },
      error: () => this.showToast('Failed to power off VM', 'error')
    });
  }

  // 4 — Reset password
  onResetPassword(user: any): void {
    if (!confirm(`Reset password for "${user.username}"? A temporary password will be sent to ${user.email}.`)) return;
    this.http.post(`/api/admin/users/${user.id}/reset-password`, {}).subscribe({
      next: () => this.showToast(`Password reset email sent to ${user.email}`, 'success'),
      error: () => this.showToast('Failed to reset password', 'error')
    });
  }

  // 5 — Send message
  openMessageModal(user: any): void {
    this.msgModal = { open: true, user, subject: '', body: '', sending: false };
  }

  sendMessage(): void {
    if (!this.msgModal.body.trim()) return;
    this.msgModal.sending = true;
    this.http.post(`/api/admin/users/${this.msgModal.user.id}/message`, {
      subject: this.msgModal.subject || 'Message from CloudApp',
      message: this.msgModal.body
    }).subscribe({
      next: () => {
        this.msgModal.open = false;
        this.showToast(`Message sent to ${this.msgModal.user.email}`, 'success');
      },
      error: () => { this.msgModal.sending = false; this.showToast('Failed to send message', 'error'); }
    });
  }

  // 6 — Suspend / unsuspend
  onToggleSuspend(user: any): void {
    const action = user.suspended ? 'reactivate' : 'suspend';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} account "${user.username}"?`)) return;
    this.http.put(`/api/admin/users/${user.id}/suspend`, { suspended: !user.suspended }).subscribe({
      next: () => {
        user.suspended = !user.suspended;
        this.showToast(`${user.username} ${user.suspended ? 'suspended' : 'reactivated'}`, 'success');
      },
      error: () => this.showToast('Failed to update account status', 'error')
    });
  }

  // Delete
  onDeleteUser(user: any): void {
    if (!confirm(`Permanently delete "${user.username}"? This cannot be undone.`)) return;
    this.adminService.deleteUser(user.id).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== user.id);
        this.showToast(`${user.username} deleted`, 'success');
      },
      error: () => this.showToast('Failed to delete user', 'error')
    });
  }

  planColor(plan: string): string {
    if (plan === 'PRO') return 'pro';
    if (plan === 'ENTERPRISE') return 'ent';
    return 'free';
  }

  private showToast(msg: string, type: 'success' | 'error'): void {
    this.toast = { show: true, msg, type };
    setTimeout(() => { this.toast.show = false; }, 3500);
  }
}
