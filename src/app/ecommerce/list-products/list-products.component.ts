import { Component, OnInit, ViewChild, afterNextRender, ElementRef, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, ParamMap } from "@angular/router";
import { of, throwError } from "rxjs";
import { finalize, switchMap, map, catchError, take } from "rxjs/operators";
import { ConfirmationService, MessageService } from "primeng/api";
import { CardModule } from "primeng/card";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { TooltipModule } from "primeng/tooltip";
import { MessageModule } from "primeng/message";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { TableModule } from "primeng/table";
import { InputNumberModule } from "primeng/inputnumber";
import { FooterComponent } from "src/app/shared/footer/footer.component";
import { IProduct } from "../ecommerce.interface";
import { ProductsService } from "../services/products.service";
import { ReferencesService } from "../services/references.service";
import { SubCategoriesService } from "../services/subcategories.service";
import { CartService } from "../services/cart.service";
import { StockService } from "../services/stock.service";
import { UserService } from "../../services/user.service";
import { AuthGuard } from "src/app/guards/auth-guard.service";

@Component({
  selector: "app-list-products",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, TableModule, TooltipModule, MessageModule, ProgressSpinnerModule, InputNumberModule, FooterComponent],
  templateUrl: "./list-products.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ListproductsComponent implements OnInit {
  products: IProduct[] = [];
  filteredProducts: IProduct[] = [];
  paginatedProducts: IProduct[] = [];
  searchText: string = "";
  subCategoryId: string | null = null;
  errorMessage: string = "";
  visibleError: boolean = false;
  visiblePhoto: boolean = false;
  photo: string = "";
  isAddingToCart = false;
  loading: boolean = false;
  cartEnabled: boolean = false;
  private readonly destroyRef = inject(DestroyRef);
  private resizeObserver: ResizeObserver | undefined;

  currentPage: number = 1;
  itemsPerPage: number = 6;
  totalPages: number = 0;

  product: IProduct = {
    id: "0", code: "", name: "", description: "", imageProduct: null,
    referenceId: "", unitPrice: 0, costPrice: 0, minStock: 0, stock: 0, isActive: true,
  };
  userEmail: string | null = null;

  @ViewChild("productsContainer") productsContainer!: ElementRef<HTMLElement>;

  private readonly productsService = inject(ProductsService);
  private readonly referencesService = inject(ReferencesService);
  private readonly subCategoriesService = inject(SubCategoriesService);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly cartService = inject(CartService);
  private readonly userService = inject(UserService);
  private readonly stockService = inject(StockService);
  private readonly authGuard = inject(AuthGuard);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    afterNextRender(() => {});
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params: ParamMap) => {
        const id = params.get("subCategoryId");
        if (id) {
          this.subCategoryId = id;
          const referenceId = this.route.snapshot.queryParamMap.get("referenceId");
          this.loadProducts(id, referenceId || undefined);
        } else {
          this.loadAllProducts();
        }
      });

    if (this.authGuard.isLoggedIn()) {
      this.setupSubscriptions();
      this.userEmail = this.authGuard.getUser();
      this.checkCartStatus();
    }
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) this.resizeObserver.disconnect();
  }

  checkCartStatus() {
    if (!this.userEmail) { this.cartEnabled = false; return; }
    this.cartService.getStatus(this.userEmail).subscribe({
      next: (status: { enabled: boolean }) => { this.cartEnabled = status.enabled; this.cdr.markForCheck(); },
      error: () => { this.cartEnabled = true; this.cdr.markForCheck(); },
    });
  }

  private setupSubscriptions(): void {
    this.cartService.cart$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cartItems) => {
        const updateArray = (arr: IProduct[]) => {
          arr.forEach((p) => {
            const cartItem = cartItems.find((item: IProduct) => item.id === p.id);
            if (cartItem) { p.amount = cartItem.amount; p.inCart = true; }
            else { p.amount = 0; p.inCart = false; }
          });
        };
        updateArray(this.products);
        updateArray(this.filteredProducts);
        this.updatePaginatedProducts();
        this.cdr.markForCheck();
      });

    this.stockService.stockUpdate$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ productId, newStock }) => {
        if (typeof newStock !== "number") return;
        [this.products, this.filteredProducts].forEach((arr) => {
          const p = arr.find((r) => r.id === productId);
          if (p) p.stock = newStock;
        });
      });

    this.cartService.cartItemCount$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => {}, error: () => {} });

    this.userService.emailUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (email: string | null) => { this.userEmail = email; } });
  }

  isLoggedIn(): boolean { return !!sessionStorage.getItem("user"); }
  isAdmin(): boolean { return this.userService.isAdmin(); }

  loadAllProducts(): void {
    this.loading = true;
    this.errorMessage = "";
    this.visibleError = false;

    this.productsService.getAll().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; })
    ).subscribe({
      next: (productsResult: any) => {
        this.products = Array.isArray(productsResult) ? productsResult : [];
        if (this.userEmail) { this.cartService.syncCartWithBackend(this.userEmail); }
        this.filterProducts();
        this.cdr.detectChanges();
      },
      error: () => {
        this.products = [];
        this.filterProducts();
        this.cdr.detectChanges();
      },
    });
  }

  loadProducts(subCategoryId: string, referenceId?: string): void {
    this.loading = true;
    this.errorMessage = "";
    this.visibleError = false;

    if (referenceId) {
      this.productsService.getByReference(referenceId).pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((prods) => {
          if (prods.length === 0) return of([]);
          return this.referencesService.getById(referenceId).pipe(
            map((ref) => prods.map((p) => ({ ...p, referenceName: ref.name })))
          );
        }),
        finalize(() => { this.loading = false; })
      ).subscribe({
        next: (productsResult: any) => {
          this.products = Array.isArray(productsResult) ? productsResult : [];
          if (this.userEmail) { this.cartService.syncCartWithBackend(this.userEmail); }
          this.filterProducts();
          this.cdr.detectChanges();
        },
        error: () => {
          this.products = [];
          this.filterProducts();
          this.cdr.detectChanges();
        },
      });
    } else {
      this.referencesService.getAll().pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((references: any[]) => {
          const filteredRefs = references.filter((r) => r.subCategoryId === subCategoryId);
          if (filteredRefs.length === 0) {
            this.errorMessage = "No products found for this subcategory";
            this.visibleError = true;
            return of([]);
          }
          const productRequests = filteredRefs.map((ref) =>
            this.productsService.getByReference(ref.id).pipe(
              map((prods) => prods.map((p) => ({ ...p, referenceName: ref.name })))
            )
          );
          return productRequests.length > 0 ? of(productRequests).pipe(
            switchMap((requests) => {
              let allProducts: IProduct[] = [];
              requests.forEach((req) => req.subscribe((prods) => { allProducts = [...allProducts, ...prods]; }));
              return of(allProducts);
            })
          ) : of([]);
        }),
        finalize(() => { this.loading = false; })
      ).subscribe({
        next: (productsResult: any) => {
          if (Array.isArray(productsResult)) {
            this.products = productsResult;
          } else {
            this.products = [];
          }
          if (this.userEmail) { this.cartService.syncCartWithBackend(this.userEmail); }
          this.filterProducts();
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = "Error loading products";
          this.visibleError = true;
          this.cdr.detectChanges();
        },
      });
    }
  }

  filterProducts(resetPage: boolean = true): void {
    if (!this.searchText) { this.filteredProducts = [...this.products]; }
    else {
      const search = this.searchText.toLowerCase();
      this.filteredProducts = this.products.filter((p) =>
        p.name.toLowerCase().includes(search) || p.code.toLowerCase().includes(search)
      );
    }
    if (resetPage) this.currentPage = 1;
    this.updatePaginatedProducts();
    this.cdr.markForCheck();
  }

  updatePaginatedProducts(): void {
    this.totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);
    if (this.totalPages === 0 && this.filteredProducts.length > 0) this.totalPages = 1;
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    this.paginatedProducts = this.filteredProducts.slice(startIndex, startIndex + this.itemsPerPage);
  }

  goToPage(page: number): void { if (page >= 1 && page <= this.totalPages) { this.currentPage = page; this.updatePaginatedProducts(); } }
  nextPage(): void { if (this.currentPage < this.totalPages) { this.currentPage++; this.updatePaginatedProducts(); } }
  prevPage(): void { if (this.currentPage > 1) { this.currentPage--; this.updatePaginatedProducts(); } }
  onSearchChange(): void { this.filterProducts(); }

  showImage(prod: IProduct): void {
    if (this.visiblePhoto && this.product === prod) { this.visiblePhoto = false; }
    else { this.product = prod; this.photo = prod.imageProduct!; this.visiblePhoto = true; }
  }

  addToCart(product: IProduct): void {
    if (this.isAddingToCart || !product.stock || product.stock <= 0) return;
    this.isAddingToCart = true;
    this.errorMessage = "";
    this.visibleError = false;
    this.cartService.addToCart(product)
      .pipe(finalize(() => (this.isAddingToCart = false)))
      .subscribe({ error: (err: any) => { this.errorMessage = err.message || "Error adding to cart"; this.visibleError = true; } });
  }

  removeFromCart(product: IProduct): void {
    if (!product.amount || this.isAddingToCart) return;
    this.isAddingToCart = true;
    const prevAmount = product.amount;
    product.amount = Math.max(0, prevAmount - 1);
    if (product.amount === 0) product.inCart = false;
    this.cartService.removeFromCart(product)
      .pipe(finalize(() => { this.isAddingToCart = false; }), catchError((error) => { product.amount = prevAmount; return throwError(error); }))
      .subscribe({ next: () => { if (this.userEmail) this.cartService.syncCartWithBackend(this.userEmail); }, error: (err: any) => { this.errorMessage = "Error deleting item from cart"; this.visibleError = true; } });
  }
}
