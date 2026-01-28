import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { SignalRService } from '../../services/signalr.service';
import { GameStateService } from '../../services/game-state.service';
import { AuthService } from '../../services/auth.service';

interface PlayerStatus {
  userId: string;
  username: string;
  score: number;
  hasSubmitted: boolean;
}

@Component({
  selector: 'app-game-play',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 flex">
      <!-- Left Sidebar -->
      <div class="w-80 bg-white/90 backdrop-blur-sm shadow-2xl p-6 overflow-y-auto">
        <h2 class="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <span class="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
          Players
        </h2>
        
        <div class="space-y-3 mb-6">
          <div class="text-sm text-gray-600 mb-2">
            Progress: <span class="font-bold text-purple-600">{{ submittedCount }}/{{ totalPlayers }}</span>
          </div>
          <div class="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div 
              class="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
              [style.width.%]="(submittedCount / totalPlayers) * 100"
            ></div>
          </div>
        </div>

        <div class="space-y-2">
          <div
            *ngFor="let player of sortedPlayers; let i = index"
            class="p-4 rounded-xl border-2 transition-all duration-200"
            [class.bg-gradient-to-r]="player.hasSubmitted"
            [class.from-green-50]="player.hasSubmitted"
            [class.to-emerald-50]="player.hasSubmitted"
            [class.border-green-300]="player.hasSubmitted"
            [class.bg-gray-50]="!player.hasSubmitted"
            [class.border-gray-200]="!player.hasSubmitted"
            [class.shadow-md]="i === 0"
            [class.ring-2]="i === 0"
            [class.ring-yellow-400]="i === 0"
          >
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-2">
                <span 
                  class="text-lg font-bold text-gray-400"
                  [class.text-yellow-500]="i === 0"
                  [class.text-gray-400]="i === 1"
                  [class.text-orange-600]="i === 2"
                >
                  #{{ i + 1 }}
                </span>
                <span class="font-semibold text-gray-800">{{ player.username }}</span>
                <span *ngIf="player.userId === currentUserId" class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">You</span>
              </div>
              <div class="text-right">
                <div class="text-xl font-bold text-purple-600">{{ player.score }}</div>
                <div class="text-xs text-gray-500">points</div>
              </div>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <div 
                class="w-3 h-3 rounded-full transition-all"
                [class.bg-green-500]="player.hasSubmitted"
                [class.animate-pulse]="player.hasSubmitted"
                [class.bg-gray-300]="!player.hasSubmitted"
              ></div>
              <span class="text-xs font-medium" [class.text-green-600]="player.hasSubmitted" [class.text-gray-500]="!player.hasSubmitted">
                {{ player.hasSubmitted ? 'Submitted' : 'Waiting...' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div class="flex-1 flex flex-col items-center justify-center p-8">
        <div class="w-full max-w-2xl">
          <!-- Round Info -->
          <div class="text-center mb-8">
            <div class="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 mb-4 drop-shadow-2xl">
              {{ currentLetter || '?' }}
            </div>
            <div class="text-3xl font-bold text-gray-800 mb-2">Round {{ roundNumber }}</div>
            <div class="inline-flex items-center gap-2 px-6 py-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
              <svg class="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
              </svg>
              <span class="text-xl font-bold" [class.text-red-500]="timeRemaining <= 10" [class.text-gray-700]="timeRemaining > 10">
                {{ timeRemaining }}s
              </span>
            </div>
          </div>

          <!-- Answer Form -->
          <form [formGroup]="answersForm" (ngSubmit)="submitAnswers()" class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 space-y-6">
            <div class="grid md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                  🌍 Country
                </label>
                <input 
                  type="text" 
                  formControlName="country" 
                  class="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  [class.border-purple-300]="answersForm.get('country')?.value"
                  [class.border-gray-200]="!answersForm.get('country')?.value"
                  placeholder="Enter country..."
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                  🏙️ City
                </label>
                <input 
                  type="text" 
                  formControlName="city" 
                  class="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all"
                  [class.border-pink-300]="answersForm.get('city')?.value"
                  [class.border-gray-200]="!answersForm.get('city')?.value"
                  placeholder="Enter city..."
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                  🦁 Animal
                </label>
                <input 
                  type="text" 
                  formControlName="animal" 
                  class="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  [class.border-orange-300]="answersForm.get('animal')?.value"
                  [class.border-gray-200]="!answersForm.get('animal')?.value"
                  placeholder="Enter animal..."
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                  🎮 Game
                </label>
                <input 
                  type="text" 
                  formControlName="game" 
                  class="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  [class.border-purple-300]="answersForm.get('game')?.value"
                  [class.border-gray-200]="!answersForm.get('game')?.value"
                  placeholder="Enter game..."
                />
              </div>
            </div>
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                🎬 Movie
              </label>
              <input 
                type="text" 
                formControlName="movie" 
                class="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all"
                [class.border-pink-300]="answersForm.get('movie')?.value"
                [class.border-gray-200]="!answersForm.get('movie')?.value"
                placeholder="Enter movie..."
              />
            </div>
            <button
              type="submit"
              [disabled]="answersForm.invalid || isSubmitted"
              class="w-full py-4 rounded-xl font-bold text-xl transition-all duration-200 shadow-lg"
              [class.bg-gradient-to-r]="!isSubmitted"
              [class.from-purple-600]="!isSubmitted"
              [class.to-pink-600]="!isSubmitted"
              [class.hover:from-purple-700]="!isSubmitted"
              [class.hover:to-pink-700]="!isSubmitted"
              [class.text-white]="!isSubmitted"
              [class.bg-green-500]="isSubmitted"
              [class.text-white]="isSubmitted"
              [class.opacity-50]="answersForm.invalid"
              [class.cursor-not-allowed]="answersForm.invalid || isSubmitted"
            >
              <span *ngIf="!isSubmitted">🚀 Submit Answers</span>
              <span *ngIf="isSubmitted">✅ Submitted!</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  `
})
export class GamePlayComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly signalRService = inject(SignalRService);
  private readonly gameStateService = inject(GameStateService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  lobbyCode = '';
  currentLetter = '';
  roundNumber = 1;
  timeRemaining = 60;
  answersForm: FormGroup;
  isSubmitted = false;
  currentRoundId = '';
  currentUserId: string | null = null;
  
  players: PlayerStatus[] = [];
  submittedCount = 0;
  totalPlayers = 0;

  constructor() {
    this.answersForm = this.fb.group({
      country: [''],
      city: [''],
      animal: [''],
      game: [''],
      movie: ['']
    });
  }

  get sortedPlayers(): PlayerStatus[] {
    return [...this.players].sort((a, b) => b.score - a.score);
  }

  async ngOnInit(): Promise<void> {
    this.lobbyCode = this.route.snapshot.paramMap.get('code') || '';

    // Get current user ID
    const token = this.authService.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.currentUserId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? null;
      } catch {
        this.currentUserId = null;
      }
    }

    // IMPORTANT: listeners must be registered AFTER hubConnection exists.
    if (!this.signalRService.isConnected()) {
      await this.signalRService.startConnection();
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    this.setupSignalRListeners();

    // Ensure we're in the lobby group so we receive server tick broadcasts.
    await this.signalRService.invoke('JoinLobbyGroup', this.lobbyCode);

    // In case we navigated after OnGameStarted was already fired, request current state
    await this.signalRService.invoke('SyncGameState', this.lobbyCode);
  }

  ngOnDestroy(): void {
    // Clean up listeners
    this.signalRService.off('OnGameStarted');
    this.signalRService.off('OnRoundTimeUpdate');
    this.signalRService.off('OnRoundEnded');
    this.signalRService.off('OnAnswersSubmitted');
    this.signalRService.off('OnRoundProgress');
    this.signalRService.off('OnError');
  }

  private setupSignalRListeners(): void {
    this.signalRService.off('OnGameStarted');
    this.signalRService.off('OnRoundTimeUpdate');
    this.signalRService.off('OnRoundEnded');
    this.signalRService.off('OnAnswersSubmitted');
    this.signalRService.off('OnRoundProgress');
    this.signalRService.off('OnError');

    this.signalRService.on('OnGameStarted', (data: any) => {
      console.log('OnGameStarted received:', data);
      // Support both camelCase and PascalCase payloads
      const letter = data.letter ?? data.Letter ?? '';
      const roundNumber = data.roundNumber ?? data.RoundNumber ?? 1;
      const duration = data.duration ?? data.Duration ?? 60;
      const roundId = data.roundId ?? data.RoundId ?? '';
      const remaining = data.remainingSeconds ?? data.RemainingSeconds;
      const players = data.players ?? data.Players ?? [];

      this.currentLetter = letter;
      this.roundNumber = roundNumber;
      this.currentRoundId = roundId;
      this.timeRemaining = typeof remaining === 'number' ? remaining : duration;
      this.isSubmitted = false;

      // Update players from OnGameStarted payload
      if (players && players.length > 0) {
        this.players = players.map((p: any) => ({
          userId: p.userId ?? p.UserId ?? '',
          username: p.username ?? p.Username ?? 'Unknown',
          score: p.score ?? p.Score ?? 0,
          hasSubmitted: p.hasSubmitted ?? p.HasSubmitted ?? false
        }));
        this.totalPlayers = this.players.length;
        this.submittedCount = this.players.filter(p => p.hasSubmitted).length;
      }

      // Reset form
      this.answersForm.reset();

      try {
        sessionStorage.setItem(`fws:currentRoundId:${this.lobbyCode}`, this.currentRoundId);
        sessionStorage.setItem(`fws:currentRoundNumber:${this.lobbyCode}`, String(this.roundNumber));
      } catch {
        // ignore
      }

      this.cdr.detectChanges();
    });

    this.signalRService.on('OnRoundTimeUpdate', (seconds: number) => {
      this.timeRemaining = seconds;
      this.cdr.detectChanges();
    });

    this.signalRService.on('OnRoundProgress', (data: any) => {
      console.log('OnRoundProgress received:', data);
      const players = data.players ?? data.Players ?? [];
      if (players && players.length > 0) {
        this.players = players.map((p: any) => ({
          userId: p.userId ?? p.UserId ?? '',
          username: p.username ?? p.Username ?? 'Unknown',
          score: p.score ?? p.Score ?? 0,
          hasSubmitted: p.hasSubmitted ?? p.HasSubmitted ?? false
        }));
        this.totalPlayers = this.players.length;
        this.submittedCount = this.players.filter(p => p.hasSubmitted).length;
        this.cdr.detectChanges();
      }
    });

    this.signalRService.on('OnRoundEnded', (data: any) => {
      try {
        const roundId = data?.roundId ?? data?.RoundId ?? this.currentRoundId;
        const answers = data?.answers ?? data?.Answers ?? [];
        sessionStorage.setItem(`fws:lastRoundAnswers:${this.lobbyCode}`, JSON.stringify(answers || []));
        if (roundId) sessionStorage.setItem(`fws:lastRoundId:${this.lobbyCode}`, String(roundId));
      } catch {
        // ignore
      }
      this.router.navigate(['/voting', this.lobbyCode]);
    });

    this.signalRService.on('OnAnswersSubmitted', () => {
      this.isSubmitted = true;
      this.cdr.detectChanges();
    });

    this.signalRService.on('OnError', (message: string) => {
      console.error('GamePlay error:', message);
    });
  }

  submitAnswers(): void {
    if (this.answersForm.valid && this.currentRoundId) {
      this.signalRService.invoke('SubmitAnswers', this.currentRoundId, this.answersForm.value);
    }
  }
}
