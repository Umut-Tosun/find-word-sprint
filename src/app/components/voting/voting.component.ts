import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SignalRService } from '../../services/signalr.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-voting',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 p-8">
      <div class="max-w-6xl mx-auto">
        <!-- Header -->
        <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6">
          <div class="flex justify-between items-center">
            <div>
              <h1 class="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 mb-2">
                🗳️ Voting Time
              </h1>
              <p class="text-gray-600">Rate each player's answers</p>
            </div>
            <div class="text-right">
              <div class="text-sm text-gray-600 mb-2">Lobby: <span class="font-bold">{{ lobbyCode }}</span></div>
              <div *ngIf="votingRemaining > 0" class="inline-flex items-center gap-2 px-4 py-2 bg-red-50 rounded-full">
                <svg class="w-5 h-5 text-red-500 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
                </svg>
                <span class="font-bold text-red-600">{{ votingRemaining }}s</span>
              </div>
            </div>
          </div>

          <!-- Progress Bar -->
          <div *ngIf="votesRequired > 0" class="mt-4">
            <div class="flex justify-between text-sm text-gray-600 mb-2">
              <span>Votes Progress:</span>
              <span class="font-bold text-purple-600">{{ votesSubmitted }} / {{ votesRequired }}</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div 
                class="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all duration-300"
                [style.width.%]="(votesSubmitted / votesRequired) * 100"
              ></div>
            </div>
          </div>
        </div>

        <div *ngIf="error" class="mb-6 bg-red-50 border-2 border-red-300 rounded-xl p-4 text-red-700 font-semibold">
          {{ error }}
        </div>

        <div *ngIf="answers.length === 0" class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-12 text-center">
          <p class="text-gray-600 text-lg">No answers received yet.</p>
        </div>

        <div *ngIf="answers.length > 0" class="grid md:grid-cols-2 gap-6">
          <div 
            *ngFor="let a of answers" 
            class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6"
            [class.ring-2]="!canVoteFor(a.userId || a.UserId)"
            [class.ring-blue-300]="!canVoteFor(a.userId || a.UserId)"
          >
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-2xl font-bold text-gray-800">{{ a.username || a.Username || 'Player' }}</h3>
              <span *ngIf="!canVoteFor(a.userId || a.UserId)" class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                You
              </span>
            </div>

            <div class="grid grid-cols-2 gap-3 mb-4 text-sm">
              <div class="p-3 bg-purple-50 rounded-lg">
                <span class="font-semibold text-gray-600">🌍 Country:</span>
                <div class="text-gray-800 font-bold mt-1">{{ a.answers?.country || a.Answers?.Country || '-' }}</div>
              </div>
              <div class="p-3 bg-pink-50 rounded-lg">
                <span class="font-semibold text-gray-600">🏙️ City:</span>
                <div class="text-gray-800 font-bold mt-1">{{ a.answers?.city || a.Answers?.City || '-' }}</div>
              </div>
              <div class="p-3 bg-orange-50 rounded-lg">
                <span class="font-semibold text-gray-600">🦁 Animal:</span>
                <div class="text-gray-800 font-bold mt-1">{{ a.answers?.animal || a.Answers?.Animal || '-' }}</div>
              </div>
              <div class="p-3 bg-purple-50 rounded-lg">
                <span class="font-semibold text-gray-600">🎮 Game:</span>
                <div class="text-gray-800 font-bold mt-1">{{ a.answers?.game || a.Answers?.Game || '-' }}</div>
              </div>
              <div class="p-3 bg-pink-50 rounded-lg col-span-2">
                <span class="font-semibold text-gray-600">🎬 Movie:</span>
                <div class="text-gray-800 font-bold mt-1">{{ a.answers?.movie || a.Answers?.Movie || '-' }}</div>
              </div>
            </div>

            <!-- Voting Buttons -->
            <div *ngIf="canVoteFor(a.userId || a.UserId)" class="space-y-3">
              <div *ngFor="let cat of ['Country','City','Animal','Game','Movie']" class="border-2 rounded-xl p-3"
                   [class.border-green-300]="isSelected((a.userId || a.UserId), cat, true)"
                   [class.bg-green-50]="isSelected((a.userId || a.UserId), cat, true)"
                   [class.border-red-300]="isSelected((a.userId || a.UserId), cat, false)"
                   [class.bg-red-50]="isSelected((a.userId || a.UserId), cat, false)"
                   [class.border-gray-200]="!isSelected((a.userId || a.UserId), cat, true) && !isSelected((a.userId || a.UserId), cat, false)">
                <div class="font-semibold text-gray-700 mb-2">{{ cat }}</div>
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="flex-1 px-4 py-2 rounded-lg font-bold transition-all duration-200 shadow-md hover:shadow-lg"
                    [class.bg-green-500]="isSelected((a.userId || a.UserId), cat, true)"
                    [class.text-white]="isSelected((a.userId || a.UserId), cat, true)"
                    [class.hover:bg-green-600]="isSelected((a.userId || a.UserId), cat, true)"
                    [class.bg-white]="!isSelected((a.userId || a.UserId), cat, true)"
                    [class.text-green-600]="!isSelected((a.userId || a.UserId), cat, true)"
                    [class.border-2]="!isSelected((a.userId || a.UserId), cat, true)"
                    [class.border-green-500]="!isSelected((a.userId || a.UserId), cat, true)"
                    [class.hover:bg-green-50]="!isSelected((a.userId || a.UserId), cat, true)"
                    (click)="vote((a.userId || a.UserId), cat, true)"
                  >
                    ✅ Correct
                  </button>
                  <button
                    type="button"
                    class="flex-1 px-4 py-2 rounded-lg font-bold transition-all duration-200 shadow-md hover:shadow-lg"
                    [class.bg-red-500]="isSelected((a.userId || a.UserId), cat, false)"
                    [class.text-white]="isSelected((a.userId || a.UserId), cat, false)"
                    [class.hover:bg-red-600]="isSelected((a.userId || a.UserId), cat, false)"
                    [class.bg-white]="!isSelected((a.userId || a.UserId), cat, false)"
                    [class.text-red-600]="!isSelected((a.userId || a.UserId), cat, false)"
                    [class.border-2]="!isSelected((a.userId || a.UserId), cat, false)"
                    [class.border-red-500]="!isSelected((a.userId || a.UserId), cat, false)"
                    [class.hover:bg-red-50]="!isSelected((a.userId || a.UserId), cat, false)"
                    (click)="vote((a.userId || a.UserId), cat, false)"
                  >
                    ❌ Wrong
                  </button>
                </div>
              </div>
            </div>
            <div *ngIf="!canVoteFor(a.userId || a.UserId)" class="text-center py-4 bg-blue-50 rounded-xl border-2 border-blue-200">
              <p class="text-blue-700 font-semibold">You can't vote on your own answers</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class VotingComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly signalRService = inject(SignalRService);
  private readonly authService = inject(AuthService);

  lobbyCode = '';
  answers: any[] = [];
  roundId = '';
  votingRemaining = 0;
  currentUserId: string | null = null;
  votes: Record<string, boolean> = {}; // key: targetId|category -> bool
  error = '';
  votesSubmitted = 0;
  votesRequired = 0;

  async ngOnInit(): Promise<void> {
    this.lobbyCode = this.route.snapshot.paramMap.get('code') || '';

    try {
      const raw = sessionStorage.getItem(`fws:lastRoundAnswers:${this.lobbyCode}`);
      this.answers = raw ? JSON.parse(raw) : [];
    } catch {
      this.answers = [];
    }

    this.roundId = sessionStorage.getItem(`fws:lastRoundId:${this.lobbyCode}`) || '';

    // current user id
    const token = this.authService.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.currentUserId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? null;
      } catch {
        this.currentUserId = null;
      }
    }

    if (!this.signalRService.isConnected()) {
      await this.signalRService.startConnection();
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Join group to receive voting timers and game progression events
    await this.signalRService.invoke('JoinLobbyGroup', this.lobbyCode);

    this.signalRService.off('OnVotingStarted');
    this.signalRService.off('OnVotingTimeUpdate');
    this.signalRService.off('OnVotingEnded');
    this.signalRService.off('OnVotingProgress');
    this.signalRService.off('OnGameStarted');
    this.signalRService.off('OnGameFinished');
    this.signalRService.off('OnVoteSubmitted');
    this.signalRService.off('OnError');

    this.signalRService.on('OnVotingStarted', (data: any) => {
      const rid = data?.roundId ?? data?.RoundId;
      const dur = data?.duration ?? data?.Duration;
      if (rid) this.roundId = rid;
      if (typeof dur === 'number') this.votingRemaining = dur;
    });

    this.signalRService.on('OnVotingTimeUpdate', (seconds: number) => {
      this.votingRemaining = seconds;
    });

    this.signalRService.on('OnVotingEnded', (_data: any) => {
      // next round might start immediately; we wait for OnGameStarted
    });

    this.signalRService.on('OnVotingProgress', (data: any) => {
      this.votesSubmitted = data?.votesSubmitted ?? data?.VotesSubmitted ?? 0;
      this.votesRequired = data?.votesRequired ?? data?.VotesRequired ?? 0;
    });

    this.signalRService.on('OnGameStarted', (_data: any) => {
      this.router.navigate(['/game', this.lobbyCode]);
    });

    this.signalRService.on('OnGameFinished', (data: any) => {
      try {
        sessionStorage.setItem(`fws:finalScores:${this.lobbyCode}`, JSON.stringify(data));
      } catch {}
      this.router.navigate(['/results', this.lobbyCode]);
    });

    this.signalRService.on('OnError', (message: string) => {
      console.error('Voting error:', message);
      this.error = message;
    });

    this.signalRService.on('OnVoteSubmitted', (data: any) => {
      // Just a small ack for UX/debug; state is already set optimistically.
      console.log('OnVoteSubmitted:', data);
    });
  }

  canVoteFor(userId: string): boolean {
    if (!this.currentUserId) return true;
    return userId?.toString() !== this.currentUserId?.toString();
  }

  async vote(targetUserId: string, category: string, isCorrect: boolean): Promise<void> {
    console.log('vote clicked:', { targetUserId, category, isCorrect, roundId: this.roundId });
    if (!this.canVoteFor(targetUserId)) return;
    const key = `${targetUserId}|${category}`;
    this.votes[key] = isCorrect;
    try {
      if (!this.roundId) {
        this.error = 'RoundId not found for voting.';
        return;
      }
      await this.signalRService.invoke('SubmitVote', this.roundId, targetUserId, category, isCorrect);
    } catch (e: any) {
      this.error = e?.message || 'Failed to submit vote';
    }
  }

  isSelected(targetUserId: string, category: string, isCorrect: boolean): boolean {
    const key = `${targetUserId}|${category}`;
    return this.votes[key] === isCorrect;
  }

  backToLobby(): void {
    this.router.navigate(['/lobby', this.lobbyCode]);
  }
}

