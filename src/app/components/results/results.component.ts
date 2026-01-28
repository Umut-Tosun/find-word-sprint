import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 p-8">
      <div class="max-w-5xl mx-auto">
        <!-- Header -->
        <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6">
          <div class="flex justify-between items-center gap-4">
            <div>
              <h1 class="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600">
                🏁 Final Results
              </h1>
              <div class="text-gray-600 mt-1">
                Lobby: <span class="font-bold">{{ lobbyCode }}</span> · Players: <span class="font-bold">{{ players.length }}</span>
              </div>
            </div>
            <button (click)="backHome()" class="px-5 py-3 rounded-xl bg-white border-2 border-gray-200 font-bold hover:bg-gray-50 shadow-lg">
              Home
            </button>
          </div>
        </div>

        <div *ngIf="players.length === 0" class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-12 text-center">
          <p class="text-gray-600 text-lg">No results available.</p>
        </div>

        <div *ngIf="players.length > 0" class="grid md:grid-cols-3 gap-6">
          <!-- Podium -->
          <div class="md:col-span-3 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-4">🏆 Podium</h2>
            <div class="grid md:grid-cols-3 gap-4">
              <div class="p-6 rounded-2xl border-2 border-yellow-300 bg-gradient-to-br from-yellow-50 to-orange-50 text-center shadow-lg">
                <div class="text-5xl font-black text-yellow-600">🥇</div>
                <div class="mt-2 text-xl font-bold text-gray-800">{{ players[0]?.username || '-' }}</div>
                <div class="text-3xl font-black text-purple-600 mt-1">{{ players[0]?.score ?? 0 }}</div>
              </div>
              <div class="p-6 rounded-2xl border-2 border-gray-300 bg-gradient-to-br from-gray-50 to-slate-50 text-center shadow-lg">
                <div class="text-5xl font-black text-gray-500">🥈</div>
                <div class="mt-2 text-xl font-bold text-gray-800">{{ players[1]?.username || '-' }}</div>
                <div class="text-3xl font-black text-purple-600 mt-1">{{ players[1]?.score ?? 0 }}</div>
              </div>
              <div class="p-6 rounded-2xl border-2 border-orange-300 bg-gradient-to-br from-orange-50 to-pink-50 text-center shadow-lg">
                <div class="text-5xl font-black text-orange-600">🥉</div>
                <div class="mt-2 text-xl font-bold text-gray-800">{{ players[2]?.username || '-' }}</div>
                <div class="text-3xl font-black text-purple-600 mt-1">{{ players[2]?.score ?? 0 }}</div>
              </div>
            </div>
          </div>

          <!-- Full leaderboard -->
          <div class="md:col-span-3 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-4">📊 Leaderboard</h2>
            <div class="space-y-3">
              <div
                *ngFor="let p of players; let i = index"
                class="flex items-center justify-between p-4 rounded-2xl border-2 transition-all"
                [class.border-purple-300]="i === 0"
                [class.bg-purple-50]="i === 0"
                [class.border-gray-200]="i !== 0"
                [class.bg-white]="i !== 0"
              >
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 text-white font-black flex items-center justify-center">
                    {{ i + 1 }}
                  </div>
                  <div>
                    <div class="text-lg font-bold text-gray-800">{{ p.username }}</div>
                    <div class="text-xs text-gray-500 font-semibold">{{ i === 0 ? 'Champion' : 'Player' }}</div>
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-3xl font-black text-purple-600">{{ p.score }}</div>
                  <div class="text-xs text-gray-500 font-semibold">points</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ResultsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  lobbyCode = '';
  players: Array<{ username: string; score: number }> = [];

  ngOnInit(): void {
    this.lobbyCode = this.route.snapshot.paramMap.get('code') || '';
    try {
      const raw = sessionStorage.getItem(`fws:finalScores:${this.lobbyCode}`);
      const data = raw ? JSON.parse(raw) : null;
      this.players = (data?.players || data?.Players || []).map((p: any) => ({
        username: p.username || p.Username || 'Player',
        score: p.score ?? p.Score ?? 0
      }));
      this.players = [...this.players].sort((a, b) => b.score - a.score);
    } catch {
      this.players = [];
    }
  }

  backHome(): void {
    this.router.navigate(['/home']);
  }
}

