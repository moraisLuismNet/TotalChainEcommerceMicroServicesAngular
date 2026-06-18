import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environment";
import { AuthGuard } from "../../guards/auth-guard.service";
import { IShipment } from "../ecommerce.interface";

@Injectable({ providedIn: "root" })
export class ShipmentsService {
  private readonly urlAPI = environment.shipmentsApiUrl;
  private http = inject(HttpClient);
  private authGuard = inject(AuthGuard);

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAll(): Observable<IShipment[]> {
    return this.http.get<any>(`${this.urlAPI}Shipments`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? [])
    );
  }

  getMy(): Observable<IShipment[]> {
    return this.http.get<any>(`${this.urlAPI}Shipments/my`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? [])
    );
  }

  getByOrderId(orderId: number): Observable<IShipment | null> {
    return this.http.get<any>(`${this.urlAPI}Shipments/order/${orderId}`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? null)
    );
  }

  getByTrackingNumber(trackingNumber: string): Observable<IShipment | null> {
    return this.http.get<any>(`${this.urlAPI}Shipments/tracking/${trackingNumber}`, { headers: this.getHeaders() }).pipe(
      map((response) => response?.data ?? null)
    );
  }
}
