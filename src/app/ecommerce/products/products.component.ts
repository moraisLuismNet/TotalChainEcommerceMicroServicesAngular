import { Component, OnInit, ViewChild, ElementRef, afterNextRender, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import { Router, RouterModule } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ConfirmationService, MessageService } from "primeng/api";
import { ButtonModule } from "primeng/button";
import { TableModule } from "primeng/table";
import { InputTextModule } from "primeng/inputtext";
import { InputNumberModule } from "primeng/inputnumber";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { TooltipModule } from "primeng/tooltip";
import { IProduct } from "../ecommerce.interface";
import { ProductsService } from "../services/products.service";
import { ReferencesService } from "../services/references.service";
import { StockService } from "../services/stock.service";
import { CartService } from "../services/cart.service";
import { UserService } from "src/app/services/user.service";
import { MessageModule } from "primeng/message";

@Component({
  selector: "app-products",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule, ButtonModule, TableModule, InputTextModule, InputNumberModule, DialogModule, ConfirmDialogModule, TooltipModule, MessageModule],
  templateUrl: "./products.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ProductsComponent implements OnInit {
  @ViewChild("form") form!: NgForm;
  @ViewChild("productsTable") productsTable!: ElementRef<HTMLTableElement>;
  visibleError = false;
  errorMessage = "";
  products: IProduct[] = [];
  filteredProducts: IProduct[] = [];
  visiblePhoto = false;
  photo = "";
  searchText: string = "";

  product: IProduct = {
    id: "0", code: "", name: "", description: "", imageProduct: null,
    referenceId: "", unitPrice: 0, costPrice: 0, minStock: 0, stock: 0, isActive: true,
  };

  references: any[] = [];
  private resizeObserver!: ResizeObserver;
  private destroyRef = inject(DestroyRef);
  private productsService = inject(ProductsService);
  private referencesService = inject(ReferencesService);
  private confirmationService = inject(ConfirmationService);
  private stockService = inject(StockService);
  private cartService = inject(CartService);
  private userService = inject(UserService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    afterNextRender(() => {});
  }

  ngOnInit(): void {
    this.getProducts();
    this.getReferences();
    this.stockService.stockUpdate$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ productId, newStock }) => {
        const product = this.products.find((r) => r.id === productId);
        if (product) { product.stock = newStock; }
        const filteredProduct = this.filteredProducts.find((r) => r.id === productId);
        if (filteredProduct) { filteredProduct.stock = newStock; }
        this.cdr.markForCheck();
      });
    this.cartService.cart$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cartItems) => {
        const updateArray = (arr: IProduct[]) => {
          arr.forEach((p) => {
            const cartItem = cartItems.find((item) => item.id === p.id);
            p.inCart = !!cartItem;
            p.amount = cartItem ? cartItem.amount || 0 : 0;
          });
        };
        updateArray(this.products);
        updateArray(this.filteredProducts);
        this.cdr.markForCheck();
      });
  }

  ngOnDestroy() { if (this.resizeObserver) this.resizeObserver.disconnect(); }

  getProducts() {
    this.productsService.getAll().subscribe({
      next: (data: any) => {
        const productsArray = Array.isArray(data) ? data : [];
        this.referencesService.getAll().subscribe({
          next: (refsResponse: any) => {
            const refs = Array.isArray(refsResponse) ? refsResponse : [];
            productsArray.forEach((prod: IProduct) => {
              const ref = refs.find((r: any) => r.id === prod.referenceId);
              if (ref) { prod.referenceName = ref.name; }
            });
            this.products = productsArray;
            this.filteredProducts = [...this.products];
            this.cdr.detectChanges();
          },
          error: () => {
            this.products = productsArray;
            this.filteredProducts = [...this.products];
            this.cdr.detectChanges();
          },
        });
      },
      error: (err: any) => { console.error("Error:", err); this.visibleError = true; this.controlError(err); this.cdr.detectChanges(); },
    });
  }

  filterProducts() {
    if (!this.searchText?.trim()) { this.filteredProducts = [...this.products]; return; }
    const searchTerm = this.searchText.toLowerCase();
    this.filteredProducts = this.products.filter((p) =>
      p.name?.toLowerCase().includes(searchTerm) || p.code?.toLowerCase().includes(searchTerm) || p.referenceName?.toLowerCase().includes(searchTerm)
    );
  }

  getReferences() {
    this.referencesService.getAll().subscribe({
      next: (response: any) => {
        let refsArray: any[] = [];
        if (Array.isArray(response)) refsArray = response;
        this.references = refsArray;
        this.cdr.detectChanges();
      },
      error: (err: any) => { console.error("Error loading references:", err); },
    });
  }

  showImage(prod: IProduct) {
    if (this.visiblePhoto && this.product === prod) { this.visiblePhoto = false; }
    else { this.product = prod; this.photo = prod.imageProduct!; this.visiblePhoto = true; }
  }

  save() {
    if (this.product.id === "0") {
      this.productsService.add(this.product).subscribe({
        next: () => { this.visibleError = false; this.form.reset(); this.getProducts(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    } else {
      this.productsService.update(this.product).subscribe({
        next: () => { this.visibleError = false; this.cancelEdition(); this.form.reset(); this.getProducts(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    }
  }

  confirmDelete(prod: IProduct) {
    this.confirmationService.confirm({
      message: `Delete product ${prod.name}?`,
      header: "Are you sure?",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => this.deleteProduct(prod.id),
    });
  }

  deleteProduct(id: string) {
    this.productsService.delete(id).subscribe({
      next: () => { this.visibleError = false; this.getProducts(); },
      error: (err: any) => { this.visibleError = true; this.controlError(err); this.cdr.detectChanges(); },
    });
  }

  edit(prod: IProduct) { this.product = { ...prod }; }

  cancelEdition() {
    this.product = { id: "0", code: "", name: "", description: "", imageProduct: null, referenceId: "", unitPrice: 0, costPrice: 0, minStock: 0, stock: 0, isActive: true };
  }

  controlError(err: any) {
    if (err.error && typeof err.error === "object" && err.error.message) this.errorMessage = err.error.message;
    else if (typeof err.error === "string") this.errorMessage = err.error;
    else this.errorMessage = "An unexpected error has occurred";
  }

  addToCart(prod: IProduct): void {
    const userEmail = this.userService.email;
    if (!userEmail) return;
    this.cartService.addToCart(prod).subscribe(
      () => {},
      (error) => { console.error("Error adding to cart:", error); }
    );
  }

  removeFromCart(prod: IProduct): void {
    const userEmail = this.userService.email;
    if (!userEmail || !prod.inCart) return;
    this.cartService.removeFromCart(prod).subscribe(
      () => {},
      (error) => { console.error("Error removing from cart:", error); }
    );
  }
}
