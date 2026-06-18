import { Component, OnInit, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TableModule } from "primeng/table";
import { InputTextModule } from "primeng/inputtext";
import { InputNumberModule } from "primeng/inputnumber";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { DialogModule } from "primeng/dialog";
import { DropdownModule } from "primeng/dropdown";
import { ButtonModule } from "primeng/button";
import { KardexService } from "../services/kardex.service";
import { ProductsService } from "../services/products.service";
import { IKardexMovement, IProduct } from "../ecommerce.interface";

@Component({
  selector: "app-kardex",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, InputTextModule, InputNumberModule, ProgressSpinnerModule, DialogModule, DropdownModule, ButtonModule],
  templateUrl: "./kardex.component.html",
})
export class KardexComponent implements OnInit {
  movements: IKardexMovement[] = [];
  filteredMovements: IKardexMovement[] = [];
  loading = true;
  searchText = "";

  dialogVisible = false;
  products: IProduct[] = [];
  selectedProduct: string | null = null;
  quantity: number = 1;
  movementType: "entry" | "exit" = "entry";

  private destroyRef = inject(DestroyRef);
  private kardexService = inject(KardexService);
  private productsService = inject(ProductsService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadMovements();
  }

  loadMovements(): void {
    this.loading = true;
    this.kardexService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (movements) => {
        this.movements = movements;
        this.filteredMovements = [...this.movements];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  openNewMovement(): void {
    this.dialogVisible = true;
    this.movementType = "entry";
    this.selectedProduct = null;
    this.quantity = 1;
    this.productsService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (products) => {
        this.products = products;
        this.cdr.detectChanges();
      },
    });
  }

  closeDialog(): void {
    this.dialogVisible = false;
  }

  submitMovement(): void {
    if (!this.selectedProduct || !this.quantity) return;

    const request = this.movementType === "entry"
      ? this.kardexService.registerEntry(this.selectedProduct, this.quantity)
      : this.kardexService.registerExit(this.selectedProduct, this.quantity);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.closeDialog();
        this.loadMovements();
      },
      error: (err) => {
        alert(err.error?.message || err.message || "Failed to register movement");
      },
    });
  }

  onSearchChange(): void {
    if (!this.searchText) {
      this.filteredMovements = [...this.movements];
      return;
    }
    const term = this.searchText.toLowerCase();
    this.filteredMovements = this.movements.filter(
      (m) =>
        m.productName?.toLowerCase().includes(term) ||
        m.productId?.toLowerCase().includes(term) ||
        m.productId.toLowerCase().includes(term) ||
        m.movementType.toLowerCase().includes(term)
    );
  }
}
