import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SignalRService } from '../../services/signalr.service';
import { GameStateService, Lobby, Player } from '../../services/game-state.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-lobby-room',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 p-8">
      <div class="max-w-5xl mx-auto">
        <!-- Header -->
        <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6">
          <div class="flex justify-between items-center">
            <div>
              <h1 class="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 mb-2">
                Lobby: {{ lobbyCode }}
              </h1>
              <p class="text-gray-600">Waiting for players...</p>
            </div>
            <button
              (click)="leaveLobby()"
              class="px-6 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-all shadow-lg hover:shadow-xl"
            >
              Leave
            </button>
          </div>
        </div>

        <div class="grid md:grid-cols-3 gap-6">
          <!-- Players List -->
          <div class="md:col-span-2 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span class="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
              Players ({{ players.length }}/6)
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                *ngFor="let player of players"
                class="p-5 rounded-xl border-2 transition-all duration-200 hover:shadow-lg"
                [class.bg-gradient-to-r]="player.isHost"
                [class.from-yellow-50]="player.isHost"
                [class.to-orange-50]="player.isHost"
                [class.border-yellow-400]="player.isHost"
                [class.bg-gray-50]="!player.isHost"
                [class.border-gray-200]="!player.isHost"
              >
                <div class="flex items-center justify-between mb-2">
                  <div class="font-bold text-gray-800 text-lg">{{ player.username }}</div>
                  <div *ngIf="player.isHost" class="px-2 py-1 bg-yellow-400 text-yellow-900 rounded-full text-xs font-bold">
                    👑 HOST
                  </div>
                </div>
                <div class="text-sm text-gray-600">
                  <span class="font-semibold">Score:</span> 
                  <span class="text-purple-600 font-bold">{{ player.score }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Settings & Start -->
          <div class="space-y-6">
            <!-- Settings -->
            <div *ngIf="isHost" class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
              <h2 class="text-xl font-bold text-gray-800 mb-4">⚙️ Settings</h2>
              <div class="space-y-3 text-sm">
                <div class="flex justify-between">
                  <span class="text-gray-600">Round Duration:</span>
                  <span class="font-bold text-purple-600">{{ settings.roundDuration }}s</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Total Rounds:</span>
                  <span class="font-bold text-purple-600">{{ settings.totalRounds }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Voting Duration:</span>
                  <span class="font-bold text-purple-600">{{ settings.votingDuration }}s</span>
                </div>
              </div>
            </div>

            <!-- Countdown -->
            <div *ngIf="countdown > 0" class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 text-center">
              <div class="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 animate-pulse">
                {{ countdown }}
              </div>
              <p class="text-gray-600 mt-2 font-semibold">Game starting...</p>
            </div>

            <!-- Start Button -->
            <button
              *ngIf="isHost && countdown === 0"
              (click)="startGame()"
              [disabled]="players.length < 2"
              class="w-full py-5 rounded-xl font-bold text-xl transition-all duration-200 shadow-lg hover:shadow-xl"
              [class.bg-gradient-to-r]="players.length >= 2"
              [class.from-green-500]="players.length >= 2"
              [class.to-emerald-600]="players.length >= 2"
              [class.hover:from-green-600]="players.length >= 2"
              [class.hover:to-emerald-700]="players.length >= 2"
              [class.text-white]="players.length >= 2"
              [class.bg-gray-300]="players.length < 2"
              [class.text-gray-700]="players.length < 2"
              [class.cursor-not-allowed]="players.length < 2"
            >
              🚀 Start Game
            </button>

            <div *ngIf="isHost && players.length < 2" class="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4 text-center">
              <p class="text-sm font-semibold text-yellow-800">
                ⚠️ Need at least 2 players to start
              </p>
            </div>
          </div>
        </div>

        <div *ngIf="error" class="mt-6 bg-red-50 border-2 border-red-300 rounded-xl p-4 text-red-700 font-semibold">
          {{ error }}
        </div>
      </div>
    </div>
  `
})
export class LobbyRoomComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly signalRService = inject(SignalRService);
  private readonly gameStateService = inject(GameStateService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  lobbyCode = '';
  players: Player[] = [];
  settings = {
    roundDuration: 60,
    totalRounds: 3,
    waitingTimeout: 90,
    votingDuration: 20
  };
  isHost = false;
  countdown = 0;
  error = '';
  private hasJoinedLobby = false;
  currentUserId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.lobbyCode = this.route.snapshot.paramMap.get('code') || '';
    console.log('=== LobbyRoomComponent ngOnInit ===');
    console.log('Lobby code:', this.lobbyCode);

    // Cache current user id from JWT
    const token = this.authService.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.currentUserId =
          payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? null;
      } catch {
        this.currentUserId = null;
      }
    }
    
    try {
      // SignalR bağlantısını başlat
      if (!this.signalRService.isConnected()) {
        console.log('Starting SignalR connection...');
        await this.signalRService.startConnection();
        // Bağlantı kurulduktan sonra biraz bekle
        await new Promise(resolve => setTimeout(resolve, 500));
        console.log('SignalR connection established');
      } else {
        console.log('SignalR already connected');
      }
      
      // Önce listener'ları kur (bağlantı kurulduktan sonra)
      console.log('Setting up SignalR listeners...');
      this.setupSignalRListeners();
      
      // Bağlantı kurulduktan sonra lobiye katıl (double-call guard)
      console.log('Joining lobby:', this.lobbyCode);
      if (!this.hasJoinedLobby) {
        this.hasJoinedLobby = true;
        await this.signalRService.invoke('JoinLobby', this.lobbyCode);
      } else {
        console.log('JoinLobby skipped (already joined once in this component instance)');
      }
      console.log('JoinLobby invoked successfully');
      
      // NotifyLobbyPlayers çağrılmasını beklemek için biraz bekle
      // Backend'de NotifyLobbyPlayers çağrıldıktan sonra OnLobbyUpdated event'i gelecek
      console.log('Waiting for OnLobbyUpdated event...');
    } catch (err: any) {
      this.error = 'Failed to join lobby: ' + (err.message || 'Unknown error');
      console.error('JoinLobby error:', err);
    }
  }

  ngOnDestroy(): void {
    // Clean up listeners
  }

  private setupSignalRListeners(): void {
    // Önceki listener'ları temizle
    this.signalRService.off('OnLobbyUpdated');
    this.signalRService.off('OnPlayerJoined');
    this.signalRService.off('OnPlayerLeft');
    this.signalRService.off('OnGameStarting');
    this.signalRService.off('OnGameStarted');
    this.signalRService.off('OnError');

    this.signalRService.on('OnLobbyUpdated', (data: any) => {
      console.log('=== OnLobbyUpdated received ===');
      console.log('Full data:', JSON.stringify(data, null, 2));
      console.log('Players array:', data.players || data.Players);
      
      const playersArray = data.players || data.Players || [];
      console.log('Players array length:', playersArray.length);
      
      this.players = playersArray.map((p: any, index: number) => {
        const player = {
          userId: p.userId || p.UserId || '',
          username: p.username || p.Username || 'Unknown',
          score: p.score !== undefined ? p.score : (p.Score !== undefined ? p.Score : 0),
          isReady: p.isReady !== undefined ? p.isReady : (p.IsReady !== undefined ? p.IsReady : false),
          isConnected: p.isConnected !== undefined ? p.isConnected : (p.IsConnected !== undefined ? p.IsConnected : true),
          isHost: p.isHost !== undefined ? p.isHost : (p.IsHost !== undefined ? p.IsHost : false)
        };
        console.log(`Player ${index}:`, player);
        return player;
      });
      
      console.log('Final players array:', this.players);
      console.log('Players count:', this.players.length);
      
      this.settings = {
        roundDuration: data.roundDuration || data.RoundDuration || 60,
        totalRounds: data.totalRounds || data.TotalRounds || 3,
        waitingTimeout: data.waitingTimeout || data.WaitingTimeout || 90,
        votingDuration: data.votingDuration || data.VotingDuration || 20
      };
      
      // Determine if current user is host
      const hostId = data.hostId || data.hostUserId || data.HostId || data.HostUserId;
      const userId = this.currentUserId;
      this.isHost = !!userId && (hostId === userId || hostId?.toString() === userId?.toString());
      console.log('Host check:', { userId, hostId, isHost: this.isHost });
      
      // Force change detection
      this.cdr.detectChanges();
      console.log('=== OnLobbyUpdated processed ===');
    });

    this.signalRService.on('OnPlayerJoined', (data: any) => {
      console.log('OnPlayerJoined received:', data);
      // OnLobbyUpdated event'i zaten gönderilecek, burada sadece log tutuyoruz
    });

    this.signalRService.on('OnPlayerLeft', (data: any) => {
      console.log('OnPlayerLeft received:', data);
      // OnLobbyUpdated event'i zaten gönderilecek, burada sadece log tutuyoruz
    });

    this.signalRService.on('OnGameStarting', (countdown: number) => {
      this.countdown = countdown;
    });

    this.signalRService.on('OnGameStarted', (data: any) => {
      this.router.navigate(['/game', this.lobbyCode]);
    });

    this.signalRService.on('OnError', (message: string) => {
      this.error = message;
    });
  }

  startGame(): void {
    this.signalRService.invoke('StartGame', this.lobbyCode).catch(err => {
      this.error = 'Failed to start game';
      console.error(err);
    });
  }

  leaveLobby(): void {
    this.signalRService.invoke('LeaveLobby', this.lobbyCode).then(() => {
      this.router.navigate(['/home']);
    });
  }
}
