import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SessionDialogService {
  visible$ = new BehaviorSubject<boolean>(false);

  constructor(private router: Router) {}

  show() { this.visible$.next(true); }
  hide() { this.visible$.next(false); }

  stayConnected() { this.hide(); }

  logout() {
    this.hide();
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}
