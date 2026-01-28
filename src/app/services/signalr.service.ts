import { Injectable, NgZone, inject } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { AuthService } from './auth.service';
import { Subject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SignalRService {
  private readonly authService = inject(AuthService);
  private readonly zone = inject(NgZone);
  private hubConnection: HubConnection | null = null;
  private readonly apiUrl = 'https://api.chargebloghub.com.tr';
  
  private connectionSubject = new Subject<boolean>();
  public connection$ = this.connectionSubject.asObservable();

  async startConnection(): Promise<void> {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }

    // Eğer zaten bağlıysa, bağlantıyı yeniden başlatma
    if (this.hubConnection?.state === HubConnectionState.Connected) {
      console.log('SignalR already connected');
      return;
    }

    // Eğer bağlantı varsa ama bağlı değilse, önce durdur
    if (this.hubConnection && this.hubConnection.state !== HubConnectionState.Disconnected) {
      try {
        await this.hubConnection.stop();
      } catch (e) {
        // Ignore stop errors
      }
    }

    this.hubConnection = new HubConnectionBuilder()
      .withUrl(`${this.apiUrl}/hubs/game`, {
        accessTokenFactory: () => {
          const currentToken = this.authService.getToken();
          return Promise.resolve(currentToken || token);
        },
        skipNegotiation: false,
        transport: 0 // Auto - let SignalR choose the best transport
      })
      .withAutomaticReconnect([0, 2000, 10000, 30000])
      .build();

    // Handle reconnection - sadece bir kez ekle
    this.hubConnection.onreconnecting(() => {
      console.log('SignalR reconnecting...');
    });

    this.hubConnection.onreconnected(() => {
      console.log('SignalR reconnected');
      this.connectionSubject.next(true);
    });

    this.hubConnection.onclose((error) => {
      console.log('SignalR connection closed', error);
      this.connectionSubject.next(false);
    });

    try {
      await this.hubConnection.start();
      this.connectionSubject.next(true);
      console.log('SignalR connection established');
    } catch (error) {
      console.error('Error starting SignalR connection:', error);
      this.connectionSubject.next(false);
      throw error;
    }
  }

  stopConnection(): Promise<void> {
    if (this.hubConnection) {
      return this.hubConnection.stop();
    }
    return Promise.resolve();
  }

  on(eventName: string, callback: (...args: any[]) => void): void {
    if (this.hubConnection) {
      this.hubConnection.on(eventName, (...args: any[]) => {
        // SignalR callbacks may run outside Angular; re-enter zone so UI updates reliably.
        this.zone.run(() => callback(...args));
      });
    }
  }

  off(eventName: string, callback?: (...args: any[]) => void): void {
    if (this.hubConnection) {
      if (callback) {
        this.hubConnection.off(eventName, callback);
      } else {
        this.hubConnection.off(eventName);
      }
    }
  }

  async invoke(methodName: string, ...args: any[]): Promise<any> {
    // Bağlantı yoksa veya bağlı değilse bağlanmayı dene
    if (!this.hubConnection || this.hubConnection.state !== HubConnectionState.Connected) {
      if (!this.hubConnection) {
        await this.startConnection();
      } else if (this.hubConnection.state === HubConnectionState.Disconnected) {
        await this.hubConnection.start();
      } else {
        // Bağlanıyor durumunda bekle
        let attempts = 0;
        while (this.hubConnection && this.hubConnection.state !== HubConnectionState.Connected && attempts < 10) {
          await new Promise(resolve => setTimeout(resolve, 500));
          attempts++;
        }
        if (!this.hubConnection || this.hubConnection.state !== HubConnectionState.Connected) {
          throw new Error('SignalR connection timeout');
        }
      }
    }
    
    if (!this.hubConnection) {
      throw new Error('SignalR connection is not established');
    }
    
    return this.hubConnection.invoke(methodName, ...args);
  }

  isConnected(): boolean {
    return this.hubConnection?.state === HubConnectionState.Connected;
  }
}
