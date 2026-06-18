import { Component, OnInit, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { ConfirmationService, MessageService } from "primeng/api";
import { CardModule } from "primeng/card";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { FooterComponent } from "../../shared/footer/footer.component";
import { IReference } from "../ecommerce.interface";
import { ReferencesService } from "../services/references.service";

@Component({
  selector: "app-list-references",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, FooterComponent],
  templateUrl: "./list-references.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ListreferencesComponent implements OnInit {
  visibleError = false;
  errorMessage = "";
  references: IReference[] = [];
  filteredReferences: IReference[] = [];
  searchText: string = "";
  currentPage: number = 1;
  itemsPerPage: number = 6;
  totalPages: number = 0;

  private destroyRef = inject(DestroyRef);
  private referencesService = inject(ReferencesService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void { this.getReferences(); }

  getReferences() {
    const subCategoryId = this.route.snapshot.paramMap.get("subCategoryId");
    if (!subCategoryId) {
      this.visibleError = true;
      this.errorMessage = "SubCategory ID not found";
      this.cdr.detectChanges();
      return;
    }
    this.referencesService.getBySubCategoryId(subCategoryId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.visibleError = false;
        this.references = data || [];
        this.filterReferences();
        this.updatePagination();
        this.cdr.detectChanges();
      },
      error: (err) => { this.visibleError = true; this.controlError(err); },
    });
  }

  controlError(err: any) {
    if (err.error && typeof err.error === "object" && err.error.message) this.errorMessage = err.error.message;
    else if (typeof err.error === "string") this.errorMessage = err.error;
    else this.errorMessage = "An unexpected error has occurred";
  }

  filterReferences() {
    if (!Array.isArray(this.references)) { this.references = []; }
    this.filteredReferences = this.references.filter((r) =>
      r.name.toLowerCase().includes(this.searchText.toLowerCase())
    );
  }

  onSearchChange() { this.filterReferences(); this.currentPage = 1; this.updatePagination(); }

  updatePagination() { this.totalPages = Math.ceil(this.filteredReferences.length / this.itemsPerPage); }

  get paginatedReferences(): IReference[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredReferences.slice(startIndex, startIndex + this.itemsPerPage);
  }

  nextPage(): void { if (this.currentPage < this.totalPages) this.currentPage++; }
  prevPage(): void { if (this.currentPage > 1) this.currentPage--; }
  goToPage(page: number): void { if (page >= 1 && page <= this.totalPages) this.currentPage = page; }

  loadProducts(referenceId: string): void {
    const subCategoryId = this.route.snapshot.paramMap.get("subCategoryId");
    this.router.navigate(["/list-products", subCategoryId], { queryParams: { referenceId } });
  }
}
