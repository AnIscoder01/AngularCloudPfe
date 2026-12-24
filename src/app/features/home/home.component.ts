import { Component, OnInit, OnDestroy, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterModule, CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {

  @ViewChildren('animEl') animElements!: QueryList<ElementRef>;

  terminalLines = [
    { text: '$ clone vm --template centos9 --name my-server', delay: 0 },
    { text: '  ✓ Cloning template...', delay: 800 },
    { text: '  ✓ VM created: ID 5C4A2B1D', delay: 1400 },
    { text: '$ power on my-server', delay: 2200 },
    { text: '  ✓ Booting...', delay: 2900 },
    { text: '  ✓ IP assigned: 192.168.140.132', delay: 3700 },
    { text: '$ ssh anis@192.168.140.132', delay: 4500 },
    { text: '  ✓ Connected — Welcome to CloudApp', delay: 5200 },
  ];

  visibleLines: { text: string; visible: boolean }[] = [];
  private timers: any[] = [];
  private observer!: IntersectionObserver;

  constructor(private router: Router) {}

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  goDashboard(): void {
    try {
      const roles: string[] = JSON.parse(localStorage.getItem('roles') || '[]');
      if (roles.includes('ROLE_ADMIN'))      this.router.navigate(['dashboard']);
      else if (roles.includes('ROLE_FORMATEUR')) this.router.navigate(['formateur']);
      else                                   this.router.navigate(['machines']);
    } catch {
      this.router.navigate(['machines']);
    }
  }

  ngOnInit(): void {
    this.visibleLines = this.terminalLines.map(l => ({ text: l.text, visible: false }));
    this.startTerminalAnimation();
    this.setupScrollObserver();
  }

  ngOnDestroy(): void {
    this.timers.forEach(t => clearTimeout(t));
    if (this.observer) this.observer.disconnect();
  }

  startTerminalAnimation(): void {
    this.terminalLines.forEach((line, i) => {
      const t = setTimeout(() => {
        this.visibleLines[i].visible = true;
      }, line.delay);
      this.timers.push(t);
    });
  }

  setupScrollObserver(): void {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
        }
      });
    }, { threshold: 0.15 });

    setTimeout(() => {
      document.querySelectorAll('.anim-el').forEach(el => {
        this.observer.observe(el);
      });
    }, 100);
  }
}
