import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, tap, map, catchError, throwError } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { IProduct } from "../ecommerce.interface";
import { StockService } from "./stock.service";

@Injectable({
  providedIn: "root",
})
export class ProductsService {
  urlAPI = environment.productsApiUrl;
  constructor(
    private http: HttpClient,
    private authGuard: AuthGuard,
    private stockService: StockService
  ) {}

  getAll(): Observable<IProduct[]> {
    const headers = this.getHeaders();
    return this.http.get<any>(`${this.urlAPI}Products`, { headers }).pipe(
      map((response) => {
        const products = ApiResponseUtils.extractData<IProduct>(response);
        return products.map((product) => ({
          ...product,
          stock: (product as any).totalStock ?? product.stock ?? (product as any).Stock,
          imageProduct: (product as any).imageProduct || product.imageProduct,
        }));
      }),
      tap((products) => {
        products.forEach((product) => {
          this.stockService.notifyStockUpdate(product.id, product.stock);
        });
      })
    );
  }

  add(product: IProduct): Observable<IProduct> {
    const headers = this.getHeaders();
    const body = {
      code: product.code, name: product.name, description: product.description,
      imageProduct: product.imageProduct, referenceId: product.referenceId,
      unitPrice: product.unitPrice, costPrice: product.costPrice,
      minStock: product.minStock, initialStock: product.stock,
    };
    return this.http
      .post<any>(`${this.urlAPI}Products`, body, { headers })
      .pipe(
        map((response) => {
          const productData = ApiResponseUtils.extractItem<IProduct>(response);
          return {
            ...productData,
            stock: productData.stock ?? (productData as any).totalStock ?? (productData as any).Stock,
            imageProduct: (productData as any).imageProduct || productData.imageProduct,
          };
        }),
        tap((newProduct: IProduct) => {
          this.stockService.notifyStockUpdate(newProduct.id, newProduct.stock);
        })
      );
  }

  update(product: IProduct): Observable<IProduct> {
    const headers = this.getHeaders();
    return this.http
      .put<any>(`${this.urlAPI}Products/${product.id}`, product, { headers })
      .pipe(
        map((response) => {
          const productData = ApiResponseUtils.extractItem<IProduct>(response);
          return {
            ...productData,
            stock: productData.stock ?? (productData as any).totalStock ?? (productData as any).Stock,
            imageProduct: (productData as any).imageProduct || productData.imageProduct,
          };
        }),
        tap((updatedProduct: IProduct) => {
          this.stockService.notifyStockUpdate(updatedProduct.id, updatedProduct.stock);
        })
      );
  }

  delete(id: string): Observable<IProduct> {
    const headers = this.getHeaders();
    return this.http
      .delete<any>(`${this.urlAPI}Products/${id}`, { headers })
      .pipe(
        map((response) => {
          const productData = ApiResponseUtils.extractItem<IProduct>(response);
          return {
            ...productData,
            stock: productData.stock ?? (productData as any).totalStock ?? (productData as any).Stock,
            imageProduct: (productData as any).imageProduct || productData.imageProduct,
          };
        })
      );
  }

  getByReference(referenceId: string): Observable<IProduct[]> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}Products/by-reference/${referenceId}`, { headers })
      .pipe(
        map((response) => {
          const products = ApiResponseUtils.extractData<IProduct>(response);
          return products.map((product: any) => ({
            ...product,
            stock: product.totalStock ?? product.stock ?? product.Stock,
            imageProduct: product.imageProduct || product.ImageUrl,
          }));
        }),
        tap((products) => {
          products.forEach((product) => {
            if (product && product.id && product.stock !== undefined) {
              this.stockService.notifyStockUpdate(product.id, product.stock);
            }
          });
        })
      );
  }

  getById(id: string): Observable<IProduct> {
    const headers = this.getHeaders();
    return this.http.get<any>(`${this.urlAPI}Products/${id}`, { headers }).pipe(
      map((response) => {
        const productData = ApiResponseUtils.extractItem<IProduct>(response);
        return {
          ...productData,
          stock: productData.stock ?? (productData as any).totalStock ?? (productData as any).Stock,
          imageProduct: (productData as any).imageProduct || productData.imageProduct,
        };
      }),
      tap((product: IProduct) => {
        if (product && product.id && typeof product.stock === "number") {
          this.stockService.notifyStockUpdate(product.id, product.stock);
        }
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    });
  }
}
