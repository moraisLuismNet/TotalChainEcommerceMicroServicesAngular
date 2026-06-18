import { Component, OnInit, OnDestroy, ElementRef, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, inject, AfterViewInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { Subject, of, forkJoin, Observable, lastValueFrom } from "rxjs";
import { takeUntil, filter, map, catchError, switchMap, tap } from "rxjs/operators";
import { ButtonModule } from "primeng/button";
import { InputNumberModule } from "primeng/inputnumber";
import { TableModule } from "primeng/table";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { MessageModule } from "primeng/message";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { DialogModule } from "primeng/dialog";
import { ConfirmationService, MessageService } from "primeng/api";
import { ICartDetail, IProduct } from "../ecommerce.interface";
import { UserService } from "src/app/services/user.service";
import { CartDetailService } from "../services/cart-detail.service";
import { CartService } from "src/app/ecommerce/services/cart.service";
import { OrderService } from "../services/order.service";
import { ProductsService } from "../services/products.service";

interface CartDetailDisplay extends ICartDetail {
  stock: number;
  productName: string;
  referenceName: string;
  code: string;
  imageProduct: string;
  total: number;
  isProcessing?: boolean;
}

@Component({
  selector: "app-cart-details",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ButtonModule, InputNumberModule, TableModule, ProgressSpinnerModule, MessageModule, ConfirmDialogModule, DialogModule],
  templateUrl: "./cart-details.component.html",
  styleUrls: ["./cart-details.component.css"],
  providers: [ConfirmationService, MessageService],
})
export class CartDetailsComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild("cartContainer") cartContainer!: ElementRef;

  cartDetails: ICartDetail[] = [];
  filteredCartDetails: CartDetailDisplay[] = [];
  emailUser: string | null = "";
  private readonly destroy$ = new Subject<void>();
  currentViewedEmail: string = "";
  isViewingAsAdmin: boolean = false;
  isCreatingOrder = false;
  loading = false;
  visibleError = false;
  errorMessage = "";
  totalAmount = 0;
  totalPrice = 0;
  totalItems = 0;
  private lastScrollPosition: number = 0;
  private readonly cdr = inject(ChangeDetectorRef);
  private handleScrollBound: (event: Event) => void;

  constructor(
    private readonly cartDetailService: CartDetailService,
    private readonly route: ActivatedRoute,
    private readonly userService: UserService,
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly productsService: ProductsService
  ) {
    this.handleScrollBound = this.handleScroll.bind(this);
  }

  ngAfterViewInit(): void {}

  ngOnInit(): void {
    this.initializeScrollTracking();
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const viewingUserEmail = params["viewingUserEmail"];
      if (viewingUserEmail && this.userService.isAdmin()) {
        this.isViewingAsAdmin = viewingUserEmail && this.userService.isAdmin();
        this.currentViewedEmail = viewingUserEmail;
        this.isViewingAsAdmin = true;
        this.loadCartDetails(viewingUserEmail).subscribe();
      } else {
        this.userService.email$.pipe(takeUntil(this.destroy$), filter((email): email is string => !!email)).subscribe((email) => {
          this.currentViewedEmail = email;
          this.isViewingAsAdmin = false;
          this.loadCartDetails(email).subscribe();
        });
      }
    });
  }

  private loadCartDetails(email: string): Observable<ICartDetail[]> {
    const isInitialLoad = this.filteredCartDetails.length === 0;
    if (isInitialLoad) { this.loading = true; this.cdr.markForCheck(); }

    return this.cartDetailService.getByEmail(email).pipe(
      takeUntil(this.destroy$),
      map((response: any) => {
        if (Array.isArray(response)) return response;
        return response?.$values || response?.Items || [];
      }),
      tap((details) => {
        this.cartDetails = details;
        this.filteredCartDetails = this.getFilteredCartDetails();
        this.updateCartTotals();
        this.cdr.markForCheck();
      }),
      switchMap(() => this.loadProductDetails()),
      tap(() => { if (isInitialLoad) this.loading = false; this.cdr.markForCheck(); }),
      map(() => this.filteredCartDetails),
      catchError((error) => {
        console.error("Error in loadCartDetails:", error);
        this.loading = false;
        this.cdr.markForCheck();
        return of(this.filteredCartDetails);
      })
    );
  }

  private loadProductDetails(): Observable<any> {
    if (this.filteredCartDetails.length === 0) return of([]);

    const productDetails$ = this.filteredCartDetails.map((detail) => {
      return this.cartDetailService.getProduct(detail.productId).pipe(
        map((product) => ({ detail, product }))
      );
    });
    return forkJoin(productDetails$).pipe(
      tap((results) => {
        results.forEach(({ detail, product }) => {
          const index = this.filteredCartDetails.findIndex((d) => d.productId === detail.productId);
          if (index !== -1) {
            const freshStock = product ? +((product as any).stock ?? 0) : +((this.filteredCartDetails[index] as any).stock ?? 0);
            this.filteredCartDetails[index] = {
              ...this.filteredCartDetails[index],
              stock: freshStock,
              productName: product?.name || this.filteredCartDetails[index].productName || "",
              referenceName: product?.referenceName || this.filteredCartDetails[index].referenceName || "",
              code: product?.code || this.filteredCartDetails[index].code || "",
              unitPrice: product?.unitPrice || this.filteredCartDetails[index].unitPrice,
              imageProduct: product?.imageProduct || this.filteredCartDetails[index].imageProduct || "",
              total: (product?.unitPrice || this.filteredCartDetails[index].unitPrice || 0) * this.filteredCartDetails[index].amount,
            };
          }
        });
        this.filteredCartDetails = [...this.filteredCartDetails];
        this.updateCartTotals();
        this.cdr.detectChanges();
      })
    );
  }

  trackByProductId(index: number, item: CartDetailDisplay): string { return item.productId; }

  private getFilteredCartDetails(): CartDetailDisplay[] {
    if (!Array.isArray(this.cartDetails)) return [];
    return this.cartDetails
      .filter((detail) => detail && +detail.amount > 0)
      .map((detail) => {
        const product = (detail as any).product;
        const topLevelStock = (detail as any).stock;
        let finalStock = topLevelStock !== undefined && topLevelStock !== null ? +topLevelStock
          : product?.stock !== undefined ? +product.stock : 0;
        return {
          ...detail,
          unitPrice: detail.unitPrice || (detail as any).price || 0,
          stock: finalStock,
          imageProduct: product?.imageProduct || (product as any)?.ImageUrl || "",
          productName: detail.productName || product?.name || "",
          referenceName: product?.referenceName || "",
          code: product?.code || (detail as any).productCode || "",
          total: (detail.unitPrice || (detail as any).price || 0) * detail.amount,
        };
      }) as CartDetailDisplay[];
  }

  async addToCart(detail: CartDetailDisplay): Promise<void> {
    if (!this.currentViewedEmail || detail.isProcessing) return;
    if ((detail.stock ?? 0) < 1) return;

    this.filteredCartDetails = this.filteredCartDetails.map((item) =>
      item.productId === detail.productId ? { ...item, isProcessing: true } : item
    );
    this.cdr.detectChanges();

    try {
      const index = this.filteredCartDetails.findIndex((d) => d.productId === detail.productId);
      if (index !== -1) {
        const item = this.filteredCartDetails[index];
        const previousAmount = item.amount;
        const previousStock = item.stock ?? 0;
        const itemPrice = item.unitPrice ?? 0;

        this.filteredCartDetails = this.filteredCartDetails.map((d) =>
          d.productId === detail.productId ? { ...d, amount: previousAmount + 1, stock: previousStock - 1, total: (previousAmount + 1) * itemPrice } : d
        );
        this.updateCartTotals();
        this.cartService.updateCartNavbar(this.totalItems, this.totalPrice);
        this.cdr.detectChanges();

        await lastValueFrom(this.cartDetailService.add(this.currentViewedEmail, detail.productId, 1, detail.unitPrice ?? 0, detail.productName));
        this.cartService.syncCartWithBackend(this.currentViewedEmail);
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      const item = this.filteredCartDetails.find((d) => d.productId === detail.productId);
      if (item) {
        this.filteredCartDetails = this.filteredCartDetails.map((d) =>
          d.productId === detail.productId ? { ...d, amount: d.amount > 0 ? d.amount - 1 : 0, stock: d.stock !== undefined ? d.stock + 1 : 0, total: d.amount > 0 ? (d.amount - 1) * (d.unitPrice ?? 0) : 0 } : d
        );
        this.updateCartTotals();
        this.cartService.updateCartNavbar(this.totalItems, this.totalPrice);
      }
    } finally {
      this.filteredCartDetails = this.filteredCartDetails.map((item) =>
        item.productId === detail.productId ? { ...item, isProcessing: false } : item
      );
      this.cdr.detectChanges();
    }
  }

  async removeRecord(detail: CartDetailDisplay): Promise<void> {
    if (!this.currentViewedEmail || detail.amount <= 0 || detail.isProcessing) return;

    try {
      let itemToUpdate = this.filteredCartDetails.find((d) => d.productId === detail.productId);
      if (!itemToUpdate) return;
      const newAmount = itemToUpdate.amount - 1;

      if (newAmount === 0) {
        this.filteredCartDetails = this.filteredCartDetails.filter((d) => d.productId !== detail.productId);
      } else {
        this.filteredCartDetails = this.filteredCartDetails.map((item) => {
          if (item.productId === detail.productId) {
            const itemPrice = item.unitPrice ?? 0;
            return { ...item, isProcessing: true, amount: newAmount, stock: (item.stock ?? 0) + 1, total: newAmount * itemPrice };
          }
          return item;
        });
      }

      this.updateCartTotals();
      this.cartService.updateCartNavbar(this.totalItems, this.totalPrice);
      this.cdr.detectChanges();

      await lastValueFrom(this.cartDetailService.remove(this.currentViewedEmail, detail.productId, 1));
      this.cartService.syncCartWithBackend(this.currentViewedEmail);
    } catch (error) {
      console.error("Error removing from cart:", error);
      this.filteredCartDetails = this.filteredCartDetails.map((d) =>
        d.productId === detail.productId ? { ...d, amount: d.amount + 1, stock: d.stock !== undefined ? d.stock - 1 : 0, total: (d.amount + 1) * (d.unitPrice ?? 0) } : d
      );
      this.updateCartTotals();
      this.cartService.updateCartNavbar(this.totalItems, this.totalPrice);
    } finally {
      this.filteredCartDetails = this.filteredCartDetails.map((item) =>
        item.productId === detail.productId ? { ...item, isProcessing: false } : item
      );
      this.cdr.detectChanges();
    }
  }

  private updateCartTotals(): void {
    this.totalItems = this.filteredCartDetails.reduce((sum, d) => sum + d.amount, 0);
    this.totalAmount = this.totalItems;
    this.totalPrice = this.filteredCartDetails.reduce((sum, d) => sum + (d.unitPrice || 0) * d.amount, 0);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.handleScrollBound) window.removeEventListener("scroll", this.handleScrollBound);
  }

  private initializeScrollTracking(): void {
    if (this.cartContainer && this.cartContainer.nativeElement) {
      this.lastScrollPosition = window.scrollY;
      window.addEventListener("scroll", this.handleScrollBound, { passive: true });
    }
  }

  private handleScroll = (): void => {
    const currentScroll = window.scrollY;
    const cartElement = this.cartContainer?.nativeElement;
    if (cartElement) {
      if (currentScroll > 100 && currentScroll > this.lastScrollPosition) cartElement.classList.add("scrolling-down");
      else cartElement.classList.remove("scrolling-down");
      this.lastScrollPosition = currentScroll;
    }
  };

  async createOrder(): Promise<void> {
    if (!this.currentViewedEmail || this.isViewingAsAdmin) return;
    this.isCreatingOrder = true;

    try {
      const session = await lastValueFrom(this.orderService.createCheckoutSession(this.currentViewedEmail, this.totalPrice));
      if (session && session.sessionUrl) window.location.href = session.sessionUrl;
      else throw new Error("Failed to create Stripe session: URL missing");
    } catch (error: any) {
      console.error("Payment Error:", error);
    } finally {
      this.isCreatingOrder = false;
      this.cdr.detectChanges();
    }
  }
}
