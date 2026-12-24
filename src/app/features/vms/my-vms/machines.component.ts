import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { VmwareApiService } from '../services/vmware-api.service';
import { MachineService } from '../services/machine.service';
import { Machine } from '../../../shared/models/machine.model';
import { VMParam } from '../../../shared/models/vm-param.model';
import { VmMonitoringComponent } from '../vm-monitoring/vm-monitoring.component';
import { VmSnapshotsComponent } from '../snapshots/vm-snapshots.component';
import { VmBenchmarkingComponent } from '../benchmarking/vm-benchmarking.component';

@Component({
  selector: 'app-machines',
  standalone: true,
  imports: [FormsModule, RouterModule, VmMonitoringComponent, VmSnapshotsComponent, VmBenchmarkingComponent],
  templateUrl: './machines.component.html',
  styleUrl: './machines.component.css'
})
export class MachinesComponent implements OnInit {

  listVm: any[] = [];
  showWait = false;
  username = '';
  snapshotVmId: string | null = null;
  benchVmId: string | null = null;
  plan = 'FREE';
  maxVms = 1;

  // ── Clone modal ───────────────────────────────────────────────────
  cloneModal = {
    open: false,
    sourceId: '',
    sourceName: '',
    newName: '',
    description: '',
    cloning: false,
    error: ''
  };

  openCloneModal(vm: any) {
    this.cloneModal = {
      open: true,
      sourceId: vm.id,
      sourceName: vm.name,
      newName: vm.name + '-copy',
      description: '',
      cloning: false,
      error: ''
    };
  }

  closeCloneModal() { this.cloneModal.open = false; }

  confirmClone() {
    if (!this.cloneModal.newName.trim()) {
      this.cloneModal.error = 'Please enter a name for the new VM.';
      return;
    }
    this.cloneModal.cloning = true;
    this.cloneModal.error = '';

    this.vmApiService.addVm(this.cloneModal.newName.trim(), this.cloneModal.sourceId).subscribe({
      next: (data: any) => {
        const machine: Machine = {
          id: data.id,
          name: this.cloneModal.newName.trim(),
          description: this.cloneModal.description
        };
        this.machineService.addMachine(machine).subscribe({
          next: () => {
            this.cloneModal.open = false;
            this.cloneModal.cloning = false;
            // Add to list without full reload
            this.listVm.push({
              ...machine,
              powerState: 'powered-off',
              ip: 'Powered Off',
              cpu: null,
              memory: null
            });
          },
          error: () => {
            this.cloneModal.cloning = false;
            this.cloneModal.error = 'VM cloned in VMware but failed to save in database.';
          }
        });
      },
      error: () => {
        this.cloneModal.cloning = false;
        this.cloneModal.error = 'Failed to clone VM. Check VMware Workstation is running.';
      }
    });
  }

  toggleSnapshots(vmId: string): void {
    this.snapshotVmId = this.snapshotVmId === vmId ? null : vmId;
  }

  toggleBench(vmId: string): void {
    this.benchVmId = this.benchVmId === vmId ? null : vmId;
  }

  constructor(
    private router: Router,
    private vmApiService: VmwareApiService,
    private machineService: MachineService,
    private http: HttpClient
  ) {}

  get poweredOnCount()  { return this.listVm.filter(v => v.powerState === 'poweredOn').length; }
  get poweredOffCount() { return this.listVm.filter(v => v.powerState !== 'poweredOn').length; }
  get totalRamGb()      { return Math.round(this.listVm.reduce((s, v) => s + (v.memory || 0), 0) / 1024); }

  copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!');
    });
  }

  vmName(path: string): string {
    if (!path) return 'Unknown';
    const parts = path.replace(/\\/g, '/').split('/');
    return parts[parts.length - 1].replace('.vmx', '');
  }

  onClickEdit(id: string) {
    this.router.navigateByUrl('/edit?id=' + id);
  }

  onClickClone(vm: any) { this.openCloneModal(vm); }

  onClickDelete(id: string) {
    if (!confirm('Are you sure you want to delete this VM?')) return;
    this.showWait = true;

    this.vmApiService.deleteVm(id).subscribe({
      next: () => {
        this.machineService.deleteMachine(id).subscribe({
          next: () => {
            this.showWait = false;
            alert('Machine deleted successfully!');
            this.listVm = this.listVm.filter(v => v.id !== id);
          },
          error: () => {
            this.showWait = false;
            alert('VM deleted from VMware but error removing from database.');
            window.location.reload();
          }
        });
      },
      error: () => {
        this.showWait = false;
        alert('Error deleting VM.');
      }
    });
  }

  onClickPowerOn(id: string) {
    const vm = this.listVm.find(v => v.id === id);
    if (!vm) return;

    vm.booting       = true;
    vm.powerState    = 'poweredOn';
    vm.ip            = 'Booting...';
    vm.bootSeconds   = 0;
    vm.bootProgress  = 0;

    // ── Ticker : +1s every second ──────────────────────────────────
    const ESTIMATED_BOOT_SEC = 120; // progress bar fills over ~2 min
    const ticker = setInterval(() => {
      const v = this.listVm.find(v => v.id === id);
      if (!v || !v.booting) { clearInterval(ticker); return; }
      v.bootSeconds++;
      v.bootProgress = Math.min(95, Math.round((v.bootSeconds / ESTIMATED_BOOT_SEC) * 100));
    }, 1000);

    this.vmApiService.powerVmOn(id).subscribe({
      next: () => {
        let attempts = 0;
        const ipPoller = setInterval(() => {
          attempts++;
          this.vmApiService.getVmIp(id).subscribe({
            next: (d: any) => {
              if (d.ip) {
                const v = this.listVm.find(v => v.id === id);
                if (v) {
                  v.ip           = d.ip;
                  v.booting      = false;
                  v.bootProgress = 100;
                  v.ipJustArrived = true;
                }
                clearInterval(ticker);
                clearInterval(ipPoller);
              }
            },
            error: () => {
              if (attempts >= 18) {  // ~3 min max
                const v = this.listVm.find(v => v.id === id);
                if (v) { v.ip = 'Unavailable'; v.booting = false; }
                clearInterval(ticker);
                clearInterval(ipPoller);
              }
            }
          });
        }, 10000);
      },
      error: () => {
        vm.booting = false; vm.powerState = 'powered-off'; vm.ip = 'Powered Off';
        clearInterval(ticker);
        alert('Error powering on VM.');
      }
    });
  }

  onClickPowerOff(id: string) {
    if (!confirm('Are you sure you want to power off this VM?')) return;
    this.showWait = true;
    this.vmApiService.powerVmOff(id).subscribe({
      next: () => {
        this.showWait = false;
        const vm = this.listVm.find(v => v.id === id);
        if (vm) { vm.powerState = 'powered-off'; vm.ip = 'Powered Off'; }
      },
      error: () => {
        this.showWait = false;
        alert('Error powering off VM.');
      }
    });
  }

  get quotaPercent(): number {
    return this.maxVms > 0 ? Math.round((this.listVm.length / this.maxVms) * 100) : 0;
  }

  ngOnInit(): void {
    const username = localStorage.getItem('username');
    if (!username) { this.router.navigate(['login']); return; }
    this.username = username;

    this.http.get<any>('/api/user/me').subscribe({
      next: d => { this.plan = d.plan || 'FREE'; this.maxVms = d.maxVms || 1; },
      error: () => {}
    });

    this.machineService.getMyMachines().subscribe({
      next: (myMachines: any[]) => {
        this.listVm = myMachines;

        this.listVm.forEach(vm => {
          vm.ip = 'Powered Off';
          vm.powerState = 'powered-off';
          vm.cpu = null;
          vm.memory = null;

          this.vmApiService.getVmPowerState(vm.id).subscribe({
            next: (d: any) => { vm.powerState = d.power_state; },
            error: () => { vm.powerState = 'unknown'; }
          });

          this.vmApiService.getVmIp(vm.id).subscribe({
            next: (d: any) => { vm.ip = d.ip ?? 'N/A'; },
            error: (err: string) => {
              vm.ip = err.includes('409') ? 'Powered Off' : 'Unavailable';
            }
          });

          this.vmApiService.getVmById(vm.id).subscribe({
            next: (d: VMParam) => {
              vm.cpu = d.cpu.processors;
              vm.memory = d.memory;
            },
            error: () => { vm.cpu = 'N/A'; vm.memory = 'N/A'; }
          });
        });
      },
      error: () => console.error('Failed to load user machines')
    });
  }
}
