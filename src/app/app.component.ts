import { Component } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { SessionExpiredDialogComponent } from './core/components/session-expired-dialog/session-expired-dialog.component';
import { ChatbotComponent } from './shared/chatbot/chatbot.component';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, SessionExpiredDialogComponent, ChatbotComponent, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'cni-app';
  showHeader = true;

  constructor(private router: Router) {
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe((e: any) => {
      const noHeaderRoutes = ['/', '/home', ''];
      this.showHeader = !noHeaderRoutes.includes(e.urlAfterRedirects.split('?')[0]);
    });
  }
}
