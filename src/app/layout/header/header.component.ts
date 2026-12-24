import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {

  constructor(private router: Router) {}

  getUser(): string {
    return localStorage.getItem('username') ?? '';
  }

  isAdmin(): boolean {
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      return roles.includes('ROLE_ADMIN');
    } catch { return false; }
  }

  isFormateur(): boolean {
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      return roles.includes('ROLE_FORMATEUR');
    } catch { return false; }
  }

  isUser(): boolean {
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      return roles.includes('ROLE_USER') && !roles.includes('ROLE_ADMIN') && !roles.includes('ROLE_FORMATEUR');
    } catch { return false; }
  }

  getRoleBadge(): string {
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      if (roles.includes('ROLE_ADMIN')) return 'Admin';
      if (roles.includes('ROLE_FORMATEUR')) return 'Formateur';
      return 'User';
    } catch { return ''; }
  }

  isLoggedIn(): boolean {
    return this.getUser() !== '';
  }

  goHome(): void {
    if (!this.isLoggedIn()) {
      this.router.navigate(['home']);
      return;
    }
    if (this.isAdmin())      this.router.navigate(['dashboard']);
    else if (this.isFormateur()) this.router.navigate(['formateur']);
    else                     this.router.navigate(['machines']);
  }

  logOut() {
    localStorage.clear();
    this.router.navigate(['home']);
  }
}
