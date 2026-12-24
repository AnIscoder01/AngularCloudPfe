import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  username = '';
  password = '';
  errorMessage = '';

  constructor(private authService: AuthService, private router: Router) {}

  verifyLogin() {
    this.errorMessage = '';
    this.authService.login(this.username, this.password).subscribe({
      next: (data) => {
        const token = data.token || data.accessToken || data.jwt;
        localStorage.setItem('token', token);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('username', data.username);
        localStorage.setItem('roles', JSON.stringify(data.roles));
        this.router.navigate(['machines']);
      },
      error: () => { this.errorMessage = 'Invalid username or password. Please try again.'; }
    });
  }
}
