import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import {
  catchError,
  Observable,
  of,
  tap,
  map,
  throwError,
  switchMap,
} from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "../../guards/auth-guard.service";
import { ICartDetail, IProduct } from "../ecommerce.interface";
import { UserService } from "../../services/user.service";
import { StockService } from "./stock.service";
import { ProductsService } from "./products.service";

@Injectable({
  providedIn: "root",
})
export class CartDetailService {
  shopingsApiUrl = environment.shopingsApiUrl;
  productsApiUrl = environment.productsApiUrl;
  private cart: IProduct[] = [];
  constructor(
    private http: HttpClient,
    private authGuard: AuthGuard,
    private userService: UserService,
    private stockService: StockService,
    private productsService: ProductsService
  ) {}

  getCartItemCount(email: string): Observable<any> {
    if (this.userService.email !== email) {
      return of({ totalItems: 0 });
    }
    return this.http
      .get(`${this.shopingsApiUrl}Carts/${email}/count`, {
        headers: this.getHeaders(),
      })
      .pipe(
        catchError((error) => {
          console.error("Error getting cart item count:", error);
          return of({ data: 0 });
        })
      );
  }

  getAll(email: string): Observable<any> {
    return this.http
      .get(`${this.shopingsApiUrl}Carts/${email}/details`, { headers: this.getHeaders() })
      .pipe(
        catchError((error) => {
          console.error("Error getting cart details:", error);
          return of({ data: [] });
        })
      );
  }

  getProduct(productId: string): Observable<IProduct | null> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.productsApiUrl}Products/${productId}`, { headers })
      .pipe(
        map((response: any) => ApiResponseUtils.extractItem<IProduct>(response)),
        map((product: any) => {
          const freshStock =
            product.stock !== undefined
              ? +product.stock
              : product.totalStock !== undefined
              ? +product.totalStock
              : product.Stock !== undefined
              ? +product.Stock
              : 0;
          return {
            ...product,
            stock: freshStock,
            imageProduct:
              product.imageProduct || (product as any).imageUrl,
          };
        }),
        catchError((error) => {
          return of(null);
        })
      );
  }

  add(email: string, productId: string, amount: number, price: number = 0, productName: string = ""): Observable<any> {
    const headers = this.getHeaders();
    return this.http
      .post(
        `${this.shopingsApiUrl}Carts/${encodeURIComponent(email)}/items`,
        { productId, productName, quantity: amount, price },
        { headers }
      )
      .pipe(
        switchMap(() => {
          return this.productsService.getById(productId);
        }),
        map((updatedProduct: IProduct) => {
          if (updatedProduct) {
            this.stockService.notifyStockUpdate(productId, updatedProduct.stock);
            return updatedProduct;
          } else {
            throw new Error("Failed to get updated product");
          }
        }),
        catchError((error) => {
          return throwError(() => error);
        })
      );
  }

  remove(email: string, productId: string, amount: number): Observable<any> {
    if (!email || !productId) {
      return throwError(() => new Error("Invalid parameters"));
    }

    const headers = this.getHeaders();
    return this.http
      .delete(
        `${this.shopingsApiUrl}Carts/${encodeURIComponent(email)}/items/${productId}?amount=${amount}`,
        { headers }
      )
      .pipe(
        switchMap(() => {
          return this.productsService.getById(productId);
        }),
        map((updatedProduct: IProduct) => {
          if (updatedProduct) {
            this.stockService.notifyStockUpdate(productId, updatedProduct.stock);
            return updatedProduct;
          }
          return null;
        }),
        catchError((error) => {
          return throwError(() => error);
        })
      );
  }

  updateAmount(detail: ICartDetail): Observable<ICartDetail> {
    const email = this.userService.email ?? "";
    return this.http.put<ICartDetail>(
      `${this.shopingsApiUrl}Carts/${encodeURIComponent(email)}/items`,
      { productId: detail.productId, amount: detail.amount },
      { headers: this.getHeaders() }
    );
  }

  updateProductStock(productId: string, change: number): Observable<IProduct> {
    if (typeof change !== "number" || isNaN(change)) {
      return throwError(() => new Error("Invalid stock change value"));
    }

    return this.http
      .patch<any>(
        `${this.productsApiUrl}Products/${productId}/stock`,
        change,
        { headers: this.getHeaders() }
      )
      .pipe(
        tap((response) => {
          const newStock = response?.newStock;
          if (typeof newStock === "number" && newStock >= 0) {
            this.stockService.notifyStockUpdate(productId, newStock);
          } else {
            throw new Error("Received invalid stock value from server");
          }
        }),
        map(
          (response) =>
            ({
              id: productId,
              stock: response.newStock,
              code: "",
              name: "",
              description: "",
              imageProduct: null,
              referenceId: "",
              unitPrice: 0,
              costPrice: 0,
              minStock: 0,
              isActive: false,
            } as IProduct)
        ),
        catchError((error) => {
          return throwError(
            () => new Error("Failed to update stock. Please try again.")
          );
        })
      );
  }

  getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
    return headers;
  }

  incrementQuantity(detail: ICartDetail): Observable<ICartDetail> {
    const previousAmount = detail.amount;
    detail.amount++;
    return new Observable((observer) => {
      this.updateAmount(detail).subscribe({
        next: () => {
          this.updateProductStock(detail.productId, -1).subscribe({
            next: () => {
              observer.next(detail);
              observer.complete();
            },
            error: (err) => {
              detail.amount = previousAmount;
              observer.error(err);
            },
          });
        },
        error: (err) => {
          detail.amount = previousAmount;
          observer.error(err);
        },
      });
    });
  }

  decrementQuantity(detail: ICartDetail): Observable<ICartDetail> {
    if (detail.amount <= 1) {
      return of(detail);
    }
    const previousAmount = detail.amount;
    detail.amount--;
    return new Observable((observer) => {
      this.updateAmount(detail).subscribe({
        next: () => {
          this.updateProductStock(detail.productId, 1).subscribe({
            next: () => {
              observer.next(detail);
              observer.complete();
            },
            error: (err) => {
              detail.amount = previousAmount;
              observer.error(err);
            },
          });
        },
        error: (err) => {
          detail.amount = previousAmount;
          observer.error(err);
        },
      });
    });
  }

  getByEmail(email: string): Observable<ICartDetail[]> {
    return this.http
      .get<any>(`${this.shopingsApiUrl}Carts/${email}/details`, {
        headers: this.getHeaders(),
      })
      .pipe(
        map((response) => {
          let cartDetailsArray: ICartDetail[] =
            ApiResponseUtils.extractData<ICartDetail>(response);

          return cartDetailsArray.map((detail: any) => {
            const product = detail.product || detail.Product;
            const freshStock =
              detail.stock !== undefined
                ? +detail.stock
                : detail.Stock !== undefined
                ? +detail.Stock
                : product
                ? product.stock !== undefined
                  ? +product.stock
                  : product.Stock !== undefined
                  ? +product.Stock
                  : 0
                : 0;

            const normalizedProduct = product
              ? {
                  ...product,
                  stock: freshStock,
                  imageProduct:
                    product.imageProduct || product.ImageUrl || product.imageUrl,
                }
              : null;

            return {
              ...detail,
              product: normalizedProduct,
              stock: freshStock,
              amount: detail.amount ?? detail.quantity ?? 0,
              unitPrice: detail.unitPrice ?? detail.price ?? 0,
            };
          });
        }),
        catchError((error) => {
          return throwError(() => error);
        })
      );
  }
}
