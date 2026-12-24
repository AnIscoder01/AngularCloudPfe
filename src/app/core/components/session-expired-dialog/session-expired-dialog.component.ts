import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SessionDialogService } from '../../services/session-dialog.service';

@Component({
  selector: 'app-session-expired-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="visible$ | async" class="overlay">
      <div class="dialog">
        <div class="icon"><i class="ti ti-lock"></i></div>
        <h2>Session expired</h2>
        <p>Your session has expired due to inactivity. Would you like to log in again or stay on the page?</p>
        <div class="actions">
          <button class="btn-secondary" (click)="service.stayConnected()">Stay on page</button>
          <button class="btn-primary" (click)="service.logout()">Log in again</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .overlay {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(0,0,0,0.5);
      display: flex; align-items: center; justify-content: center;
    }
    .dialog {
      background: white; border-radius: 12px;
      padding: 2rem; max-width: 400px; width: 90%;
      text-align: center;
    }
    .icon { font-size: 40px; color: #E24B4A; margin-bottom: 1rem; }
    h2 { margin: 0 0 0.5rem; font-size: 18px; font-weight: 500; }
    p { color: #888; font-size: 14px; margin: 0 0 1.5rem; }
    .actions { display: flex; gap: 12px; justify-content: center; }
    .btn-secondary {
      padding: 8px 20px; border-radius: 8px;
      border: 0.5px solid #ccc; background: white;
      cursor: pointer; font-size: 14px;
    }
    .btn-primary {
      padding: 8px 20px; border-radius: 8px;
      border: none; background: #E24B4A; color: white;
      cursor: pointer; font-size: 14px;
    }
  `]
})
export class SessionExpiredDialogComponent {
  visible$: any;
  constructor(public service: SessionDialogService) {
    this.visible$ = this.service.visible$;
  }
}
