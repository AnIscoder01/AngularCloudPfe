import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-vm-snapshots',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vm-snapshots.component.html',
  styleUrl: './vm-snapshots.component.css'
})
export class VmSnapshotsComponent implements OnInit {
  @Input() vmId!: string;
  @Input() vmName!: string;

  snapshots: any[] = [];
  loading = false;
  creating = false;
  newName = '';
  newDesc = '';
  toast: { show: boolean; msg: string; type: 'success' | 'error' } =
    { show: false, msg: '', type: 'success' };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadSnapshots();
  }

  loadSnapshots(): void {
    this.loading = true;
    this.http.get<any>(`/api/vms/${this.vmId}/snapshots`).subscribe({
      next: (data) => {
        this.snapshots = Array.isArray(data) ? data : (data?.snapshots ?? []);
        this.loading = false;
      },
      error: () => { this.snapshots = []; this.loading = false; }
    });
  }

  createSnapshot(): void {
    if (!this.newName.trim()) return;
    this.creating = true;
    this.http.post(`/api/vms/${this.vmId}/snapshots`, {
      name: this.newName,
      description: this.newDesc
    }).subscribe({
      next: () => {
        this.newName = '';
        this.newDesc = '';
        this.creating = false;
        this.loadSnapshots();
        this.showToast('Snapshot created successfully', 'success');
      },
      error: () => { this.creating = false; this.showToast('Failed to create snapshot', 'error'); }
    });
  }

  restore(snapshot: any): void {
    if (!confirm(`Restore VM to snapshot "${snapshot.name}"? The VM will revert to this state.`)) return;
    this.http.put(`/api/vms/${this.vmId}/snapshots/${snapshot.id}/restore`, {}).subscribe({
      next: () => this.showToast(`Restored to "${snapshot.name}"`, 'success'),
      error: () => this.showToast('Failed to restore snapshot', 'error')
    });
  }

  delete(snapshot: any): void {
    if (!confirm(`Delete snapshot "${snapshot.name}"?`)) return;
    this.http.delete(`/api/vms/${this.vmId}/snapshots/${snapshot.id}`).subscribe({
      next: () => {
        this.snapshots = this.snapshots.filter(s => s.id !== snapshot.id);
        this.showToast('Snapshot deleted', 'success');
      },
      error: () => this.showToast('Failed to delete snapshot', 'error')
    });
  }

  private showToast(msg: string, type: 'success' | 'error'): void {
    this.toast = { show: true, msg, type };
    setTimeout(() => { this.toast.show = false; }, 3000);
  }
}
