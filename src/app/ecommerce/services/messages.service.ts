import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environment";
import { AuthGuard } from "../../guards/auth-guard.service";
import { IMessage } from "../ecommerce.interface";

@Injectable({ providedIn: "root" })
export class MessagesService {
  private readonly urlAPI = environment.messagesApiUrl;
  private http = inject(HttpClient);
  private authGuard = inject(AuthGuard);

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAll(): Observable<IMessage[]> {
    return this.http.get<any>(`${this.urlAPI}Messages`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data?.whatsAppMessages ?? [])
    );
  }

  send(dto: { orderId: number; phoneNumber: string; customerName: string }): Observable<any> {
    return this.http.post<any>(`${this.urlAPI}Messages`, dto, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data)
    );
  }
}
