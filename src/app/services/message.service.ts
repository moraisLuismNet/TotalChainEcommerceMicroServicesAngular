import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../environments/environment";
import { AuthGuard } from "../guards/auth-guard.service";
import { IWhatsAppMessage } from "../interfaces/message.interface";

export interface QrLinkResponse {
  status: string;
  qrImage?: string;
  phone?: string;
}

export interface SessionStatusResponse {
  status: string;
  phone?: string;
}

@Injectable({ providedIn: "root" })
export class MessageService {
  private readonly urlAPI = environment.messagesApiUrl;
  private http = inject(HttpClient);
  private authGuard = inject(AuthGuard);

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getWhatsApp(): Observable<{ data: IWhatsAppMessage[] }> {
    return this.http.get<any>(`${this.urlAPI}Messages/whatsapp`, { headers: this.getHeaders() }).pipe(
      map((response) => ({ data: response?.data ?? [] }))
    );
  }

  getQrImage(): Observable<QrLinkResponse> {
    return this.http.post<any>(`${this.urlAPI}Messages/link`, {}, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? { status: "error" })
    );
  }

  getSessionStatus(): Observable<SessionStatusResponse> {
    return this.http.get<any>(`${this.urlAPI}Messages/session-status`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? { status: "unknown" })
    );
  }
}
