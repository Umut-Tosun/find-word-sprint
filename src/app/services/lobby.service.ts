import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CreateLobbyRequest {
  roundDuration?: number;
  totalRounds?: number;
  waitingTimeout?: number;
  votingDuration?: number;
}

export interface LobbyData {
  id: string;
  code: string;
  hostUserId: string;
  status: string;
  roundDuration: number;
  totalRounds: number;
  waitingTimeout: number;
  votingDuration: number;
  players: Array<{
    id: string;
    userId: string;
    username: string;
    score: number;
    isReady: boolean;
    isConnected: boolean;
  }>;
}

export interface LobbyResponse {
  data: LobbyData;
}

export interface LobbiesResponse {
  data: LobbyData[];
}

@Injectable({
  providedIn: 'root'
})
export class LobbyService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://api.chargebloghub.com.tr';

  createLobby(settings: CreateLobbyRequest): Observable<LobbyResponse> {
    return this.http.post<LobbyResponse>(`${this.apiUrl}/api/lobby/create`, settings);
  }

  joinLobby(code: string): Observable<void> {
    // This will be handled via SignalR
    return new Observable(observer => {
      observer.next();
      observer.complete();
    });
  }

  leaveLobby(): Observable<void> {
    // This will be handled via SignalR
    return new Observable(observer => {
      observer.next();
      observer.complete();
    });
  }

  updateLobbySettings(code: string, settings: CreateLobbyRequest): Observable<void> {
    // This will be handled via SignalR
    return new Observable(observer => {
      observer.next();
      observer.complete();
    });
  }

  getActiveLobbies(): Observable<LobbiesResponse> {
    return this.http.get<LobbiesResponse>(`${this.apiUrl}/api/lobby/active`);
  }

  validateLobbyCode(code: string): Observable<{ data: boolean }> {
    return this.http.get<{ data: boolean }>(`${this.apiUrl}/api/lobby/${code}/validate`);
  }

  getLobbyDetails(code: string): Observable<LobbyResponse> {
    return this.http.get<LobbyResponse>(`${this.apiUrl}/api/lobby/${code}/details`);
  }
}
