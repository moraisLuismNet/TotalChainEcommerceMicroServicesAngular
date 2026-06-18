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
import { TooltipModule } from "primeng/tooltip";
import { MessageModule } from "primeng/message";
import { TableModule } from "primeng/table";
import { FooterComponent } from "../../shared/footer/footer.component";
import { ISubCategory } from "../ecommerce.interface";
import { SubCategoriesService } from "../services/subcategories.service";

@Component({
  selector: "app-list-subcategories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, TooltipModule, MessageModule, TableModule, FooterComponent],
  templateUrl: "./list-subcategories.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ListsubcategoriesComponent implements OnInit {
  visibleError = false;
  errorMessage = "";
  subCategories: ISubCategory[] = [];
  filteredSubCategories: ISubCategory[] = [];
  searchText: string = "";
  currentPage: number = 1;
  itemsPerPage: number = 6;
  totalPages: number = 0;

  private destroyRef = inject(DestroyRef);
  private subCategoriesService = inject(SubCategoriesService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void { this.getSubCategories(); }

  getSubCategories() {
    const categoryId = this.route.snapshot.paramMap.get("categoryId");
    if (!categoryId) {
      this.router.navigate(["/list-categories"]);
      return;
    }
    this.subCategoriesService.getByCategoryId(categoryId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.visibleError = false;
        this.subCategories = data || [];
        this.filterSubCategories();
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

  filterSubCategories() {
    if (!Array.isArray(this.subCategories)) { this.subCategories = []; }
    this.filteredSubCategories = this.subCategories.filter((sc) =>
      sc.name.toLowerCase().includes(this.searchText.toLowerCase())
    );
  }

  onSearchChange() { this.filterSubCategories(); this.currentPage = 1; this.updatePagination(); }

  updatePagination() { this.totalPages = Math.ceil(this.filteredSubCategories.length / this.itemsPerPage); }

  get paginatedSubCategories(): ISubCategory[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredSubCategories.slice(startIndex, startIndex + this.itemsPerPage);
  }

  nextPage(): void { if (this.currentPage < this.totalPages) this.currentPage++; }
  prevPage(): void { if (this.currentPage > 1) this.currentPage--; }
  goToPage(page: number): void { if (page >= 1 && page <= this.totalPages) this.currentPage = page; }

  loadReferences(subCategoryId: string): void {
    this.router.navigate(["/list-references", subCategoryId]);
  }
}
