import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environment";
import { AuthGuard } from "../../guards/auth-guard.service";
import { IMailMessage } from "../ecommerce.interface";

@Injectable({ providedIn: "root" })
export class MailsService {
  private readonly urlAPI = environment.mailsApiUrl;
  private http = inject(HttpClient);
  private authGuard = inject(AuthGuard);

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAll(): Observable<IMailMessage[]> {
    return this.http.get<any>(`${this.urlAPI}Mails`, { headers: this.getHeaders() }).pipe(
      map((response) => {
        const items = response?.data ?? [];
        return items.map((item: any) => ({
          id: item.id,
          toEmail: item.recipientEmail ?? "",
          subject: item.subject ?? "",
          body: item.body ?? "",
          emailType: "",
          scheduledSendTime: "",
          sentAt: item.sentAt,
          createdAt: item.sentAt,
          isSent: item.isSent
        } as IMailMessage));
      })
    );
  }

  send(dto: { toEmail: string; subject: string; body: string; orderId?: number; metadata?: string }): Observable<any> {
    return this.http.post<any>(`${this.urlAPI}Mails`, dto, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data)
    );
  }
}
