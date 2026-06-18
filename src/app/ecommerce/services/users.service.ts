import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { catchError, map, Observable, of, tap } from "rxjs";
import { IUser } from "../ecommerce.interface";
import { environment } from "src/environments/environment";
import { ApiResponseUtils } from "../../shared/utils/api-response.utils";
import { AuthGuard } from "../../guards/auth-guard.service";

@Injectable({
  providedIn: "root",
})
export class UsersService {
  private readonly urlAPI = environment.authApiUrl;

  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  getAll(): Observable<IUser[]> {
    const headers = this.getHeaders();
    return this.http.get<any>(`${this.urlAPI}Users`, { headers }).pipe(
      map((response) => {
        return ApiResponseUtils.extractData<IUser>(response);
      }),
      catchError((error) => {
        console.error("Error in the request:", error);
        return of([]);
      })
    );
  }

  delete(email: string): Observable<any> {
    const headers = this.getHeaders();
    return this.http.delete(
      `${this.urlAPI}Users/${encodeURIComponent(email)}`,
      { headers }
    );
  }
}
