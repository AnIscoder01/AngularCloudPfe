import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Message {
  role: 'user' | 'bot';
  text: string;
  type?: string;
  time: string;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.css'
})
export class ChatbotComponent implements OnInit, AfterViewChecked {

  @ViewChild('msgList') msgList!: ElementRef;

  open = false;
  input = '';
  loading = false;
  messages: Message[] = [];

  private loggedIn = false;
  private currentUser = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loggedIn = !!localStorage.getItem('token');
    const username = localStorage.getItem('username') || '';

    // Reset conversation if user changed (different login)
    const storedUser = sessionStorage.getItem('chatbot_user');
    if (storedUser !== username) {
      this.messages = [];
      sessionStorage.setItem('chatbot_user', username);
    }

    this.currentUser = username;
    if (this.loggedIn && this.messages.length === 0) {
      this.addBot("👋 Hello! I'm your CloudApp assistant.\n\nYou can ask me to:\n• **Create a VM** with specific software (e.g. \"I need a VM with VS Code and Git\")\n• **List your VMs**\n• **Power on/off** a VM\n• Ask about your **account and plan**", 'bot');
    }
  }

  ngAfterViewChecked(): void {
    this.scrollBottom();
  }

  toggle(): void { this.open = !this.open; }

  send(): void {
    const msg = this.input.trim();
    if (!msg || this.loading) return;

    this.messages.push({ role: 'user', text: msg, time: this.now() });
    this.input = '';
    this.loading = true;

    this.http.post<any>('/api/chatbot/message', { message: msg }).subscribe({
      next: (resp) => {
        this.loading = false;
        this.addBot(resp.message, resp.type ?? 'bot');
        if (resp.provisioning && resp.packages?.length) {
          setTimeout(() => {
            this.addBot(
              '⏳ **Provisioning in progress...**\n' +
              'I\'m powering on your VM and will automatically install: ' +
              resp.packages.join(', ') +
              '.\n\n📧 You\'ll receive an email when everything is ready.',
              'info'
            );
          }, 800);
        }
      },
      error: () => {
        this.loading = false;
        this.addBot('❌ Connection error. Please try again.', 'error');
      }
    });
  }

  onEnter(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
  }

  private addBot(text: string, type: string): void {
    this.messages.push({ role: 'bot', text, type, time: this.now() });
  }

  private scrollBottom(): void {
    try {
      const el = this.msgList?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    } catch {}
  }

  private now(): string {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  formatText(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }
}
