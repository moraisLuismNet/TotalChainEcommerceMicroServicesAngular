import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";
import { Injectable, OnDestroy } from "@angular/core";
import { BehaviorSubject, Observable, of, Subject, throwError } from "rxjs";
import { catchError, tap, takeUntil, map } from "rxjs/operators";
import { UserService } from "../../services/user.service";
import { IProduct, ICart } from "../ecommerce.interface";
import { CartDetailService } from "./cart-detail.service";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { StockService } from "./stock.service";

@Injectable({
  providedIn: "root",
})
export class CartService implements OnDestroy {
  private readonly urlAPI = environment.shopingsApiUrl;
  private readonly cart: IProduct[] = [];
  private cartSubject = new BehaviorSubject<IProduct[]>([]);
  private cartItemCountSubject = new BehaviorSubject<number>(0);
  readonly cartItemCount$ = this.cartItemCountSubject.asObservable();
  readonly cart$ = this.cartSubject.asObservable();
  private cartTotalSubject = new BehaviorSubject<number>(0);
  readonly cartTotal$ = this.cartTotalSubject.asObservable();
  private readonly destroy$ = new Subject<void>();
  cartEnabledSubject = new BehaviorSubject<boolean>(true);
  readonly cartEnabled$ = this.cartEnabledSubject.asObservable();

  constructor(
    private readonly httpClient: HttpClient,
    private readonly authGuard: AuthGuard,
    private readonly userService: UserService,
    private readonly cartDetailService: CartDetailService,
    private readonly stockService: StockService
  ) {
    this.initializeCart();
  }

  private initializeCart(): void {
    this.setupUserSubscription();
  }

  private setupUserSubscription(): void {
    this.userService.emailUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe((email: string | null) => {
        if (email) {
          this.initializeCartForUser(email);
        } else {
          this.resetCart();
        }
      });
  }

  private initializeCartForUser(email: string): void {
    const savedCart = this.getCartForUser(email);
    if (savedCart && savedCart.length > 0) {
      this.cartSubject.next(savedCart);
      this.cartItemCountSubject.next(savedCart.length);
      this.calculateAndUpdateLocalTotal();
    }
    this.syncCartWithBackend(email);
  }

  resetCart(): void {
    this.cartSubject.next([]);
    this.cartItemCountSubject.next(0);
    this.cartTotalSubject.next(0);
  }

  private updateCartState(cartItems: IProduct[]): void {
    this.cartSubject.next(cartItems);
    this.cartItemCountSubject.next(
      cartItems.reduce((total, item) => total + (Number(item.amount) || 1), 0)
    );
    this.calculateAndUpdateLocalTotal();
    this.saveCartForUser(this.userService.email || "", cartItems);
  }

  private shouldSyncCart(email: string | null): boolean {
    return (
      !!email && this.cartEnabledSubject.value && this.authGuard.isLoggedIn()
    );
  }

  syncCartWithBackend(email: string): void {
    if (!email) return;

    this.cartDetailService
      .getAll(email)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response: any) => {
          const cartDetails = ApiResponseUtils.extractData<any>(response);
          const updatedCart = cartDetails.map((detail: any) => ({
            ...detail,
            amount: Number(detail.amount) || Number(detail.quantity) || 1,
            inCart: true,
            id: detail.productId,
            unitPrice: Number(detail.unitPrice) || Number(detail.price) || 0,
            name: detail.productName,
            imageProduct: detail.imageProduct,
            stock:
              detail.stock !== undefined
                ? detail.stock
                : detail.Stock !== undefined
                ? detail.Stock
                : 0,
          }));

          const records = this.cartSubject.value;
          records.forEach((record) => {
            const inCart = updatedCart.some(
              (item: IProduct) => item.id === record.id
            );
            record.inCart = inCart;
            if (!inCart) {
              record.amount = 0;
            }
          });

          this.updateCartState(updatedCart);
        },
        (error) => {
          console.error("Error syncing cart with backend:", error);
          this.resetCart();
        }
      );
  }

  addToCart(product: IProduct): Observable<any> {
    const userEmail = this.userService.email;
    if (!userEmail) return throwError(() => new Error("Unauthenticated user"));

    return this.cartDetailService.add(userEmail, product.id, 1, product.unitPrice ?? 0, product.name).pipe(
      tap((updatedProduct: any) => {
        const currentCart = this.cartSubject.value;
        const existingItem = currentCart.find(
          (item) => item.id === product.id
        );
        if (existingItem) {
          existingItem.amount = (existingItem.amount || 0) + 1;
          existingItem.stock = updatedProduct?.stock || existingItem.stock;
        } else {
          currentCart.push({
            ...product,
            amount: 1,
            inCart: true,
            stock: updatedProduct?.stock || product.stock,
          });
        }
        this.updateCartState(currentCart);
        this.stockService.notifyStockUpdate(
          product.id,
          updatedProduct?.stock
        );
      }),
      catchError((error) => {
        console.error("Error adding to cart:", error);
        return throwError(() => error);
      })
    );
  }

  removeFromCart(product: IProduct): Observable<any> {
    const userEmail = this.userService.email;
    if (!userEmail) {
      return throwError(() => new Error("Unauthenticated user"));
    }
    return this.cartDetailService.remove(userEmail, product.id, 1).pipe(
      tap((updatedProduct: any) => {
        const currentCart = this.cartSubject.value;
        const existingItem = currentCart.find(
          (item) => item.id === product.id
        );
        if (existingItem) {
          existingItem.amount = Math.max(0, (existingItem.amount || 0) - 1);
          existingItem.stock = updatedProduct?.stock || existingItem.stock;
          if (existingItem.amount === 0) {
            const index = currentCart.indexOf(existingItem);
            if (index !== -1) {
              currentCart.splice(index, 1);
            }
          }
        }
        this.updateCartState(currentCart);
        this.stockService.notifyStockUpdate(
          product.id,
          updatedProduct?.stock
        );
      }),
      catchError((error) => {
        console.error("Error removing from cart:", error);
        return throwError(() => error);
      })
    );
  }

  updateCartNavbar(itemCount: number, totalPrice: number): void {
    this.cartItemCountSubject.next(itemCount);
    this.cartTotalSubject.next(totalPrice);
  }

  getCartForUser(email: string): IProduct[] {
    const cartJson = localStorage.getItem(`cart_${email}`);
    return cartJson ? JSON.parse(cartJson) : [];
  }

  getCartItems(): Observable<IProduct[]> {
    return this.cart$;
  }

  saveCartForUser(email: string, cart: IProduct[]): void {
    localStorage.setItem(`cart_${email}`, JSON.stringify(cart));
  }

  updateCartItem(product: IProduct): void {
    const currentCart = this.cartSubject.value;
    const index = currentCart.findIndex(
      (item) => item.id === product.id
    );
    if (index !== -1) {
      currentCart[index] = { ...product };
      this.cartSubject.next([...currentCart]);
      this.updateCartCount(currentCart);
      this.calculateAndUpdateLocalTotal();
      this.saveCartForUser(this.userService.email || "", currentCart);
    }
  }

  getByEmail(email: string): Observable<ICart> {
    const headers = this.getHeaders();
    return this.httpClient
      .get<any>(`${this.urlAPI}Carts/${email}`, { headers })
      .pipe(
        map((response) => {
          const cart = ApiResponseUtils.extractItem<ICart>(response);
          return {
            ...cart,
            idCart: cart.idCart ?? (cart as any).IdCart,
            userEmail: cart.userEmail ?? (cart as any).UserEmail,
            totalPrice: cart.totalPrice ?? (cart as any).TotalPrice,
            enabled: cart.enabled ?? (cart as any).Enabled,
          };
        }),
        catchError((error) => {
          console.error("Error getting cart:", error);
          return throwError(() => error);
        })
      );
  }

  private getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getAll(): Observable<ICart[]> {
    const headers = this.getHeaders();
    return this.httpClient.get<any[]>(`${this.urlAPI}Carts`, { headers }).pipe(
      map((response) => {
        const carts = ApiResponseUtils.extractData<ICart>(response);
        return carts.map((cart) => ({
          ...cart,
          idCart: cart.idCart ?? (cart as any).IdCart,
          userEmail: cart.userEmail ?? (cart as any).UserEmail,
          totalPrice: cart.totalPrice ?? (cart as any).TotalPrice,
          enabled: cart.enabled ?? (cart as any).Enabled,
        }));
      }),
      catchError((error) => {
        console.error("Error getting all carts:", error);
        return throwError(() => error);
      })
    );
  }

  disable(email: string): Observable<ICart> {
    const headers = this.getHeaders();
    return this.httpClient
      .patch<ICart>(`${this.urlAPI}Carts/${email}/disable`, {}, { headers })
      .pipe(
        tap((disabledCart) => {
          const currentCart = this.cartSubject.value;
          const updatedCart = currentCart.map((item) => ({
            ...item,
            unitPrice: 0,
            amount: 0,
          }));
          this.updateCartState(updatedCart);
        }),
        catchError((error) => {
          console.error("Error disabling cart:", error);
          return throwError(() => error);
        })
      );
  }

  enable(email: string): Observable<any> {
    const headers = this.getHeaders();
    return this.httpClient
      .patch(`${this.urlAPI}Carts/${email}/enable`, {}, { headers })
      .pipe(
        catchError((error) => {
          console.error("Error enabling cart:", error);
          return throwError(() => error);
        })
      );
  }

  private updateCartCount(cart: IProduct[]): void {
    const totalItems = cart.reduce(
      (total: number, item: IProduct) => total + (item.amount || 1),
      0
    );
    this.cartItemCountSubject.next(totalItems);
  }

  private calculateAndUpdateLocalTotal(): void {
    const total = this.cartSubject.value.reduce(
      (sum: number, item: IProduct) => {
        const price = Number(item.unitPrice) || 0;
        const amount = Number(item.amount) || 1;
        return sum + price * amount;
      },
      0
    );
    this.cartTotalSubject.next(total);
  }

  getStatus(email: string): Observable<{ enabled: boolean }> {
    const headers = this.getHeaders();
    return this.httpClient
      .get<any>(
        `${this.urlAPI}Carts/${encodeURIComponent(email)}/status`,
        { headers }
      )
      .pipe(
        map((response: any) => {
          return { enabled: response.data };
        }),
        catchError((error) => {
          console.error("Error getting cart status:", error);
          if (error.status === 404) {
            return of({ enabled: true });
          }
          return of({ enabled: false });
        })
      );
  }
}
