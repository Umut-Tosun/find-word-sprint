import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Lobby {
  code: string;
  hostId: string;
  roundDuration: number;
  totalRounds: number;
  waitingTimeout: number;
  votingDuration: number;
  status: 'Waiting' | 'InProgress' | 'Finished';
  players: Player[];
}

export interface Player {
  userId: string;
  username: string;
  score: number;
  isReady: boolean;
  isConnected: boolean;
  isHost: boolean;
}

export interface Round {
  id: string;
  number: number;
  letter: string;
  duration: number;
  startTime: Date;
}

export type GamePhase = 'Lobby' | 'Playing' | 'Voting' | 'Results' | 'GameOver';

export interface Answers {
  country: string;
  city: string;
  animal: string;
  game: string;
  movie: string;
}

export interface LobbySettings {
  roundDuration: number;
  totalRounds: number;
  waitingTimeout: number;
  votingDuration: number;
}

export interface Score {
  userId: string;
  username: string;
  roundScore: number;
  totalScore: number;
}

@Injectable({
  providedIn: 'root'
})
export class GameStateService {
  private currentLobbySubject = new BehaviorSubject<Lobby | null>(null);
  public currentLobby$ = this.currentLobbySubject.asObservable();

  private playersSubject = new BehaviorSubject<Player[]>([]);
  public players$ = this.playersSubject.asObservable();

  private currentRoundSubject = new BehaviorSubject<Round | null>(null);
  public currentRound$ = this.currentRoundSubject.asObservable();

  private timeRemainingSubject = new BehaviorSubject<number>(0);
  public timeRemaining$ = this.timeRemainingSubject.asObservable();

  private gamePhaseSubject = new BehaviorSubject<GamePhase>('Lobby');
  public gamePhase$ = this.gamePhaseSubject.asObservable();

  private scoresSubject = new BehaviorSubject<Score[]>([]);
  public scores$ = this.scoresSubject.asObservable();

  private lobbySettingsSubject = new BehaviorSubject<LobbySettings>({
    roundDuration: 60,
    totalRounds: 3,
    waitingTimeout: 90,
    votingDuration: 20
  });
  public lobbySettings$ = this.lobbySettingsSubject.asObservable();

  setCurrentLobby(lobby: Lobby | null): void {
    this.currentLobbySubject.next(lobby);
    if (lobby) {
      this.playersSubject.next(lobby.players);
      this.lobbySettingsSubject.next({
        roundDuration: lobby.roundDuration,
        totalRounds: lobby.totalRounds,
        waitingTimeout: lobby.waitingTimeout,
        votingDuration: lobby.votingDuration
      });
    }
  }

  setPlayers(players: Player[]): void {
    this.playersSubject.next(players);
  }

  setCurrentRound(round: Round | null): void {
    this.currentRoundSubject.next(round);
  }

  setTimeRemaining(seconds: number): void {
    this.timeRemainingSubject.next(seconds);
  }

  setGamePhase(phase: GamePhase): void {
    this.gamePhaseSubject.next(phase);
  }

  setScores(scores: Score[]): void {
    this.scoresSubject.next(scores);
  }

  setLobbySettings(settings: LobbySettings): void {
    this.lobbySettingsSubject.next(settings);
  }

  reset(): void {
    this.currentLobbySubject.next(null);
    this.playersSubject.next([]);
    this.currentRoundSubject.next(null);
    this.timeRemainingSubject.next(0);
    this.gamePhaseSubject.next('Lobby');
    this.scoresSubject.next([]);
    this.lobbySettingsSubject.next({
      roundDuration: 60,
      totalRounds: 3,
      waitingTimeout: 90,
      votingDuration: 20
    });
  }
}
