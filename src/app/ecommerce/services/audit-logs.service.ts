import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { IAuditLog } from "../ecommerce.interface";
import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";

@Injectable({
  providedIn: "root",
})
export class AuditLogsService {
  private readonly urlAPI = environment.auditLogsApiUrl;
  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAll(): Observable<IAuditLog[]> {
    return this.http.get<any>(`${this.urlAPI}AuditLog`, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractData<IAuditLog>(response))
    );
  }

  getByEntity(entityName: string, entityId: string): Observable<IAuditLog[]> {
    return this.http.get<any>(`${this.urlAPI}AuditLog/entity/${entityName}/${entityId}`, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractData<IAuditLog>(response))
    );
  }
}
