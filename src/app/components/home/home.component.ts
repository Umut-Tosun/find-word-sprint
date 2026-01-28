import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { LobbyService, LobbyData } from '../../services/lobby.service';
import { SignalRService } from '../../services/signalr.service';
import { GameStateService } from '../../services/game-state.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100">
      <div class="max-w-6xl mx-auto px-4 py-8">
        <!-- Header -->
        <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 class="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600">
                Find Word Sprint
              </h1>
              <p class="text-gray-600 mt-1">Fast rounds, loud laughs, instant chaos.</p>
            </div>

            <div class="flex items-center gap-3 justify-between md:justify-end">
              <div class="flex items-center gap-2">
                <div class="px-3 py-2 bg-purple-50 border-2 border-purple-200 rounded-xl">
                  <div class="text-xs text-gray-500 font-semibold">Logged in</div>
                  <div class="text-sm font-bold text-gray-800">{{ displayName }}</div>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button (click)="goLogin()" class="px-4 py-2 rounded-xl bg-white border-2 border-gray-200 font-bold hover:bg-gray-50">
                  Login
                </button>
                <button (click)="goRegister()" class="px-4 py-2 rounded-xl bg-white border-2 border-gray-200 font-bold hover:bg-gray-50">
                  Register
                </button>
                <button (click)="logout()" class="px-4 py-2 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-lg">
                  Logout
                </button>
              </div>
            </div>
          </div>

          <div *ngIf="errorMessage" class="mt-4 bg-red-50 border-2 border-red-300 rounded-xl p-4 text-red-700 font-semibold">
            {{ errorMessage }}
          </div>
        </div>

        <div class="grid md:grid-cols-2 gap-6">
          <!-- Create Lobby -->
          <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-4">🎨 Create Lobby</h2>
            <form [formGroup]="createLobbyForm" (ngSubmit)="createLobby()" class="space-y-5">
              <div class="p-4 rounded-xl border-2 border-purple-200 bg-purple-50">
                <div class="flex justify-between items-center mb-2">
                  <label class="text-sm font-bold text-gray-700">Round Duration</label>
                  <span class="text-sm font-bold text-purple-700">{{ createLobbyForm.value.roundDuration }}s</span>
                </div>
                <input type="range" formControlName="roundDuration" min="30" max="180" step="10" class="w-full" />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div class="p-4 rounded-xl border-2 border-pink-200 bg-pink-50">
                  <label class="block text-sm font-bold text-gray-700 mb-2">Total Rounds</label>
                  <input type="number" formControlName="totalRounds" min="1" max="10" class="w-full px-4 py-3 border-2 border-pink-200 rounded-xl font-bold" />
                </div>
                <div class="p-4 rounded-xl border-2 border-orange-200 bg-orange-50">
                  <label class="block text-sm font-bold text-gray-700 mb-2">Voting Duration</label>
                  <div class="flex justify-between items-center mb-2">
                    <span class="text-xs text-gray-500 font-semibold">seconds</span>
                    <span class="text-sm font-bold text-orange-700">{{ createLobbyForm.value.votingDuration }}s</span>
                  </div>
                  <input type="range" formControlName="votingDuration" min="10" max="60" step="10" class="w-full" />
                </div>
              </div>

              <div class="p-4 rounded-xl border-2 border-gray-200 bg-gray-50">
                <div class="flex justify-between items-center mb-2">
                  <label class="text-sm font-bold text-gray-700">Waiting Timeout</label>
                  <span class="text-sm font-bold text-gray-700">{{ createLobbyForm.value.waitingTimeout }}s</span>
                </div>
                <input type="range" formControlName="waitingTimeout" min="30" max="300" step="30" class="w-full" />
              </div>

              <button
                type="submit"
                [disabled]="createLobbyForm.invalid || isCreating"
                class="w-full py-4 rounded-xl font-bold text-xl transition-all duration-200 shadow-lg hover:shadow-xl"
                [class.bg-gradient-to-r]="!isCreating"
                [class.from-purple-600]="!isCreating"
                [class.to-pink-600]="!isCreating"
                [class.text-white]="true"
                [class.opacity-50]="createLobbyForm.invalid || isCreating"
              >
                {{ isCreating ? 'Creating...' : '🚀 Create Lobby' }}
              </button>
            </form>
          </div>

          <!-- Join Lobby -->
          <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-4">🔑 Join Lobby</h2>
            <form [formGroup]="joinLobbyForm" (ngSubmit)="joinLobby()" class="space-y-5">
              <div class="p-4 rounded-xl border-2 border-gray-200 bg-gray-50">
                <label class="block text-sm font-bold text-gray-700 mb-2">Lobby Code</label>
                <input
                  type="text"
                  formControlName="lobbyCode"
                  maxlength="6"
                  class="w-full px-4 py-4 border-2 border-gray-200 rounded-xl text-center text-3xl font-black tracking-widest uppercase bg-white"
                  placeholder="ABC123"
                />
              </div>
              <button
                type="submit"
                [disabled]="joinLobbyForm.invalid || isJoining"
                class="w-full py-4 rounded-xl font-bold text-xl transition-all duration-200 shadow-lg hover:shadow-xl"
                [class.bg-gradient-to-r]="true"
                [class.from-green-500]="true"
                [class.to-emerald-600]="true"
                [class.text-white]="true"
                [class.opacity-50]="joinLobbyForm.invalid || isJoining"
              >
                {{ isJoining ? 'Joining...' : '🎮 Join Lobby' }}
              </button>
            </form>

            <!-- Quick actions -->
            <div class="mt-6 border-t border-gray-200 pt-4 flex items-center justify-between">
              <button (click)="loadActiveLobbies()" class="px-4 py-2 rounded-xl bg-white border-2 border-gray-200 font-bold hover:bg-gray-50">
                Refresh
              </button>
              <div class="text-xs text-gray-500 font-semibold">Tip: click an active lobby below to join</div>
            </div>
          </div>
        </div>

        <!-- Active Lobbies -->
        <div class="mt-6 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
          <h2 class="text-2xl font-bold text-gray-800 mb-4">🔥 Active Lobbies</h2>
          <div *ngIf="activeLobbies.length === 0" class="text-gray-600 text-center py-10">
            No active lobbies right now. Create one and invite friends.
          </div>
          <div *ngIf="activeLobbies.length > 0" class="grid md:grid-cols-3 gap-4">
            <button
              type="button"
              *ngFor="let lobby of activeLobbies"
              class="text-left p-5 rounded-2xl border-2 border-gray-200 bg-white hover:shadow-xl hover:border-purple-300 transition-all"
              (click)="joinLobbyByCode(lobby.code)"
            >
              <div class="flex items-center justify-between mb-2">
                <div class="text-2xl font-black tracking-widest text-gray-800">{{ lobby.code }}</div>
                <div class="text-xs font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                  {{ (lobby.players || []).length }}/6
                </div>
              </div>
              <div class="text-sm text-gray-600">Rounds: <span class="font-bold">{{ lobby.totalRounds }}</span></div>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly lobbyService = inject(LobbyService);
  private readonly signalRService = inject(SignalRService);
  private readonly gameStateService = inject(GameStateService);
  private readonly cdr = inject(ChangeDetectorRef);

  createLobbyForm: FormGroup;
  joinLobbyForm: FormGroup;
  isCreating = false;
  isJoining = false;
  activeLobbies: LobbyData[] = [];
  displayName = 'Player';
  errorMessage = '';

  constructor() {
    this.createLobbyForm = this.fb.group({
      roundDuration: [60, [Validators.required, Validators.min(30), Validators.max(180)]],
      totalRounds: [3, [Validators.required, Validators.min(1), Validators.max(10)]],
      waitingTimeout: [90, [Validators.required, Validators.min(30), Validators.max(300)]],
      votingDuration: [20, [Validators.required, Validators.min(10), Validators.max(60)]]
    });

    this.joinLobbyForm = this.fb.group({
      lobbyCode: ['', [Validators.required, Validators.pattern(/^[A-Z0-9]{6}$/)]]
    });
  }

  async ngOnInit(): Promise<void> {
    this.displayName = this.getDisplayNameFromToken();
    await this.initializeSignalR();
    this.setupSignalRListeners();
    this.loadActiveLobbies();
  }

  private setupSignalRListeners(): void {
    // Önceki listener'ları temizle
    this.signalRService.off('OnLobbyCreated');
    this.signalRService.off('OnError');
    
    this.signalRService.on('OnLobbyCreated', (data: any) => {
      console.log('OnLobbyCreated received:', data);
      this.isCreating = false;
      const lobbyCode = data.code || data.Code;
      if (lobbyCode) {
        console.log('Navigating to lobby:', lobbyCode);
        this.router.navigate(['/lobby', lobbyCode]);
      } else {
        console.error('No lobby code in OnLobbyCreated event');
      }
    });

    this.signalRService.on('OnError', (message: string) => {
      console.error('SignalR error:', message);
      this.isCreating = false;
    });
  }

  ngOnDestroy(): void {
    // Bağlantıyı kapatma - diğer component'ler kullanabilir
    // this.signalRService.stopConnection();
  }

  private async initializeSignalR(): Promise<void> {
    try {
      await this.signalRService.startConnection();
    } catch (error) {
      console.error('Failed to initialize SignalR:', error);
    }
  }

  loadActiveLobbies(): void {
    console.log('Loading active lobbies...');
    this.lobbyService.getActiveLobbies().subscribe({
      next: (response) => {
        console.log('Active lobbies response:', response);
        this.activeLobbies = response.data || [];
        console.log('Active lobbies loaded:', this.activeLobbies.length);
        console.log('Active lobbies data:', this.activeLobbies);
        // Force change detection
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Failed to load active lobbies:', error);
        this.activeLobbies = [];
        this.cdr.detectChanges();
      }
    });
  }

  private getDisplayNameFromToken(): string {
    const token = this.authService.getToken();
    if (!token) return 'Guest';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const first =
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'] ??
        payload['given_name'] ??
        payload['firstName'] ??
        '';
      const last =
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'] ??
        payload['family_name'] ??
        payload['lastName'] ??
        '';
      const email = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ?? payload['email'] ?? '';
      const full = `${first} ${last}`.trim();
      return full || email || 'Player';
    } catch {
      return 'Player';
    }
  }

  async createLobby(): Promise<void> {
    if (this.createLobbyForm.valid) {
      this.isCreating = true;
      this.errorMessage = '';
      const settings = this.createLobbyForm.value;
      
      try {
        // SignalR bağlantısını kontrol et
        if (!this.signalRService.isConnected()) {
          await this.signalRService.startConnection();
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        // Eğer kullanıcı zaten bir lobideyse, önce çıkış yap
        // Backend'de "already in lobby" hatası alırsak, kullanıcıya bilgi ver
        console.log('Creating lobby with settings:', settings);
        await this.signalRService.invoke('CreateLobby', 
          settings.roundDuration, 
          settings.totalRounds, 
          settings.waitingTimeout,
          settings.votingDuration
        );
        console.log('CreateLobby invoked successfully');
      } catch (error: any) {
        console.error('Failed to create lobby:', error);
        this.isCreating = false;
        this.errorMessage = error?.message || 'Failed to create lobby. You may already be in a lobby.';
      }
    }
  }

  joinLobby(): void {
    if (this.joinLobbyForm.valid) {
      this.isJoining = true;
      this.errorMessage = '';
      const code = this.joinLobbyForm.value.lobbyCode.toUpperCase();
      
      this.signalRService.invoke('JoinLobby', code).then(() => {
        this.router.navigate(['/lobby', code]);
      }).catch((error) => {
        console.error('Failed to join lobby:', error);
        this.isJoining = false;
        this.errorMessage = error?.message || 'Failed to join lobby.';
      });
    }
  }

  goLogin(): void {
    this.router.navigate(['/login']);
  }

  goRegister(): void {
    this.router.navigate(['/register']);
  }

  joinLobbyByCode(code: string): void {
    this.joinLobbyForm.patchValue({ lobbyCode: code });
    this.joinLobby();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
