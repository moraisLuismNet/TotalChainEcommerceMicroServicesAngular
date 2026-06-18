import { Component, OnInit, ViewChild, ElementRef, afterNextRender, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import { Subject } from "rxjs";
import { ConfirmationService, MessageService } from "primeng/api";
import { TableModule } from "primeng/table";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { InputNumberModule } from "primeng/inputnumber";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { TooltipModule } from "primeng/tooltip";
import { MessageModule } from "primeng/message";
import { DropdownModule } from "primeng/dropdown";
import { ISubCategory } from "../ecommerce.interface";
import { SubCategoriesService } from "../services/subcategories.service";
import { CategoriesService } from "../services/categories.service";

@Component({
  selector: "app-subcategories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, InputTextModule, InputNumberModule, DialogModule, ConfirmDialogModule, TooltipModule, MessageModule, DropdownModule],
  templateUrl: "./subcategories.component.html",
  providers: [ConfirmationService, MessageService],
})
export class SubCategoriesComponent implements OnInit, OnDestroy {
  @ViewChild("form") form!: NgForm;
  visibleError = false;
  errorMessage = "";
  subCategories: ISubCategory[] = [];
  filteredSubCategories: ISubCategory[] = [];
  searchText: string = "";
  subCategory: ISubCategory = { id: "0", name: "", description: "", categoryId: "", isActive: true };
  categories: any[] = [];
  @ViewChild("subCategoriesTable") subCategoriesTable!: ElementRef<HTMLTableElement>;
  private resizeObserver!: ResizeObserver;
  private destroy$ = new Subject<void>();
  private subCategoriesService = inject(SubCategoriesService);
  private categoriesService = inject(CategoriesService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    afterNextRender(() => { this.setupTableResizeObserver(); });
  }

  ngOnInit(): void { this.getSubCategories(); this.getCategories(); }

  getSubCategories() {
    this.subCategoriesService.getAll().subscribe({
      next: (data: any) => {
        this.subCategories = Array.isArray(data) ? data : [];
        this.filteredSubCategories = [...this.subCategories];
        this.cdr.detectChanges();
      },
      error: (err) => { console.error("Error fetching subcategories:", err); this.visibleError = true; this.errorMessage = "Failed to load subcategories."; this.cdr.detectChanges(); },
    });
  }

  getCategories() {
    this.categoriesService.getAll().subscribe({
      next: (data: any) => { this.categories = Array.isArray(data) ? data : []; this.cdr.detectChanges(); },
      error: (err) => { console.error("Error fetching categories:", err); },
    });
  }

  filterSubCategories() {
    this.filteredSubCategories = this.subCategories.filter((sc) => sc.name.toLowerCase().includes(this.searchText.toLowerCase()));
  }

  private setupTableResizeObserver(): void {
    if (!this.subCategoriesTable) return;
    this.resizeObserver = new ResizeObserver(() => {});
    this.resizeObserver.observe(this.subCategoriesTable.nativeElement);
  }

  save() {
    if (this.subCategory.id === "0") {
      this.subCategoriesService.add(this.subCategory).subscribe({
        next: () => { this.visibleError = false; this.form.reset(); this.getSubCategories(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    } else {
      this.subCategoriesService.update(this.subCategory).subscribe({
        next: () => { this.visibleError = false; this.cancelEdition(); this.form.reset(); this.getSubCategories(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    }
  }

  edit(sc: ISubCategory) { this.subCategory = { ...sc }; }

  cancelEdition() { this.subCategory = { id: "0", name: "", description: "", categoryId: "", isActive: true }; }

  confirmDelete(sc: ISubCategory) {
    this.confirmationService.confirm({
      message: `Delete the subcategory ${sc.name}?`,
      header: "Are you sure?",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => this.deleteSubCategory(sc.id!),
    });
  }

  deleteSubCategory(id: string) {
    this.subCategoriesService.delete(id).subscribe({
      next: () => { this.visibleError = false; this.form.reset({ name: "" }); this.getSubCategories(); },
      error: (err) => { this.visibleError = true; this.controlError(err); },
    });
  }

  controlError(err: any) {
    if (err.error && typeof err.error === "object" && err.error.message) this.errorMessage = err.error.message;
    else if (typeof err.error === "string") this.errorMessage = err.error;
    else this.errorMessage = "An unexpected error has occurred";
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
