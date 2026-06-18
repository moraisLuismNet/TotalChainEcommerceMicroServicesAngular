import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { environment } from "src/environments/environment";
import { catchError, map, Observable, of, tap, timeout } from "rxjs";
import { IOrder } from "../ecommerce.interface";
import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";

import { AuthGuard } from "src/app/guards/auth-guard.service";

@Injectable({
  providedIn: "root",
})
export class OrderService {
  urlAPI = environment.shopingsApiUrl;
  paymentsApiUrl = environment.paymentsApiUrl;

  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    });
  }

  createOrderFromCart(
    userEmail: string,
    paymentMethod: string
  ): Observable<IOrder> {
    const body = { paymentMethod };
    return this.http
      .post<any>(
        `${this.urlAPI}orders/from-cart/${encodeURIComponent(userEmail)}`,
        body,
        {
          headers: this.getHeaders(),
        }
      )
      .pipe(
        map((response) => {
          const orderData = ApiResponseUtils.extractItem<any>(response);
          return this.normalizeOrder(orderData);
        })
      );
  }

  createCheckoutSession(userEmail: string, amount: number): Observable<any> {
    const baseUrl = window.location.origin;
    const body = { userEmail, amount, currency: "eur", successUrl: `${baseUrl}/payment/success`, cancelUrl: `${baseUrl}/payment/cancel` };
    return this.http.post<any>(
      `${this.paymentsApiUrl}Payment/create-checkout-session`,
      body,
      {
        headers: this.getHeaders(),
      }
    ).pipe(map((response) => ApiResponseUtils.extractItem<any>(response)));
  }

  confirmPayment(
    sessionId: string
  ): Observable<any> {
    return this.http.post<any>(
      `${this.paymentsApiUrl}Payment/confirm`,
      { sessionId },
      {
        headers: this.getHeaders(),
      }
    );
  }

  cancelOrder(orderId: number, email?: string): Observable<any> {
    const url = email
      ? `${this.urlAPI}orders/cancel/${orderId}/${encodeURIComponent(email)}`
      : `${this.urlAPI}orders/cancel/${orderId}`;
    return this.http.post<any>(url, {}, { headers: this.getHeaders() }).pipe(
      timeout(10000),
      catchError((err) => { console.error("Cancel order request failed:", err); return of(null); })
    );
  }

  getAllOrders(): Observable<IOrder[]> {
    return this.http
      .get<any>(`${this.urlAPI}orders`, { headers: this.getHeaders() })
      .pipe(
        map((response) => {
          const orders = ApiResponseUtils.extractData<any>(response);
          return orders.map((order: any) => this.normalizeOrder(order));
        }),
        catchError((error) => {
          console.error("Error loading all orders:", error);
          return of([]);
        })
      );
  }

  getOrdersByUserEmail(email: string): Observable<IOrder[]> {
    return this.http
      .get<any>(`${this.urlAPI}orders/${encodeURIComponent(email)}`, {
        headers: this.getHeaders(),
      })
      .pipe(
        map((response) => {
          const orders = ApiResponseUtils.extractData<any>(response);
          return orders.map((order: any) => this.normalizeOrder(order));
        }),
        catchError((error) => {
          console.error("Error processing orders:", error);
          return of([]);
        })
      );
  }

  private normalizeOrder(order: any): IOrder {
    if (!order) {
      return this.getEmptyOrder();
    }

    const details = ApiResponseUtils.extractData<any>(order.orderDetails);

    return {
      idOrder: order.idOrder || 0,
      orderDate: order.orderDate
        ? new Date(order.orderDate).toISOString()
        : new Date().toISOString(),
      paymentMethod: order.paymentMethod || "Unknown",
      total: order.total || 0,
      userEmail: order.userEmail || "",
      cartId: order.cartId || 0,
      orderDetails: Array.isArray(details)
        ? details.map((detail) => this.normalizeOrderDetail(detail))
        : [],
    };
  }

  private normalizeOrderDetail(detail: any) {
    if (!detail) {
      return this.getEmptyOrderDetail();
    }

    return {
      idOrderDetail: detail.idOrderDetail || 0,
      orderId: detail.orderId || 0,
      productId: detail.productId || "",
      productName:
        detail.productName || `Product ${detail.productId || "Unknown"}`,
      amount: detail.amount || 0,
      price: detail.price || 0,
      total: detail.total || (detail.amount || 0) * (detail.price || 0),
    };
  }

  private getEmptyOrder(): IOrder {
    return {
      idOrder: 0,
      orderDate: new Date().toISOString(),
      paymentMethod: "",
      total: 0,
      userEmail: "",
      cartId: 0,
      orderDetails: [],
    };
  }

  private getEmptyOrderDetail() {
    return {
      idOrderDetail: 0,
      orderId: 0,
      productId: "",
      productName: "Unknown Product",
      amount: 0,
      price: 0,
      total: 0,
    };
  }
}
