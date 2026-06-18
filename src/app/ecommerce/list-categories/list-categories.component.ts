import { Component, OnInit, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { ConfirmationService, MessageService } from "primeng/api";
import { CardModule } from "primeng/card";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { FooterComponent } from "../../shared/footer/footer.component";
import { ICategory } from "../ecommerce.interface";
import { CategoriesService } from "../services/categories.service";

@Component({
  selector: "app-list-categories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, FooterComponent],
  templateUrl: "./list-categories.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ListCategoriesComponent implements OnInit {
  visibleError = false;
  errorMessage = "";
  categories: ICategory[] = [];
  filteredCategories: ICategory[] = [];
  searchText: string = "";
  currentPage: number = 1;
  itemsPerPage: number = 6;
  totalPages: number = 0;

  private destroyRef = inject(DestroyRef);
  private categoriesService = inject(CategoriesService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void { this.getCategories(); }

  getCategories() {
    this.categoriesService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.visibleError = false;
        const catData = (data as any).data || data;
        this.categories = catData.$values || (Array.isArray(catData) ? catData : []);
        this.filterCategories();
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

  filterCategories() {
    if (!Array.isArray(this.categories)) { this.categories = []; }
    this.filteredCategories = this.categories.filter((c) =>
      c.name.toLowerCase().includes(this.searchText.toLowerCase())
    );
  }

  onSearchChange() { this.filterCategories(); this.currentPage = 1; this.updatePagination(); }

  updatePagination() { this.totalPages = Math.ceil(this.filteredCategories.length / this.itemsPerPage); }

  get paginatedCategories(): ICategory[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredCategories.slice(startIndex, startIndex + this.itemsPerPage);
  }

  nextPage(): void { if (this.currentPage < this.totalPages) this.currentPage++; }
  prevPage(): void { if (this.currentPage > 1) this.currentPage--; }
  goToPage(page: number): void { if (page >= 1 && page <= this.totalPages) this.currentPage = page; }

  loadSubCategories(categoryId: string): void {
    this.router.navigate(["/list-subcategories", categoryId]);
  }
}
