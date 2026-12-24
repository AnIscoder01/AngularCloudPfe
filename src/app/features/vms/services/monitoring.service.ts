import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MonitoringService {

  constructor(private http: HttpClient) {}

  getMetrics(ip: string, vmName?: string): Observable<any> {
    const params = vmName ? `ip=${ip}&vmName=${encodeURIComponent(vmName)}` : `ip=${ip}`;
    return this.http.get(`/api/monitoring?${params}`);
  }
}
