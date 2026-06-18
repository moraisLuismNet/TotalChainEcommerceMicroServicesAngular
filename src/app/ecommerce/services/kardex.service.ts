import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { IKardexMovement } from "../ecommerce.interface";
import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";

@Injectable({
  providedIn: "root",
})
export class KardexService {
  private readonly urlAPI = environment.kardexApiUrl;
  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAll(): Observable<IKardexMovement[]> {
    return this.http.get<any>(`${this.urlAPI}Kardex`, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractData<IKardexMovement>(response))
    );
  }

  getByProductId(productId: string): Observable<IKardexMovement[]> {
    return this.http.get<any>(`${this.urlAPI}Kardex/Product/${productId}`, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractData<IKardexMovement>(response))
    );
  }

  registerEntry(productId: string, quantity: number): Observable<IKardexMovement> {
    return this.http.post<any>(`${this.urlAPI}Kardex/entry`, { productId, quantity }, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractItem<IKardexMovement>(response))
    );
  }

  registerExit(productId: string, quantity: number): Observable<IKardexMovement> {
    return this.http.post<any>(`${this.urlAPI}Kardex/exit`, { productId, quantity }, { headers: this.getHeaders() }).pipe(
      map((response) => ApiResponseUtils.extractItem<IKardexMovement>(response))
    );
  }
}
