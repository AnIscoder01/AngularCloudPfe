import { Component, OnInit } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { VmwareApiService } from '../services/vmware-api.service';
import { MachineService } from '../services/machine.service';
import { PaymentService } from '../../payment/services/payment.service';
import { Machine } from '../../../shared/models/machine.model';
import { VMParam } from '../../../shared/models/vm-param.model';

@Component({
  selector: 'app-noclonedlist',
  standalone: true,
  imports: [CommonModule, NgClass],
  templateUrl: './noclonedlist.component.html',
  styleUrl: './noclonedlist.component.css'
})
export class NoclonedlistComponent implements OnInit {

  templates: any[] = [];
  newlist: any[] = [];
  showUpgradeModal = false;
  showWait = false;
  username = '';

  constructor(
    private machineService: MachineService,
    private vmApiService: VmwareApiService,
    private paymentService: PaymentService,
    private http: HttpClient
  ) {}

  get poweredOnCount()  { return this.newlist.filter(v => v.powerState === 'poweredOn').length; }
  get poweredOffCount() { return this.newlist.filter(v => v.powerState !== 'poweredOn').length; }

  vmName(path: string): string {
    if (!path) return 'Unknown';
    const parts = path.replace(/\\/g, '/').split('/');
    return parts[parts.length - 1].replace('.vmx', '');
  }

  osClass(os: string): string {
    if (!os) return 'os-default';
    const l = os.toLowerCase();
    if (l.includes('ubuntu'))  return 'os-ubuntu';
    if (l.includes('centos'))  return 'os-centos';
    if (l.includes('debian'))  return 'os-debian';
    if (l.includes('kali'))    return 'os-kali';
    if (l.includes('windows')) return 'os-windows';
    return 'os-default';
  }

  osEmoji(os: string): string {
    if (!os) return '🖥️';
    const l = os.toLowerCase();
    if (l.includes('ubuntu'))  return '🟠';
    if (l.includes('centos'))  return '🐧';
    if (l.includes('debian'))  return '🌀';
    if (l.includes('kali'))    return '🐉';
    if (l.includes('windows')) return '🪟';
    return '🖥️';
  }

  powerClass(state: string): string {
    if (state === 'poweredOn') return 'power-on';
    if (state === 'poweredOff' || state === 'powered-off') return 'power-off';
    return 'power-unk';
  }

  powerLabel(state: string): string {
    if (state === 'poweredOn') return 'Online';
    if (state === 'poweredOff' || state === 'powered-off') return 'Offline';
    return 'Unknown';
  }

  onClickClone(id: string, templateName: string, sshUser: string, sshPassword: string) {
    let name = prompt('Please give new VM name:') ?? 'NewName';
    this.showWait = true;

    this.vmApiService.addVm(name, id).subscribe({
      next: (data: any) => {
        this.showWait = false;
        alert('Machine cloned successfully!');
        let desc = prompt('Please give a description (optional):') ?? '';
        const machine: Machine = { id: data.id, name, description: desc, sshUser, sshPassword };
        this.machineService.addMachine(machine).subscribe({
          next: () => alert('Machine saved. You can now access it from My VMs.'),
          error: () => alert('Error saving machine data.')
        });
        window.location.reload();
      },
      error: (err: any) => {
        this.showWait = false;
        if (err.status === 403) {
          this.showUpgradeModal = true;
        } else {
          alert('Error cloning VM. Please try again.');
        }
      }
    });
  }

  onClickUpgrade() {
    this.showUpgradeModal = false;
    this.paymentService.createCheckout().subscribe({
      next: (data: any) => { window.location.href = data.url; },
      error: () => alert('Error creating checkout session.')
    });
  }

  ngOnInit(): void {
    this.username = localStorage.getItem('username') ?? '';

    this.http.get<any[]>('/api/templates').subscribe({
      next: (templates) => {
        this.templates = templates;
        this.newlist = templates.map(t => ({
          ...t,
          ip: 'Powered Off',
          powerState: 'powered-off',
          cpu: null,
          memory: null
        }));

        this.newlist.forEach(vm => {
          this.vmApiService.getVmPowerState(vm.id).subscribe({
            next: (d: any) => { vm.powerState = d.power_state; },
            error: () => { vm.powerState = 'unknown'; }
          });
          this.vmApiService.getVmIp(vm.id).subscribe({
            next: (d: any) => { vm.ip = d.ip ?? 'N/A'; },
            error: () => { vm.ip = 'Powered Off'; }
          });
          this.vmApiService.getVmById(vm.id).subscribe({
            next: (d: VMParam) => { vm.cpu = d.cpu.processors; vm.memory = d.memory; },
            error: () => { vm.cpu = 'N/A'; vm.memory = 'N/A'; }
          });
        });
      },
      error: () => console.error('Failed to load templates')
    });
  }
}
