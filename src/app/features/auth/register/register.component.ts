import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {

  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  selectedRole: 'user' | 'formateur' = 'user';
  pendingMessage = '';
  errorMessage = '';

  constructor(private authService: AuthService, private router: Router) {}

  register() {
    this.errorMessage = '';
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.authService.register({
      username: this.username,
      email: this.email,
      password: this.password,
      role: [this.selectedRole]
    }).subscribe({
      next: (res: any) => {
        const isPending = this.selectedRole === 'formateur';
        if (isPending) {
          // Formateur requests require admin approval: redirect to login with info message
          this.pendingMessage = res?.message || 'Account created. Your Formateur request is pending admin approval.';
          setTimeout(() => this.router.navigate(['/login']), 3000);
        } else {
          // Auto-login for regular users
          this.authService.login(this.username, this.password).subscribe({
            next: (loginRes: any) => {
              localStorage.setItem('token', loginRes.token);
              localStorage.setItem('username', loginRes.username);
              localStorage.setItem('roles', JSON.stringify(loginRes.roles));
              this.router.navigate(['/profile']);
            },
            error: () => this.router.navigate(['/login'])
          });
        }
      },
      error: (err) => { this.errorMessage = 'Registration failed. Username or email may already be taken.'; }
    });
  }
}
