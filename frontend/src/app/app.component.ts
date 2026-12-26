import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { io, Socket } from 'socket.io-client';

interface ServicePoint {
  id: string;
  code: string;
  name: string;
  floor: string;
  waitingCount: number;
  inServiceCount: number;
  estimatedWaitMinutes: number;
  congested: boolean;
}

interface QueueToken {
  id: string;
  tokenNumber: string;
  patientName: string;
  contactEmail?: string | null;
  appointmentCode?: string | null;
  triage: string;
  status: string;
  counterName?: string | null;
  servicePoint: { id: string; code: string; name: string };
}

interface NotificationLog {
  id: string;
  channel: 'SMS' | 'EMAIL';
  recipient: string;
  message: string;
  status: string;
  createdAt: string;
}

interface ThroughputMetrics {
  waitingTotal: number;
  inServiceTotal: number;
  completedToday: number;
  noShowToday: number;
  congestedCount: number;
  avgWaitMinutes: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:8103/api';
  private socket?: Socket;

  servicePoints = signal<ServicePoint[]>([]);
  tokens = signal<QueueToken[]>([]);
  notifications = signal<NotificationLog[]>([]);
  throughput = signal<ThroughputMetrics>({
    waitingTotal: 0,
    inServiceTotal: 0,
    completedToday: 0,
    noShowToday: 0,
    congestedCount: 0,
    avgWaitMinutes: 0,
  });
  token = signal<string | null>(localStorage.getItem('queuesense_token'));
  statusMsg = signal<string>('');
  errorMsg = signal<string>('');

  patientName = '';
  contactPhone = '';
  contactEmail = '';
  appointmentCode = '';
  triage = 'URGENT';
  selectedSpId = '';
  counterName = 'Counter 1';

  email = 'supervisor@queuesense.local';
  password = 'QueueSense!2026';

  ngOnInit() {
    this.loadBoard();
    this.socket = io('http://localhost:8103');
    this.socket.on('queue:updated', () => this.loadBoard());
  }

  ngOnDestroy() {
    this.socket?.disconnect();
  }

  loadBoard() {
    this.http
      .get<{
        servicePoints: ServicePoint[];
        tokens: QueueToken[];
        notifications: NotificationLog[];
        throughput: ThroughputMetrics;
      }>(`${this.api}/queue/board`)
      .subscribe({
        next: (res) => {
          this.servicePoints.set(res.servicePoints);
          this.tokens.set(res.tokens);
          this.notifications.set(res.notifications ?? []);
          if (res.throughput) {
            this.throughput.set(res.throughput);
          }
          if (!this.selectedSpId && res.servicePoints.length > 0) {
            this.selectedSpId = res.servicePoints[0].id;
          }
        },
        error: () => this.errorMsg.set('Unable to refresh queue board'),
      });
  }

  checkIn() {
    this.errorMsg.set('');
    this.http
      .post<QueueToken>(`${this.api}/queue/check-in`, {
        patientName: this.patientName,
        contactPhone: this.contactPhone,
        contactEmail: this.contactEmail.trim() || undefined,
        appointmentCode: this.appointmentCode.trim() || undefined,
        triage: this.triage,
        servicePointId: this.selectedSpId,
      })
      .subscribe({
        next: (created) => {
          this.statusMsg.set(`Issued token ${created.tokenNumber}`);
          this.patientName = '';
          this.contactPhone = '';
          this.contactEmail = '';
          this.appointmentCode = '';
          this.loadBoard();
        },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Check-in failed'),
      });
  }

  login() {
    this.errorMsg.set('');
    this.http
      .post<{ accessToken: string }>(`${this.api}/auth/login`, { email: this.email, password: this.password })
      .subscribe({
        next: (res) => {
          localStorage.setItem('queuesense_token', res.accessToken);
          this.token.set(res.accessToken);
          this.statusMsg.set('Staff session active');
        },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Login failed'),
      });
  }

  logout() {
    localStorage.removeItem('queuesense_token');
    this.token.set(null);
    this.statusMsg.set('Signed out');
  }

  callNext(spId: string) {
    this.errorMsg.set('');
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.http
      .post<QueueToken>(`${this.api}/queue/call-next`, { servicePointId: spId, counterName: this.counterName }, { headers })
      .subscribe({
        next: (t) => {
          this.statusMsg.set(`Called ${t.tokenNumber} to ${t.counterName}`);
          this.loadBoard();
        },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'No waiting tokens'),
      });
  }

  updateTokenStatus(tokenId: string, status: 'COMPLETED' | 'NO_SHOW') {
    this.errorMsg.set('');
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.http
      .patch<QueueToken>(`${this.api}/queue/tokens/${tokenId}/status`, { status }, { headers })
      .subscribe({
        next: (t) => {
          this.statusMsg.set(`Token ${t.tokenNumber} marked ${t.status}`);
          this.loadBoard();
        },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Failed to update token status'),
      });
  }
}
